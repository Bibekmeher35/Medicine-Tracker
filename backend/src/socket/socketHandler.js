const Location = require('../models/Location');
const Order = require('../models/Order');

const socketHandler = (io) => {
  io.on('connection', (socket) => {
    console.log(`Socket Client Connected: ${socket.id}`);

    // Event 2: adminTrackOrder
    // Payload: { orderId }
    socket.on('adminTrackOrder', (data) => {
      const { orderId } = data;
      if (orderId) {
        const roomName = `order_${orderId}`;
        socket.join(roomName);
        console.log(`Socket Client ${socket.id} joined tracking room: ${roomName}`);
      }
    });

    // Event 1: employeeLocationUpdate
    // Payload: { employeeId, orderId, latitude, longitude, speed, heading, timestamp }
    socket.on('employeeLocationUpdate', async (data) => {
      try {
        const { employeeId, orderId, latitude, longitude, speed, heading, timestamp } = data;

        if (!employeeId || !orderId || latitude === undefined || longitude === undefined) {
          console.error(`[Socket Error] Invalid telemetry payload from ${socket.id}:`, data);
          return;
        }

        // Validate that order is active (OUT_FOR_DELIVERY)
        const order = await Order.findById(orderId);
        if (!order) {
          console.error(`[Socket Error] Order not found: ${orderId}`);
          return;
        }

        if (order.status !== 'OUT_FOR_DELIVERY') {
          console.log(`[Socket Warn] GPS rejected. Order status is ${order.status}, must be OUT_FOR_DELIVERY.`);
          return;
        }

        // Save location trace into database
        const savedLocation = await Location.create({
          employeeId,
          orderId,
          latitude: Number(latitude),
          longitude: Number(longitude),
          speed: Number(speed || 0),
          heading: Number(heading || 0),
          timestamp: timestamp || Date.now(),
        });

        const livePayload = {
          employeeId: employeeId.toString(),
          orderId: orderId.toString(),
          latitude: Number(latitude),
          longitude: Number(longitude),
          speed: Number(speed || 0),
          heading: Number(heading || 0),
          timestamp: savedLocation.timestamp,
        };

        // Event 3: liveLocationUpdated
        // Broadcast location data to the specific room and globally
        const roomName = `order_${orderId}`;
        io.to(roomName).emit('liveLocationUpdated', livePayload);
        io.emit('liveLocationUpdated', livePayload); // Global emission for admin dashboard overview
        
        console.log(`[Socket GPS] Tracked employee ${employeeId} on order ${orderId} -> Lat: ${latitude}, Lng: ${longitude}`);
      } catch (error) {
        console.error('[Socket Error] Failed to process telemetry update:', error.message);
      }
    });

    // Handle Client unsubscribing/leaving order room
    socket.on('adminUntrackOrder', (data) => {
      const { orderId } = data;
      if (orderId) {
        const roomName = `order_${orderId}`;
        socket.leave(roomName);
        console.log(`Socket Client ${socket.id} left tracking room: ${roomName}`);
      }
    });

    socket.on('disconnect', () => {
      console.log(`Socket Client Disconnected: ${socket.id}`);
    });
  });
};

module.exports = socketHandler;
