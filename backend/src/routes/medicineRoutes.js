const express = require('express');
const router = express.Router();
const {
  createMedicine,
  getMedicines,
  getMedicineById,
  updateMedicine,
  deleteMedicine,
  adjustMedicineStock,
} = require('../controllers/medicineController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

// All medicine endpoints require a logged-in user session
router.use(protect);

// GET /api/medicines - List all medicines (All roles)
// POST /api/medicines - Create a new medicine (Admin only)
router.route('/')
  .get(getMedicines)
  .post(authorize('ADMIN'), createMedicine);

// GET, PUT, DELETE for specific medicine details
router.route('/:id')
  .get(getMedicineById)
  .put(authorize('ADMIN'), updateMedicine)
  .delete(authorize('ADMIN'), deleteMedicine);

// Admin-only manual inventory adjustments
router.patch('/:id/stock', authorize('ADMIN'), adjustMedicineStock);

module.exports = router;
