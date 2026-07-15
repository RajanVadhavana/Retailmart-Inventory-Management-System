const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');

dotenv.config();

const User = require('./models/User');
const Product = require('./models/Product');
const Batch = require('./models/Batch');
const SalesLog = require('./models/SalesLog');

const PRODUCTS = [
  { sku: 'AMU-TZA-001', name: 'Amul Taaza Milk 500ml', category: 'Dairy', price: 27, minSafetyStock: 50 },
  { sku: 'AMU-BUT-002', name: 'Amul Butter 100g', category: 'Dairy', price: 56, minSafetyStock: 30 },
  { sku: 'PAR-G20-003', name: 'Parle-G Gold Biscuits 200g', category: 'Snacks', price: 30, minSafetyStock: 40 },
  { sku: 'MTR-RGP-004', name: 'MTR Rajma Masala 300g', category: 'Ready to Cook', price: 89, minSafetyStock: 20 },
  { sku: 'TAT-SAL-005', name: 'Tata Salt 1kg', category: 'Essentials', price: 28, minSafetyStock: 60 },
  { sku: 'BRT-NMK-006', name: 'Britannia NutriChoice Oats 150g', category: 'Snacks', price: 45, minSafetyStock: 25 },
  { sku: 'ITC-AAT-007', name: 'Aashirvaad Atta 5kg', category: 'Essentials', price: 299, minSafetyStock: 35 },
  { sku: 'HUL-SRF-008', name: 'Surf Excel Quick Wash 1kg', category: 'Home Care', price: 135, minSafetyStock: 20 },
  { sku: 'NES-MGI-009', name: 'Maggi 2-Minute Noodles Pack of 12', category: 'Instant Food', price: 144, minSafetyStock: 45 },
  { sku: 'DAB-RJA-010', name: 'Dabur Real Juice Mango 1L', category: 'Beverages', price: 105, minSafetyStock: 30 },
  { sku: 'HAL-CMP-011', name: 'Haldiram Cornflakes Mixture 400g', category: 'Snacks', price: 95, minSafetyStock: 20 },
  { sku: 'GDR-RFO-012', name: 'Godrej Refined Sunflower Oil 1L', category: 'Cooking Oil', price: 155, minSafetyStock: 25 },
  { sku: 'COL-MXF-013', name: 'Colgate MaxFresh Toothpaste 150g', category: 'Personal Care', price: 99, minSafetyStock: 30 },
  { sku: 'TAT-TEA-014', name: 'Tata Tea Premium 500g', category: 'Beverages', price: 265, minSafetyStock: 20 },
  { sku: 'AMU-LSI-015', name: 'Amul Lassi Mango 200ml (Pack 5)', category: 'Dairy', price: 90, minSafetyStock: 40 },
];

const DEMAND_PROFILES = {
  'Dairy':        { base: [18, 22, 25], weekendBoost: 1.4, seasonalAmp: 0.25, noise: 5 },
  'Snacks':       { base: [12, 15, 18], weekendBoost: 1.35, seasonalAmp: 0.3, noise: 4 },
  'Essentials':   { base: [10, 12, 15], weekendBoost: 1.1, seasonalAmp: 0.1, noise: 3 },
  'Ready to Cook':{ base: [6, 9, 12], weekendBoost: 1.2, seasonalAmp: 0.2, noise: 3 },
  'Instant Food': { base: [14, 18, 22], weekendBoost: 1.3, seasonalAmp: 0.35, noise: 5 },
  'Beverages':    { base: [8, 12, 14], weekendBoost: 1.25, seasonalAmp: 0.4, noise: 4 },
  'Home Care':    { base: [5, 7, 10], weekendBoost: 1.05, seasonalAmp: 0.1, noise: 2 },
  'Cooking Oil':  { base: [6, 8, 11], weekendBoost: 1.1, seasonalAmp: 0.15, noise: 3 },
  'Personal Care':{ base: [7, 9, 12], weekendBoost: 1.15, seasonalAmp: 0.1, noise: 3 },
};

function daysFromNow(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(0, 0, 0, 0);
  return d;
}

function daysAgo(days) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(0, 0, 0, 0);
  return d;
}

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

async function seed() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('[SEED] Connected to MongoDB');

    await User.deleteMany({});
    await Product.deleteMany({});
    await Batch.deleteMany({});
    await SalesLog.deleteMany({});
    console.log('[SEED] Cleared existing data');

    // ── Users ──
    const users = await User.create([
      { username: 'admin', password: 'admin123', role: 'Admin' },
      { username: 'manager', password: 'manager123', role: 'Manager' },
      { username: 'staff', password: 'staff123', role: 'Staff' },
    ]);
    console.log(`[SEED] Created ${users.length} users`);

    // ── Products ──
    const products = await Product.insertMany(PRODUCTS);
    console.log(`[SEED] Created ${products.length} products`);

    // ── Batches ──
    const batchDefinitions = [
      { productIdx: 0, batchNo: 'BN-AMT-2607A', quantity: 35, expiryDays: 3, receivedDaysAgo: 12 },
      { productIdx: 0, batchNo: 'BN-AMT-2607B', quantity: 60, expiryDays: 18, receivedDaysAgo: 5 },
      { productIdx: 1, batchNo: 'BN-AMB-2607A', quantity: 40, expiryDays: 45, receivedDaysAgo: 10 },
      { productIdx: 2, batchNo: 'BN-PLG-2607A', quantity: 12, expiryDays: 90, receivedDaysAgo: 30 },
      { productIdx: 3, batchNo: 'BN-MTR-2607A', quantity: 25, expiryDays: 5, receivedDaysAgo: 55 },
      { productIdx: 3, batchNo: 'BN-MTR-2607B', quantity: 18, expiryDays: 60, receivedDaysAgo: 8 },
      { productIdx: 4, batchNo: 'BN-TTS-2607A', quantity: 80, expiryDays: 365, receivedDaysAgo: 20 },
      { productIdx: 5, batchNo: 'BN-BRN-2607A', quantity: 15, expiryDays: 1, receivedDaysAgo: 59 },
      { productIdx: 5, batchNo: 'BN-BRN-2607B', quantity: 30, expiryDays: 30, receivedDaysAgo: 5 },
      { productIdx: 6, batchNo: 'BN-ITC-2607A', quantity: 10, expiryDays: 180, receivedDaysAgo: 15 },
      { productIdx: 7, batchNo: 'BN-HUL-2607A', quantity: 28, expiryDays: 365, receivedDaysAgo: 30 },
      { productIdx: 8, batchNo: 'BN-NES-2607A', quantity: 20, expiryDays: 6, receivedDaysAgo: 80 },
      { productIdx: 8, batchNo: 'BN-NES-2607B', quantity: 50, expiryDays: 120, receivedDaysAgo: 10 },
      { productIdx: 9, batchNo: 'BN-DAB-2607A', quantity: 22, expiryDays: 4, receivedDaysAgo: 56 },
      { productIdx: 9, batchNo: 'BN-DAB-2607B', quantity: 35, expiryDays: 90, receivedDaysAgo: 7 },
      { productIdx: 10, batchNo: 'BN-HAL-2607A', quantity: 30, expiryDays: 60, receivedDaysAgo: 20 },
      { productIdx: 11, batchNo: 'BN-GDR-2607A', quantity: 8, expiryDays: 200, receivedDaysAgo: 25 },
      { productIdx: 12, batchNo: 'BN-COL-2607A', quantity: 45, expiryDays: 365, receivedDaysAgo: 15 },
      { productIdx: 13, batchNo: 'BN-TTP-2607A', quantity: 12, expiryDays: 10, receivedDaysAgo: 80 },
      { productIdx: 13, batchNo: 'BN-TTP-2607B', quantity: 25, expiryDays: 120, receivedDaysAgo: 5 },
      { productIdx: 14, batchNo: 'BN-ALS-2607A', quantity: 8, expiryDays: 2, receivedDaysAgo: 12 },
    ];

    const batches = [];
    for (const def of batchDefinitions) {
      batches.push({
        productId: products[def.productIdx]._id,
        batchNo: def.batchNo,
        quantity: def.quantity,
        expiryDate: daysFromNow(def.expiryDays),
        receivedDate: daysAgo(def.receivedDaysAgo),
        status: 'Active',
      });
    }
    const createdBatches = await Batch.insertMany(batches);
    console.log(`[SEED] Created ${createdBatches.length} batches`);

    // ── Sales Logs (90 days of history for ALL 15 products) ──
    const salesLogs = [];

    for (const product of products) {
      const profile = DEMAND_PROFILES[product.category] || DEMAND_PROFILES['Essentials'];
      const baseDemand = pickRandom(profile.base);

      for (let day = 90; day >= 1; day--) {
        const date = daysAgo(day);
        const weekday = date.getDay();
        const weekendBoost = (weekday === 0 || weekday === 6) ? profile.weekendBoost : 1.0;
        const seasonalFactor = 1 + profile.seasonalAmp * Math.sin((2 * Math.PI * day) / 30);
        const trendFactor = 1 + 0.002 * (90 - day);
        const noise = (Math.random() - 0.5) * profile.noise * 2;

        const quantity = Math.max(1, Math.round(baseDemand * weekendBoost * seasonalFactor * trendFactor + noise));

        salesLogs.push({
          productId: product._id,
          quantitySold: quantity,
          timestamp: date,
        });
      }
    }

    await SalesLog.insertMany(salesLogs);
    console.log(`[SEED] Created ${salesLogs.length} sales log entries (all 15 products × 90 days)`);

    console.log('\n[SEED] ✅ Database seeded successfully!');
    console.log('[SEED] Login credentials:');
    console.log('  admin    / admin123    (Admin)');
    console.log('  manager  / manager123  (Manager)');
    console.log('  staff    / staff123    (Staff)');

    process.exit(0);
  } catch (error) {
    console.error('[SEED] ❌ Seeding failed:', error.message);
    process.exit(1);
  }
}

seed();
