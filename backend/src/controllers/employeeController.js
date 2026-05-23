const User = require('../models/User');
const Order = require('../models/Order');
const Location = require('../models/Location');

// @desc    Get all employees/delivery partners
// @route   GET /api/employees
// @access  Private/Admin
const getEmployees = async (req, res, next) => {
  try {
    const employees = await User.find({ role: 'EMPLOYEE' })
      .select('-password')
      .sort({ name: 1 });

    res.json({
      success: true,
      count: employees.length,
      data: employees,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get orders assigned to a specific employee
// @route   GET /api/employees/:id/orders
// @access  Private (Admin or assigned Employee themselves)
const getEmployeeOrders = async (req, res, next) => {
  try {
    const employeeId = req.params.id;

    // Enforce matching employee user or admin
    if (req.user.role === 'EMPLOYEE' && req.user._id.toString() !== employeeId) {
      res.status(403);
      throw new Error('Not authorized to view another employee\'s tasks');
    }

    const orders = await Order.find({ assignedEmployeeId: employeeId })
      .populate('storeUserId', 'name email phone address')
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

// @desc    Get latest live location coordinate of an employee
// @route   GET /api/employees/:id/location
// @access  Private (Admin or Store Customer linked to active shipment)
const getEmployeeLatestLocation = async (req, res, next) => {
  try {
    const employeeId = req.params.id;

    // Fetch the single latest location point recorded for this driver
    const latestLocation = await Location.findOne({ employeeId })
      .sort({ timestamp: -1 })
      .populate('employeeId', 'name phone');

    if (!latestLocation) {
      return res.status(200).json({
        success: true,
        message: 'No location tracking history found for this employee',
        data: null,
      });
    }

    // Access check: If Store role, verify this employee is delivering an active order of theirs
    if (req.user.role === 'STORE') {
      const activeDelivery = await Order.findOne({
        storeUserId: req.user._id,
        assignedEmployeeId: employeeId,
        status: 'OUT_FOR_DELIVERY',
      });

      if (!activeDelivery) {
        res.status(403);
        throw new Error('Not authorized to track this employee. No active shipments in progress.');
      }
    }

    res.json({
      success: true,
      data: latestLocation,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get historical route coordinate logs for employee delivery
// @route   GET /api/employees/:id/location-history
// @access  Private/Admin (or Employee themselves)
const getEmployeeLocationHistory = async (req, res, next) => {
  try {
    const employeeId = req.params.id;
    const { orderId } = req.query;

    // Access verification
    if (req.user.role === 'EMPLOYEE' && req.user._id.toString() !== employeeId) {
      res.status(403);
      throw new Error('Not authorized to view other employee\'s route logs');
    }

    const query = { employeeId };
    if (orderId) {
      query.orderId = orderId;
    }

    const locationHistory = await Location.find(query)
      .sort({ timestamp: 1 }); // Sorted oldest-to-newest to draw the route path

    res.json({
      success: true,
      count: locationHistory.length,
      data: locationHistory,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getEmployees,
  getEmployeeOrders,
  getEmployeeLatestLocation,
  getEmployeeLocationHistory,
};
