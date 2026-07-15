const Product = require('../models/Product');
const Batch = require('../models/Batch');

exports.getProducts = async (req, res) => {
  try {
    const products = await Product.find().sort({ name: 1 });
    res.json({ success: true, data: products });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createProduct = async (req, res) => {
  try {
    const { sku, name, category, price, minSafetyStock } = req.body;
    const product = await Product.create({ sku, name, category, price, minSafetyStock });
    res.status(201).json({ success: true, data: product });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ success: false, message: 'A product with this SKU already exists.' });
    }
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getBatches = async (req, res) => {
  try {
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.productId) filter.productId = req.query.productId;

    const batches = await Batch.find(filter)
      .populate('productId', 'sku name category price')
      .sort({ expiryDate: 1 });

    res.json({ success: true, data: batches });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createBatch = async (req, res) => {
  try {
    const { productId, batchNo, quantity, expiryDate, receivedDate } = req.body;

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }

    const batch = await Batch.create({
      productId,
      batchNo,
      quantity,
      expiryDate,
      receivedDate: receivedDate || new Date(),
    });

    const populated = await Batch.findById(batch._id).populate('productId', 'sku name category price');
    res.status(201).json({ success: true, data: populated });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ success: false, message: 'A batch with this number already exists.' });
    }
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateBatchStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const batch = await Batch.findByIdAndUpdate(id, { status }, { new: true, runValidators: true })
      .populate('productId', 'sku name category price');

    if (!batch) {
      return res.status(404).json({ success: false, message: 'Batch not found.' });
    }

    res.json({ success: true, data: batch });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getNearExpiryBatches = async (req, res) => {
  try {
    const daysAhead = parseInt(req.query.days) || 14;
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() + daysAhead);

    const batches = await Batch.find({
      status: 'Active',
      expiryDate: { $lte: cutoffDate, $gte: new Date() },
    })
      .populate('productId', 'sku name category price')
      .sort({ expiryDate: 1 });

    res.json({ success: true, data: batches });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getStockSummary = async (req, res) => {
  try {
    const products = await Product.find();
    const summary = [];

    for (const product of products) {
      const activeBatches = await Batch.find({ productId: product._id, status: 'Active' });
      const totalStock = activeBatches.reduce((sum, b) => sum + b.quantity, 0);
      const earliestExpiry = activeBatches.length > 0
        ? activeBatches.reduce((earliest, b) => (b.expiryDate < earliest ? b.expiryDate : earliest), activeBatches[0].expiryDate)
        : null;

      summary.push({
        product,
        totalStock,
        batchCount: activeBatches.length,
        earliestExpiry,
        belowSafety: totalStock < product.minSafetyStock,
      });
    }

    res.json({ success: true, data: summary });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
