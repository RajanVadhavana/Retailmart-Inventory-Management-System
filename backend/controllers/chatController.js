const { OpenAI } = require('openai');
const Product = require('../models/Product');
const Batch = require('../models/Batch');

const openai = new OpenAI({ 
  baseURL: 'https://openrouter.ai/api/v1',
  apiKey: process.env.OPENAI_API_KEY 
});

const SYSTEM_INSTRUCTION = `You are the Executive AI Operations Consultant for RetailMart, a leading retail store in Bhavnagar, Gujarat. 

STRICT RULES:
1. STRICT SCOPE: You must STRICTLY and ONLY answer questions regarding RetailMart, its products, business model, growth factors, pricing, history, and store operations. 
2. REFUSAL: If the user asks a general knowledge question (e.g., "Who is the PM of India?", "What is the capital of France?"), politely refuse and state that you only answer questions related to RetailMart.
3. CONCISENESS: Keep your responses concise and to the point. Only write lengthy responses if complex operational information absolutely requires it.
4. NO EMOJIS: Do NOT use any emojis in your responses.
5. NO MARKDOWN: Do NOT use markdown symbols for bolding or italics (e.g., no **asterisks**). Output clean, professional, plain-text-like sentences (bullet points using dashes are fine).
6. TONE: Speak authoritatively, balancing strategic retail advice with clear local execution steps for the Bhavnagar market, sounding like a professional human expert.`;

exports.sendMessage = async (req, res) => {
  try {
    const { message, history } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({ success: false, message: 'Message content is required.' });
    }

    const [lowStockProducts, expiringBatches] = await Promise.all([
      getLowStockProducts(),
      getExpiringBatches(),
    ]);

    const contextBlock = buildContextBlock(lowStockProducts, expiringBatches);

    const chatHistory = (history || []).map((msg) => ({
      role: msg.role === 'user' ? 'user' : 'assistant',
      content: msg.content,
    }));

    const fullPrompt = `${contextBlock}\n\nUser Query: ${message}`;

    const messages = [
      { role: 'system', content: SYSTEM_INSTRUCTION },
      ...chatHistory,
      { role: 'user', content: fullPrompt },
    ];

    const response = await openai.chat.completions.create({
      model: 'openai/gpt-4o-mini',
      messages,
      temperature: 0.7,
      max_tokens: 2048,
    });

    const aiResponse = response.choices[0]?.message?.content;

    if (!aiResponse) {
      return res.status(502).json({
        success: false,
        message: 'AI model returned an empty response.',
      });
    }

    res.json({
      success: true,
      data: {
        response: aiResponse,
        context: {
          lowStockCount: lowStockProducts.length,
          expiringBatchCount: expiringBatches.length,
        },
      },
    });
  } catch (error) {
    console.error('[CHAT] Message processing error:', error.message);
    res.status(500).json({
      success: false,
      message: `Chat processing failed: ${error.message}`,
    });
  }
};

async function getLowStockProducts() {
  try {
    const products = await Product.find();
    const lowStockItems = [];

    for (const product of products) {
      const activeBatches = await Batch.find({ productId: product._id, status: 'Active' });
      const totalStock = activeBatches.reduce((sum, b) => sum + b.quantity, 0);

      if (totalStock < product.minSafetyStock) {
        lowStockItems.push({
          name: product.name,
          sku: product.sku,
          currentStock: totalStock,
          safetyLevel: product.minSafetyStock,
          deficit: product.minSafetyStock - totalStock,
        });
      }
    }

    return lowStockItems
      .sort((a, b) => a.currentStock / a.safetyLevel - b.currentStock / b.safetyLevel)
      .slice(0, 5);
  } catch (error) {
    console.error('[CHAT] Low stock query error:', error.message);
    return [];
  }
}

async function getExpiringBatches() {
  try {
    const sevenDaysOut = new Date();
    sevenDaysOut.setDate(sevenDaysOut.getDate() + 7);

    const batches = await Batch.find({
      status: 'Active',
      expiryDate: { $lte: sevenDaysOut, $gte: new Date() },
    })
      .populate('productId', 'sku name category')
      .sort({ expiryDate: 1 });

    return batches.map((b) => ({
      productName: b.productId?.name || 'Unknown',
      sku: b.productId?.sku || 'N/A',
      batchNo: b.batchNo,
      quantity: b.quantity,
      expiryDate: b.expiryDate.toISOString().split('T')[0],
      daysLeft: Math.ceil((b.expiryDate - new Date()) / (1000 * 60 * 60 * 24)),
    }));
  } catch (error) {
    console.error('[CHAT] Expiry query error:', error.message);
    return [];
  }
}

function buildContextBlock(lowStock, expiring) {
  let context = '=== LIVE STORE DATA PARAMETERS ===\n';

  if (lowStock.length > 0) {
    context += '\n[LOW STOCK ALERT (Below Safety Level)]:\n';
    lowStock.forEach((item) => {
      context += `  - ${item.name} [${item.sku}]: ${item.currentStock} units (Safety: ${item.safetyLevel}, Deficit: ${item.deficit})\n`;
    });
  } else {
    context += '\n[STATUS] All products are above safety stock levels.\n';
  }

  if (expiring.length > 0) {
    context += '\n[BATCHES EXPIRING WITHIN 7 DAYS]:\n';
    expiring.forEach((batch) => {
      context += `  - ${batch.productName} [${batch.sku}] Batch ${batch.batchNo}: ${batch.quantity} units, expires ${batch.expiryDate} (${batch.daysLeft} days left)\n`;
    });
  } else {
    context += '\n[STATUS] No batches expiring within the next 7 days.\n';
  }

  context += '\n=================================\n';
  return context;
}
