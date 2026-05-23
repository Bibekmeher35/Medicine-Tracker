const Medicine = require('../models/Medicine');
const StockTransaction = require('../models/StockTransaction');

/**
 * Validates if the requested quantities are available in stock.
 * @param {Array} orderMedicines - Array of { medicineId, quantity, name }
 * @returns {Promise<Boolean>} - True if stock is fully available, throws Error otherwise
 */
const checkStockAvailable = async (orderMedicines) => {
  for (const item of orderMedicines) {
    const medicine = await Medicine.findById(item.medicineId);
    if (!medicine) {
      throw new Error(`Medicine ${item.name || item.medicineId} not found`);
    }
    if (medicine.stockQuantity < item.quantity) {
      throw new Error(
        `Insufficient stock for ${medicine.name}. Requested: ${item.quantity}, Available: ${medicine.stockQuantity}`
      );
    }
  }
  return true;
};

/**
 * Atomic style inventory adjustment and audit logging.
 * @param {String} medicineId - Target Medicine ObjectId
 * @param {Number} quantity - Shift quantity (must be positive)
 * @param {String} type - 'IN' or 'OUT'
 * @param {String} reason - Reason enum
 * @param {String} createdBy - User performing the transaction (Admin/System)
 * @param {String} [orderId] - Optional associated Order ID
 */
const adjustStock = async (medicineId, quantity, type, reason, createdBy, orderId = null) => {
  if (quantity <= 0) {
    throw new Error('Transaction quantity must be greater than zero');
  }

  const medicine = await Medicine.findById(medicineId);
  if (!medicine) {
    throw new Error('Medicine not found for stock adjustment');
  }

  if (type === 'OUT') {
    if (medicine.stockQuantity < quantity) {
      throw new Error(`Cannot complete OUT transaction. Insufficient stock for ${medicine.name}`);
    }
    medicine.stockQuantity -= quantity;
  } else if (type === 'IN') {
    medicine.stockQuantity += quantity;
  } else {
    throw new Error('Invalid transaction type. Must be IN or OUT');
  }

  // Pre-save hook automatically updates isAvailable
  await medicine.save();

  // Create audit transaction log
  const transaction = new StockTransaction({
    medicineId,
    type,
    quantity,
    reason,
    orderId,
    createdBy,
  });
  await transaction.save();

  return medicine;
};

module.exports = {
  checkStockAvailable,
  adjustStock,
};
