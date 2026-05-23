const express = require('express');
const router = express.Router();
const {
  placeOrder,
  getOrders,
  getOrderById,
  confirmOrder,
  dispatchOrder,
  assignEmployeeToOrder,
  deliverOrder,
  cancelOrder,
} = require('../controllers/orderController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

// All order endpoints require active session authentication
router.use(protect);

// GET /api/orders - List all accessible orders
// POST /api/orders - Place a new order (Store User only)
router.route('/')
  .get(getOrders)
  .post(authorize('STORE'), placeOrder);

// GET /api/orders/:id - Fetch details of specific order (Access checked in controller)
router.get('/:id', getOrderById);

// Admin-only order lifecycle approvals
router.patch('/:id/confirm', authorize('ADMIN'), confirmOrder);
router.patch('/:id/dispatch', authorize('ADMIN'), dispatchOrder);
router.patch('/:id/assign-employee', authorize('ADMIN'), assignEmployeeToOrder);

// Employee (Assigned driver) or Admin order completion
router.patch('/:id/delivered', authorize('ADMIN', 'EMPLOYEE'), deliverOrder);

// Cancellation endpoint (Store user for pending, Admin anytime)
router.patch('/:id/cancel', authorize('ADMIN', 'STORE'), cancelOrder);

module.exports = router;
