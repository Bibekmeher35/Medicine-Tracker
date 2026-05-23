const Medicine = require('../models/Medicine');
const { adjustStock } = require('../utils/stockUtils');

// @desc    Create a new medicine
// @route   POST /api/medicines
// @access  Private/Admin
const createMedicine = async (req, res, next) => {
  try {
    const { name, companyName, category, description, batchNumber, expiryDate, price, stockQuantity, unit, imageUrl } = req.body;

    const exists = await Medicine.findOne({ batchNumber });
    if (exists) {
      res.status(400);
      throw new Error(`Medicine with batch number ${batchNumber} already exists`);
    }

    const medicine = await Medicine.create({
      name,
      companyName,
      category,
      description,
      batchNumber,
      expiryDate,
      price,
      stockQuantity,
      unit,
      imageUrl: imageUrl || '',
    });

    // Record initial stock transaction if stock quantity is greater than 0
    if (stockQuantity > 0) {
      await adjustStock(
        medicine._id,
        stockQuantity,
        'IN',
        'STOCK_ADDED',
        req.user._id
      );
    }

    res.status(201).json({
      success: true,
      data: medicine,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all medicines (supports search, category filter, stock level filter)
// @route   GET /api/medicines
// @access  Private (All Authenticated users)
const getMedicines = async (req, res, next) => {
  try {
    const { search, category, isAvailable, lowStock } = req.query;

    const query = {};

    // Filter by availability for Store Users
    if (req.user.role === 'STORE') {
      query.isAvailable = true;
    } else if (isAvailable !== undefined) {
      query.isAvailable = isAvailable === 'true';
    }

    // Filter by category
    if (category) {
      query.category = { $regex: category, $options: 'i' };
    }

    // Filter by name or company name search keyword
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { companyName: { $regex: search, $options: 'i' } },
      ];
    }

    // Filter for low stock alert (e.g. quantity < 10)
    if (lowStock === 'true') {
      query.stockQuantity = { $lt: 10 };
    }

    const medicines = await Medicine.find(query).sort({ name: 1 });

    res.json({
      success: true,
      count: medicines.length,
      data: medicines,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single medicine details
// @route   GET /api/medicines/:id
// @access  Private (All Authenticated users)
const getMedicineById = async (req, res, next) => {
  try {
    const medicine = await Medicine.findById(req.params.id);

    if (!medicine) {
      res.status(404);
      throw new Error('Medicine not found');
    }

    res.json({
      success: true,
      data: medicine,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update medicine details
// @route   PUT /api/medicines/:id
// @access  Private/Admin
const updateMedicine = async (req, res, next) => {
  try {
    const { name, companyName, category, description, batchNumber, expiryDate, price, unit, imageUrl, isAvailable } = req.body;

    const medicine = await Medicine.findById(req.params.id);

    if (!medicine) {
      res.status(404);
      throw new Error('Medicine not found');
    }

    // Update fields except stock (stock is adjusted by specific Stock API)
    medicine.name = name || medicine.name;
    medicine.companyName = companyName || medicine.companyName;
    medicine.category = category || medicine.category;
    medicine.description = description || medicine.description;
    medicine.batchNumber = batchNumber || medicine.batchNumber;
    medicine.expiryDate = expiryDate || medicine.expiryDate;
    medicine.price = price !== undefined ? price : medicine.price;
    medicine.unit = unit || medicine.unit;
    medicine.imageUrl = imageUrl !== undefined ? imageUrl : medicine.imageUrl;
    
    if (isAvailable !== undefined) {
      medicine.isAvailable = isAvailable;
    }

    const updatedMedicine = await medicine.save();

    res.json({
      success: true,
      data: updatedMedicine,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a medicine
// @route   DELETE /api/medicines/:id
// @access  Private/Admin
const deleteMedicine = async (req, res, next) => {
  try {
    const medicine = await Medicine.findById(req.params.id);

    if (!medicine) {
      res.status(404);
      throw new Error('Medicine not found');
    }

    await Medicine.deleteOne({ _id: req.params.id });

    res.json({
      success: true,
      message: 'Medicine deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Patch/Update medicine stock quantity (manual add/subtraction)
// @route   PATCH /api/medicines/:id/stock
// @access  Private/Admin
const adjustMedicineStock = async (req, res, next) => {
  try {
    const { quantity, type, reason } = req.body; // type: 'IN' or 'OUT'

    if (!quantity || !type || !['IN', 'OUT'].includes(type)) {
      res.status(400);
      throw new Error('Please provide valid stock quantity and transaction type (IN/OUT)');
    }

    const medicine = await Medicine.findById(req.params.id);
    if (!medicine) {
      res.status(404);
      throw new Error('Medicine not found');
    }

    const cleanReason = reason || 'MANUAL_UPDATE';

    const updatedMedicine = await adjustStock(
      medicine._id,
      Number(quantity),
      type,
      cleanReason,
      req.user._id
    );

    res.json({
      success: true,
      message: `Stock successfully adjusted for ${updatedMedicine.name}`,
      data: updatedMedicine,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createMedicine,
  getMedicines,
  getMedicineById,
  updateMedicine,
  deleteMedicine,
  adjustMedicineStock,
};
