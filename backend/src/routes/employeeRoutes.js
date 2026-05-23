const express = require('express');
const router = express.Router();
const {
  getEmployees,
  getEmployeeOrders,
  getEmployeeLatestLocation,
  getEmployeeLocationHistory,
} = require('../controllers/employeeController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

// All employee-specific endpoints require authentication
router.use(protect);

// GET /api/employees - Fetch all delivery employees (Admin only)
router.get('/', authorize('ADMIN'), getEmployees);

// GET /api/employees/:id/orders - Fetch orders assigned to driver (Admin or Employee themselves)
router.get('/:id/orders', getEmployeeOrders);

// GET /api/employees/:id/location - Latest location point (Admin or active Store Customer)
router.get('/:id/location', getEmployeeLatestLocation);

// GET /api/employees/:id/location-history - Route coordinates trace (Admin or Employee themselves)
router.get('/:id/location-history', getEmployeeLocationHistory);

module.exports = router;
