const express = require('express');
const router = express.Router();

const { protect, adminOnly } = require('../middleware/authMiddleware');
const authController = require('../controllers/authController');
const inventoryController = require('../controllers/inventoryController');
const analyticsController = require('../controllers/analyticsController');
const campaignController = require('../controllers/campaignController');
const chatController = require('../controllers/chatController');

// ── Auth (Public) ──────────────────────────────────────────
router.post('/auth/register', authController.register);
router.post('/auth/login', authController.login);

// ── Auth (Protected) ──────────────────────────────────────
router.get('/auth/profile', protect, authController.getProfile);

// ── User Management (Admin Only) ──────────────────────────
router.get('/auth/users', protect, adminOnly, authController.getUsers);
router.delete('/auth/users/:id', protect, adminOnly, authController.deleteUser);
router.patch('/auth/users/:id/role', protect, adminOnly, authController.updateUserRole);

// ── Inventory ──────────────────────────────────────────────
router.get('/inventory/products', protect, inventoryController.getProducts);
router.post('/inventory/products', protect, inventoryController.createProduct);
router.get('/inventory/batches', protect, inventoryController.getBatches);
router.post('/inventory/batches', protect, inventoryController.createBatch);
router.patch('/inventory/batches/:id/status', protect, inventoryController.updateBatchStatus);
router.get('/inventory/near-expiry', protect, inventoryController.getNearExpiryBatches);
router.get('/inventory/stock-summary', protect, inventoryController.getStockSummary);

// ── Analytics ──────────────────────────────────────────────
router.get('/analytics/dashboard', protect, analyticsController.getDashboardStats);
router.get('/analytics/forecast/:productId', protect, analyticsController.getForecast);
router.get('/analytics/sales-logs', protect, analyticsController.getSalesLogs);
router.post('/analytics/sales', protect, analyticsController.recordSale);

// ── Campaign ───────────────────────────────────────────────
router.post('/campaign/generate', protect, campaignController.generateCampaign);

// ── Chat ───────────────────────────────────────────────────
router.post('/chat/message', protect, chatController.sendMessage);

module.exports = router;
