const Order = require('../models/Order');
const Medicine = require('../models/Medicine');
const User = require('../models/User');
const { checkStockAvailable, adjustStock } = require('../utils/stockUtils');

// @desc    Place a new order
// @route   POST /api/orders
// @access  Private/Store
const placeOrder = async (req, res, next) => {
  try {
    const { medicines, deliveryAddress, storeLocation } = req.body;

    if (!medicines || medicines.length === 0) {
      res.status(400);
      throw new Error('Please select at least one medicine to order');
    }

    if (!deliveryAddress || !storeLocation || !storeLocation.latitude || !storeLocation.longitude) {
      res.status(400);
      throw new Error('Please provide delivery address and GPS coordinates');
    }

    // 1. Validate requested quantity is available
    await checkStockAvailable(medicines);

    // 2. Fetch full medicine details, verify price and calculate sums
    const parsedMedicines = [];
    let totalAmount = 0;

    for (const item of medicines) {
      const medicine = await Medicine.findById(item.medicineId);
      if (!medicine) {
        res.status(404);
        throw new Error(`Medicine not found for ID: ${item.medicineId}`);
      }

      const itemTotal = Number((medicine.price * item.quantity).toFixed(2));
      totalAmount += itemTotal;

      parsedMedicines.push({
        medicineId: medicine._id,
        name: medicine.name,
        quantity: Number(item.quantity),
        price: medicine.price,
        totalPrice: itemTotal,
      });
    }

    // 3. Create the order in PENDING status (without reducing stock)
    const order = await Order.create({
      storeUserId: req.user._id,
      medicines: parsedMedicines,
      totalAmount: Number(totalAmount.toFixed(2)),
      deliveryAddress,
      storeLocation,
      status: 'PENDING',
    });

    res.status(201).json({
      success: true,
      data: order,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all orders (role based filtering)
// @route   GET /api/orders
// @access  Private
const getOrders = async (req, res, next) => {
  try {
    let query = {};
    const { status } = req.query;

    if (status) {
      query.status = status;
    }

    // Role-based access controls
    if (req.user.role === 'STORE') {
      // Store user can only see their own orders
      query.storeUserId = req.user._id;
    } else if (req.user.role === 'EMPLOYEE') {
      // Employee can only see orders assigned to them
      query.assignedEmployeeId = req.user._id;
    }

    const orders = await Order.find(query)
      .populate('storeUserId', 'name email phone address')
      .populate('assignedEmployeeId', 'name email phone')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: orders.length,
      data: orders,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get order details
// @route   GET /api/orders/:id
// @access  Private
const getOrderById = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('storeUserId', 'name email phone address')
      .populate('assignedEmployeeId', 'name email phone');

    if (!order) {
      res.status(404);
      throw new Error('Order not found');
    }

    // Access protection: Admin can view all. Others only their own/assigned
    if (req.user.role === 'STORE' && order.storeUserId._id.toString() !== req.user._id.toString()) {
      res.status(403);
      throw new Error('Not authorized to view this order');
    }

    if (req.user.role === 'EMPLOYEE' && order.assignedEmployeeId && order.assignedEmployeeId._id.toString() !== req.user._id.toString()) {
      res.status(403);
      throw new Error('Not authorized to view this order');
    }

    res.json({
      success: true,
      data: order,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Confirm a pending order
// @route   PATCH /api/orders/:id/confirm
// @access  Private/Admin
const confirmOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);

    if (!order) {
      res.status(404);
      throw new Error('Order not found');
    }

    if (order.status !== 'PENDING') {
      res.status(400);
      throw new Error(`Cannot confirm order, currently in status: ${order.status}`);
    }

    order.status = 'CONFIRMED';
    const updatedOrder = await order.save();

    // Socket.io Status Update Emission
    const io = req.app.get('io');
    if (io) {
      io.emit('orderStatusUpdated', { orderId: order._id, status: 'CONFIRMED' });
    }

    res.json({
      success: true,
      data: updatedOrder,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Dispatch order (validates and reduces medicine stock)
// @route   PATCH /api/orders/:id/dispatch
// @access  Private/Admin
const dispatchOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);

    if (!order) {
      res.status(404);
      throw new Error('Order not found');
    }

    if (order.status !== 'CONFIRMED' && order.status !== 'PENDING') {
      res.status(400);
      throw new Error(`Only pending or confirmed orders can be dispatched. Current status: ${order.status}`);
    }

    // 1. Double check stock before decrementing
    await checkStockAvailable(order.medicines);

    // 2. Reduce stock & record stock transaction OUT with reason ORDER_DISPATCHED
    for (const item of order.medicines) {
      await adjustStock(
        item.medicineId,
        item.quantity,
        'OUT',
        'ORDER_DISPATCHED',
        req.user._id,
        order._id
      );
    }

    // 3. Update order properties
    order.status = 'DISPATCHED';
    order.dispatchedAt = Date.now();
    const updatedOrder = await order.save();

    // Socket.io Status Update Emission
    const io = req.app.get('io');
    if (io) {
      io.emit('orderStatusUpdated', { orderId: order._id, status: 'DISPATCHED' });
    }

    res.json({
      success: true,
      message: 'Order dispatched and stock adjusted successfully',
      data: updatedOrder,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Assign delivery employee to dispatched order
// @route   PATCH /api/orders/:id/assign-employee
// @access  Private/Admin
const assignEmployeeToOrder = async (req, res, next) => {
  try {
    const { employeeId } = req.body;

    if (!employeeId) {
      res.status(400);
      throw new Error('Please provide employee ID');
    }

    const order = await Order.findById(req.params.id);
    if (!order) {
      res.status(404);
      throw new Error('Order not found');
    }

    if (order.status !== 'DISPATCHED') {
      res.status(400);
      throw new Error(`Order must be in DISPATCHED status to assign delivery partners. Current: ${order.status}`);
    }

    const employee = await User.findById(employeeId);
    if (!employee || employee.role !== 'EMPLOYEE') {
      res.status(404);
      throw new Error('Employee not found or role is not employee');
    }

    if (!employee.isActive) {
      res.status(400);
      throw new Error('Selected employee is currently inactive');
    }

    order.assignedEmployeeId = employeeId;
    order.status = 'OUT_FOR_DELIVERY'; // Status becomes OUT_FOR_DELIVERY upon driver assignment
    const updatedOrder = await order.save();

    // Socket.io Status Update Emission
    const io = req.app.get('io');
    if (io) {
      io.emit('orderStatusUpdated', { orderId: order._id, status: 'OUT_FOR_DELIVERY' });
    }

    res.json({
      success: true,
      message: 'Delivery partner assigned successfully. Order is out for delivery.',
      data: updatedOrder,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Mark order as DELIVERED
// @route   PATCH /api/orders/:id/delivered
// @access  Private (Employee or Admin)
const deliverOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);

    if (!order) {
      res.status(404);
      throw new Error('Order not found');
    }

    if (order.status !== 'OUT_FOR_DELIVERY') {
      res.status(400);
      throw new Error(`Order must be OUT_FOR_DELIVERY to mark as delivered. Current status: ${order.status}`);
    }

    // Only assigned driver or admin can close delivery
    if (req.user.role === 'EMPLOYEE' && order.assignedEmployeeId.toString() !== req.user._id.toString()) {
      res.status(403);
      throw new Error('You are not authorized to complete this delivery');
    }

    order.status = 'DELIVERED';
    order.deliveredAt = Date.now();
    const updatedOrder = await order.save();

    // Socket.io Status Update Emission
    const io = req.app.get('io');
    if (io) {
      io.emit('orderStatusUpdated', { orderId: order._id, status: 'DELIVERED' });
    }

    res.json({
      success: true,
      message: 'Order marked as DELIVERED. Active tracking closed.',
      data: updatedOrder,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Cancel order (before dispatch: simple cancel; after dispatch: requires restoral config)
// @route   PATCH /api/orders/:id/cancel
// @access  Private (Store owner for pending, Admin anytime)
const cancelOrder = async (req, res, next) => {
  try {
    const { restoreStock } = req.body; // true/false (for admin post-dispatch cancellations)
    const order = await Order.findById(req.params.id);

    if (!order) {
      res.status(404);
      throw new Error('Order not found');
    }

    // Business checks
    if (order.status === 'DELIVERED' || order.status === 'CANCELLED') {
      res.status(400);
      throw new Error(`Cannot cancel an order that is already ${order.status}`);
    }

    // Store users can only cancel their own pending/confirmed orders prior to dispatch
    if (req.user.role === 'STORE') {
      if (order.storeUserId.toString() !== req.user._id.toString()) {
        res.status(403);
        throw new Error('Not authorized to cancel this order');
      }
      if (['DISPATCHED', 'OUT_FOR_DELIVERY'].includes(order.status)) {
        res.status(400);
        throw new Error('Cannot cancel order after dispatch. Please contact Admin.');
      }
    }

    const originalStatus = order.status;
    order.status = 'CANCELLED';
    const updatedOrder = await order.save();

    // If order was already dispatched and admin explicitly confirms inventory restoral
    if (['DISPATCHED', 'OUT_FOR_DELIVERY'].includes(originalStatus) && restoreStock === true && req.user.role === 'ADMIN') {
      for (const item of order.medicines) {
        await adjustStock(
          item.medicineId,
          item.quantity,
          'IN',
          'ORDER_CANCELLED',
          req.user._id,
          order._id
        );
      }
    }

    // Socket.io Status Update Emission
    const io = req.app.get('io');
    if (io) {
      io.emit('orderStatusUpdated', { orderId: order._id, status: 'CANCELLED' });
    }

    res.json({
      success: true,
      message: `Order successfully CANCELLED.${restoreStock === true ? ' Stock quantities restored.' : ''}`,
      data: updatedOrder,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  placeOrder,
  getOrders,
  getOrderById,
  confirmOrder,
  dispatchOrder,
  assignEmployeeToOrder,
  deliverOrder,
  cancelOrder,
};
