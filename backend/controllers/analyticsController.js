const { spawn } = require('child_process');
const path = require('path');
const SalesLog = require('../models/SalesLog');
const Product = require('../models/Product');
const Batch = require('../models/Batch');

exports.getForecast = async (req, res) => {
  try {
    const { productId } = req.params;

    if (!productId) {
      return res.status(400).json({ success: false, message: 'Product ID is required.' });
    }

    const logs = await SalesLog.find({ productId })
      .sort({ timestamp: -1 })
      .limit(90)
      .lean();

    if (logs.length < 3) {
      return res.status(400).json({
        success: false,
        message: 'Insufficient sales history. At least 3 data points are required for forecasting.',
      });
    }

    logs.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

    const historyData = logs.map((log, index) => ({
      day: index + 1,
      quantity: log.quantitySold,
    }));

    const forecast = await runPythonForecast(historyData);

    const today = new Date();
    const forecastWithDates = forecast.map((value, index) => {
      const forecastDate = new Date(today);
      forecastDate.setDate(forecastDate.getDate() + index + 1);
      return {
        day: index + 1,
        date: forecastDate.toISOString().split('T')[0],
        predictedQuantity: value,
      };
    });

    res.json({
      success: true,
      data: {
        history: historyData,
        forecast: forecastWithDates,
      },
    });
  } catch (error) {
    console.error('[ANALYTICS] Forecast error:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
};

function runPythonForecast(historyData) {
  return new Promise((resolve, reject) => {
    const scriptPath = path.join(__dirname, '..', 'scripts', 'forecast.py');
    const pythonCmd = process.env.PYTHON_PATH || 'python';
    const pythonProcess = spawn(pythonCmd, [scriptPath]);

    let stdout = '';
    let stderr = '';

    pythonProcess.stdout.on('data', (data) => {
      stdout += data.toString();
    });

    pythonProcess.stderr.on('data', (data) => {
      stderr += data.toString();
    });

    pythonProcess.on('close', (code) => {
      if (code !== 0) {
        return reject(new Error(`Python forecast process exited with code ${code}: ${stderr}`));
      }

      try {
        const result = JSON.parse(stdout.trim());
        if (!Array.isArray(result)) {
          return reject(new Error('Forecast script returned non-array output.'));
        }
        resolve(result);
      } catch (parseError) {
        reject(new Error(`Failed to parse forecast output: ${parseError.message}. Raw: ${stdout}`));
      }
    });

    pythonProcess.on('error', (err) => {
      reject(new Error(`Failed to start Python process: ${err.message}. Ensure Python is on PATH.`));
    });

    pythonProcess.stdin.write(JSON.stringify(historyData));
    pythonProcess.stdin.end();
  });
}

exports.getSalesLogs = async (req, res) => {
  try {
    const filter = {};
    if (req.query.productId) filter.productId = req.query.productId;

    const logs = await SalesLog.find(filter)
      .populate('productId', 'sku name price')
      .sort({ timestamp: -1 })
      .limit(200);

    res.json({ success: true, data: logs });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.recordSale = async (req, res) => {
  try {
    const { productId, quantitySold } = req.body;

    if (!productId || !quantitySold || quantitySold < 1) {
      return res.status(400).json({
        success: false,
        message: 'Product ID and a positive quantity are required.',
      });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }

    const activeBatches = await Batch.find({ productId, status: 'Active', quantity: { $gt: 0 } })
      .sort({ expiryDate: 1 });

    const totalAvailable = activeBatches.reduce((sum, b) => sum + b.quantity, 0);
    if (totalAvailable < quantitySold) {
      return res.status(400).json({
        success: false,
        message: `Insufficient stock. Available: ${totalAvailable} units, Requested: ${quantitySold} units.`,
      });
    }

    let remaining = quantitySold;
    for (const batch of activeBatches) {
      if (remaining <= 0) break;

      const deduct = Math.min(batch.quantity, remaining);
      batch.quantity -= deduct;
      remaining -= deduct;

      if (batch.quantity === 0) {
        batch.status = 'Cleared';
      }
      await batch.save();
    }

    const saleLog = await SalesLog.create({
      productId,
      quantitySold,
      timestamp: new Date(),
    });

    const populated = await SalesLog.findById(saleLog._id).populate('productId', 'sku name price');

    res.status(201).json({
      success: true,
      data: populated,
      message: `Recorded sale of ${quantitySold} units of ${product.name}.`,
    });
  } catch (error) {
    console.error('[ANALYTICS] Record sale error:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getDashboardStats = async (req, res) => {
  try {
    const [products, allBatches, recentSales] = await Promise.all([
      Product.find().lean(),
      Batch.find({ status: 'Active' }).lean(),
      SalesLog.find({
        timestamp: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
      })
        .populate('productId', 'name price category')
        .sort({ timestamp: 1 })
        .lean(),
    ]);

    const totalProducts = products.length;
    let totalStock = 0;
    let lowStockCount = 0;
    const now = new Date();
    const sevenDaysOut = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    let expiringCount = 0;

    const categoryStockMap = {};
    const productStockMap = {};

    for (const batch of allBatches) {
      totalStock += batch.quantity;
      const pid = batch.productId.toString();
      productStockMap[pid] = (productStockMap[pid] || 0) + batch.quantity;

      if (batch.expiryDate <= sevenDaysOut && batch.expiryDate >= now) {
        expiringCount++;
      }
    }

    const criticalAlerts = [];

    for (const product of products) {
      const pid = product._id.toString();
      const stock = productStockMap[pid] || 0;
      const category = product.category || 'Other';
      categoryStockMap[category] = (categoryStockMap[category] || 0) + stock;

      if (stock < product.minSafetyStock) {
        lowStockCount++;
        criticalAlerts.push({
          type: 'low_stock',
          severity: stock === 0 ? 'critical' : 'warning',
          product: product.name,
          sku: product.sku,
          currentStock: stock,
          safetyLevel: product.minSafetyStock,
        });
      }
    }

    for (const batch of allBatches) {
      const daysLeft = Math.ceil((batch.expiryDate - now) / (1000 * 60 * 60 * 24));
      if (daysLeft <= 7 && daysLeft >= 0) {
        const product = products.find((p) => p._id.toString() === batch.productId.toString());
        if (product) {
          criticalAlerts.push({
            type: 'expiring',
            severity: daysLeft <= 2 ? 'critical' : 'warning',
            product: product.name,
            sku: product.sku,
            batchNo: batch.batchNo,
            daysLeft,
            quantity: batch.quantity,
          });
        }
      }
    }

    criticalAlerts.sort((a, b) => {
      const severityOrder = { critical: 0, warning: 1 };
      return (severityOrder[a.severity] || 2) - (severityOrder[b.severity] || 2);
    });

    const categoryBreakdown = Object.entries(categoryStockMap)
      .map(([category, stock]) => ({ category, stock }))
      .sort((a, b) => b.stock - a.stock);

    const dailySalesMap = {};
    let totalRevenue30d = 0;
    for (const sale of recentSales) {
      const dateKey = new Date(sale.timestamp).toISOString().split('T')[0];
      if (!dailySalesMap[dateKey]) {
        dailySalesMap[dateKey] = { date: dateKey, units: 0, revenue: 0 };
      }
      dailySalesMap[dateKey].units += sale.quantitySold;
      const price = sale.productId?.price || 0;
      dailySalesMap[dateKey].revenue += sale.quantitySold * price;
      totalRevenue30d += sale.quantitySold * price;
    }
    const dailySalesTrend = Object.values(dailySalesMap).sort((a, b) => a.date.localeCompare(b.date));

    res.json({
      success: true,
      data: {
        kpis: {
          totalProducts,
          totalStock,
          lowStockCount,
          expiringCount,
          totalRevenue30d: Math.round(totalRevenue30d),
        },
        categoryBreakdown,
        dailySalesTrend,
        criticalAlerts: criticalAlerts.slice(0, 10),
      },
    });
  } catch (error) {
    console.error('[ANALYTICS] Dashboard stats error:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
};
