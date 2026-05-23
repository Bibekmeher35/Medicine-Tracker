const express = require('express');
const router = express.Router();
const {
  updateLocation,
  getLiveLocationByEmployee,
  getLocationHistoryByOrder,
} = require('../controllers/locationController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

// All location endpoints require a logged-in session
router.use(protect);

// POST /api/location/update - Receive periodic GPS coordinate logs (Employee only)
router.post('/update', authorize('EMPLOYEE'), updateLocation);

// GET /api/location/live/:employeeId - Get latest live location coordinates
router.get('/live/:employeeId', getLiveLocationByEmployee);

// GET /api/location/order/:orderId - List historical coordinates trace for drawing order route path
router.get('/order/:orderId', getLocationHistoryByOrder);

module.exports = router;
