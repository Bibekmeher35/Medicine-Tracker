const express = require('express');
const cors = require('cors');
const path = require('path');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

// Import Route Handlers
const authRoutes = require('./routes/authRoutes');
const medicineRoutes = require('./routes/medicineRoutes');
const orderRoutes = require('./routes/orderRoutes');
const employeeRoutes = require('./routes/employeeRoutes');
const locationRoutes = require('./routes/locationRoutes');

const app = express();

// Set Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve Admin Web Portal statically under /admin
app.use('/admin', express.static(path.join(__dirname, '../../admin-web')));


// Health Check Endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'OK', message: 'Medicine Tracker API is fully operational' });
});

// Map REST Routing Paths
app.use('/api/auth', authRoutes);
app.use('/api/medicines', medicineRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/employees', employeeRoutes);
app.use('/api/location', locationRoutes);

// Catch Fallback Routes
app.use(notFound);

// Catch Global Exceptions
app.use(errorHandler);

module.exports = app;
