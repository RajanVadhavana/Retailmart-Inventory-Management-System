const { OpenAI } = require('openai');

const openai = new OpenAI({ 
  baseURL: 'https://openrouter.ai/api/v1',
  apiKey: process.env.OPENAI_API_KEY 
});

exports.generateCampaign = async (req, res) => {
  try {
    const { batchInfo, discountPercent, additionalNotes } = req.body;

    if (!batchInfo || !discountPercent) {
      return res.status(400).json({
        success: false,
        message: 'Batch information and discount percentage are required.',
      });
    }

    let prompt = `You are a marketing specialist for RetailMart, a store in Bhavnagar, Gujarat.
Generate a WhatsApp broadcast message for a clearance sale.

PRODUCT DETAILS:
- Product Name: ${batchInfo.productName}
- Discount: ${discountPercent}%
- Original Price: ${batchInfo.price}
- Discounted Price: ${(batchInfo.price * (1 - discountPercent / 100)).toFixed(2)}`;

    if (additionalNotes) {
      prompt += `
- Additional Notes: ${additionalNotes}

REQUIREMENTS:
1. Follow the Additional Notes provided by the user closely (e.g., language, extra details).
2. ALWAYS include the store name "Retail Mart" and its address "કાળીયાબીડ, ભાવનગર" (or its translation).
3. ABSOLUTELY NO EMOJIS in the output. Remove all emojis.
4. NO MARKDOWN FORMATTING (like **). Output clean plain text.`;
    } else {
      prompt += `

Generate the exact following Gujarati template, replacing the bracketed placeholders with the actual Product Name and Discount Percentage. DO NOT ADD ANYTHING ELSE. DO NOT ADD EMOJIS OR MARKDOWN.

Retail Mart ની ખાસ ઓફર!

આજે [PRODUCT NAME] પર [XX% OFF] નો આકર્ષક ડિસ્કાઉન્ટ!

તમારા રોજિંદા ઉપયોગની વસ્તુઓ હવે વધુ બચત સાથે ખરીદવાની શ્રેષ્ઠ તક. પરિવાર સાથે આજે જ મુલાકાત લો અને આ ખાસ ઓફરનો લાભ મેળવો. 

ઓફર મર્યાદિત સમય માટે જ ઉપલબ્ધ છે.

Retail Mart
કાળીયાબીડ, ભાવનગર

આજે જ આવો... વધુ બચત કરો!`;
    }

    const response = await openai.chat.completions.create({
      model: 'openai/gpt-4o-mini',
      messages: [{ role: 'user', content: prompt }],
    });

    const generatedText = response.choices[0]?.message?.content;

    if (!generatedText) {
      return res.status(502).json({
        success: false,
        message: 'AI model returned an empty response.',
      });
    }

    res.json({
      success: true,
      data: {
        campaign: generatedText,
        metadata: {
          product: batchInfo.productName,
          discount: `${discountPercent}%`,
          generatedAt: new Date().toISOString(),
        },
      },
    });
  } catch (error) {
    console.error('[CAMPAIGN] Generation error:', error.message);
    res.status(500).json({
      success: false,
      message: `Campaign generation failed: ${error.message}`,
    });
  }
};
