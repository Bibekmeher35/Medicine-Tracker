const Location = require('../models/Location');
const Order = require('../models/Order');

// @desc    Update employee location (periodic GPS logger during delivery)
// @route   POST /api/location/update
// @access  Private/Employee
const updateLocation = async (req, res, next) => {
  try {
    const { orderId, latitude, longitude, speed, heading, timestamp } = req.body;
    const employeeId = req.user._id;

    if (!orderId || latitude === undefined || longitude === undefined) {
      res.status(400);
      throw new Error('Please provide orderId, latitude, and longitude');
    }

    // 1. Verify that the order is actually active and assigned to this employee
    const order = await Order.findById(orderId);
    if (!order) {
      res.status(404);
      throw new Error('Order not found');
    }

    if (order.assignedEmployeeId && order.assignedEmployeeId.toString() !== employeeId.toString()) {
      res.status(403);
      throw new Error('You are not authorized to update location for this order');
    }

    // 2. Only store coordinates during active delivery status
    if (order.status !== 'OUT_FOR_DELIVERY') {
      return res.status(400).json({
        success: false,
        message: `Location tracking rejected. Order status is ${order.status}, must be OUT_FOR_DELIVERY.`,
      });
    }

    // 3. Save to MongoDB
    const location = await Location.create({
      employeeId,
      orderId,
      latitude,
      longitude,
      speed: speed || 0,
      heading: heading || 0,
      timestamp: timestamp || Date.now(),
    });

    // 4. Emit real-time updates through Socket.io to administrators
    const io = req.app.get('io');
    if (io) {
      const payload = {
        employeeId: employeeId.toString(),
        orderId: orderId.toString(),
        latitude: Number(latitude),
        longitude: Number(longitude),
        speed: Number(speed || 0),
        heading: Number(heading || 0),
        timestamp: location.timestamp,
      };

      // Broadcast globally or specifically inside the order tracking room
      io.to(`order_${orderId}`).emit('liveLocationUpdated', payload);
      io.emit('liveLocationUpdated', payload); // Fallback global broadcast for dashboard mapping
    }

    res.status(201).json({
      success: true,
      message: 'Location coordinate logged and broadcasted successfully',
      data: location,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get live employee location by employee ID
// @route   GET /api/location/live/:employeeId
// @access  Private (Admin or active Customer)
const getLiveLocationByEmployee = async (req, res, next) => {
  try {
    const { employeeId } = req.params;

    const latestLocation = await Location.findOne({ employeeId })
      .sort({ timestamp: -1 })
      .populate('employeeId', 'name phone');

    if (!latestLocation) {
      res.status(404);
      throw new Error('No live coordinates found for this employee');
    }

    res.json({
      success: true,
      data: latestLocation,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all location traces recorded for a specific order
// @route   GET /api/location/order/:orderId
// @access  Private (Admin or Store Customer who placed this order)
const getLocationHistoryByOrder = async (req, res, next) => {
  try {
    const { orderId } = req.params;

    const order = await Order.findById(orderId);
    if (!order) {
      res.status(404);
      throw new Error('Order not found');
    }

    // Access control: Admin or the store user who placed the order
    if (req.user.role === 'STORE' && order.storeUserId.toString() !== req.user._id.toString()) {
      res.status(403);
      throw new Error('Not authorized to track this order');
    }

    const locations = await Location.find({ orderId })
      .sort({ timestamp: 1 }); // Oldest to newest trace for route mapping

    res.json({
      success: true,
      count: locations.length,
      data: locations,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  updateLocation,
  getLiveLocationByEmployee,
  getLocationHistoryByOrder,
};
