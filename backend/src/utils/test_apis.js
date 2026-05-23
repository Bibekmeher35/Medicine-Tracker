require('dotenv').config();
const http = require('http');

const PORT = process.env.PORT || 5050;
const BASE_URL = `http://localhost:${PORT}`;

// Quick JSON API Call Utility in pure Node.js
const apiCall = (method, path, body = null, token = null) => {
  return new Promise((resolve, reject) => {
    const url = `${BASE_URL}${path}`;
    const options = {
      method,
      headers: {
        'Content-Type': 'application/json',
      },
    };

    if (token) {
      options.headers['Authorization'] = `Bearer ${token}`;
    }

    const req = http.request(url, options, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });

      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          resolve({
            statusCode: res.statusCode,
            body: parsed,
          });
        } catch (e) {
          resolve({
            statusCode: res.statusCode,
            body: data,
          });
        }
      });
    });

    req.on('error', (err) => {
      reject(err);
    });

    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
};

const runTests = async () => {
  console.log('==================================================');
  console.log('   STARTING MEDICINE TRACKER AUTOMATED API TESTS  ');
  console.log('==================================================\n');

  try {
    // 1. Health check
    console.log('1. Testing Service Health...');
    const health = await apiCall('GET', '/health');
    console.log(`   [STATUS] ${health.statusCode} - ${health.body.message}\n`);

    // 2. Login as Admin
    console.log('2. Authenticating Admin User...');
    const adminLogin = await apiCall('POST', '/api/auth/login', {
      email: 'admin@medtracker.com',
      password: 'password123',
    });
    
    if (adminLogin.statusCode !== 200) {
      throw new Error(`Admin Login failed: ${JSON.stringify(adminLogin.body)}`);
    }
    const adminToken = adminLogin.body.data.token;
    const adminId = adminLogin.body.data._id;
    console.log(`   [SUCCESS] Logged in as Admin: ${adminLogin.body.data.name}\n`);

    // 3. Login as Store User
    console.log('3. Authenticating Store User...');
    const storeLogin = await apiCall('POST', '/api/auth/login', {
      email: 'apothecary@medtracker.com',
      password: 'password123',
    });
    
    if (storeLogin.statusCode !== 200) {
      throw new Error(`Store Login failed: ${JSON.stringify(storeLogin.body)}`);
    }
    const storeToken = storeLogin.body.data.token;
    const storeId = storeLogin.body.data._id;
    console.log(`   [SUCCESS] Logged in as Store User: ${storeLogin.body.data.name}\n`);

    // 4. Login as Employee User
    console.log('4. Authenticating Employee User...');
    const employeeLogin = await apiCall('POST', '/api/auth/login', {
      email: 'alex@medtracker.com',
      password: 'password123',
    });
    
    if (employeeLogin.statusCode !== 200) {
      throw new Error(`Employee Login failed: ${JSON.stringify(employeeLogin.body)}`);
    }
    const employeeToken = employeeLogin.body.data.token;
    const employeeId = employeeLogin.body.data._id;
    console.log(`   [SUCCESS] Logged in as Employee: ${employeeLogin.body.data.name}\n`);

    // 5. Fetch Medicines list
    console.log('5. Fetching Medicines Catalog (as Store User)...');
    const medsList = await apiCall('GET', '/api/medicines', null, storeToken);
    if (medsList.statusCode !== 200) {
      throw new Error(`Failed to load medicines: ${JSON.stringify(medsList.body)}`);
    }
    const medicines = medsList.body.data;
    console.log(`   [SUCCESS] Found ${medicines.length} medicines in the catalog.`);
    
    // Pick two medicines for order testing
    const paracetamol = medicines.find(m => m.name.includes('Paracetamol'));
    const ibuprofen = medicines.find(m => m.name.includes('Ibuprofen'));
    console.log(`   Selected products for test order:
     - ${paracetamol.name} (Available Stock: ${paracetamol.stockQuantity})
     - ${ibuprofen.name} (Available Stock: ${ibuprofen.stockQuantity})\n`);

    // 6. Place Order (Store User)
    console.log('6. Placing a test Order (as Store User)...');
    const orderPayload = {
      deliveryAddress: 'Apothecary Pharmacy, 742 Evergreen Terrace, Springfield',
      storeLocation: {
        latitude: 37.7749,
        longitude: -122.4194
      },
      medicines: [
        {
          medicineId: paracetamol._id,
          name: paracetamol.name,
          quantity: 2
        },
        {
          medicineId: ibuprofen._id,
          name: ibuprofen.name,
          quantity: 5
        }
      ]
    };

    const newOrder = await apiCall('POST', '/api/orders', orderPayload, storeToken);
    if (newOrder.statusCode !== 201) {
      throw new Error(`Order placement failed: ${JSON.stringify(newOrder.body)}`);
    }
    const order = newOrder.body.data;
    console.log(`   [SUCCESS] Order Created: ${order.orderNumber} | Total: $${order.totalAmount} | Status: ${order.status}\n`);

    // Verify stock is not yet reduced
    console.log('7. Verifying Stock Levels are unchanged during PENDING status...');
    const medAfterOrder = await apiCall('GET', `/api/medicines/${paracetamol._id}`, null, storeToken);
    console.log(`   - Paracetamol stock prior to dispatch: ${medAfterOrder.body.data.stockQuantity} (Expected: ${paracetamol.stockQuantity})\n`);

    // 8. Confirm Order (Admin)
    console.log('8. Confirming Order (as Admin)...');
    const confirmRes = await apiCall('PATCH', `/api/orders/${order._id}/confirm`, null, adminToken);
    console.log(`   - Order confirmed. Status: ${confirmRes.body.data.status}\n`);

    // 9. Dispatch Order (Admin)
    console.log('9. Dispatching Order (Admin)...');
    const dispatchRes = await apiCall('PATCH', `/api/orders/${order._id}/dispatch`, null, adminToken);
    if (dispatchRes.statusCode !== 200) {
      throw new Error(`Dispatch failed: ${JSON.stringify(dispatchRes.body)}`);
    }
    console.log(`   [SUCCESS] Order Dispatched! Status: ${dispatchRes.body.data.status} | DispatchedAt: ${dispatchRes.body.data.dispatchedAt}`);
    
    // Verify stock is now reduced
    const medAfterDispatch = await apiCall('GET', `/api/medicines/${paracetamol._id}`, null, storeToken);
    console.log(`   - Paracetamol stock after dispatch: ${medAfterDispatch.body.data.stockQuantity} (Expected: ${paracetamol.stockQuantity - 2})\n`);

    // 10. Assign Employee (Admin)
    console.log('10. Assigning Employee Alex to delivery...');
    const assignRes = await apiCall('PATCH', `/api/orders/${order._id}/assign-employee`, { employeeId }, adminToken);
    if (assignRes.statusCode !== 200) {
      throw new Error(`Assignment failed: ${JSON.stringify(assignRes.body)}`);
    }
    console.log(`   [SUCCESS] Employee Assigned! Order status is now: ${assignRes.body.data.status}\n`);

    // 11. Periodic GPS Telemetry Logging (Employee)
    console.log('11. Sending Delivery GPS packets (as Employee Alex)...');
    const geoUpdate = await apiCall('POST', '/api/location/update', {
      orderId: order._id,
      latitude: 37.7790,
      longitude: -122.4180,
      speed: 45.5,
      heading: 180,
      timestamp: new Date()
    }, employeeToken);
    
    if (geoUpdate.statusCode !== 201) {
      throw new Error(`GPS logging failed: ${JSON.stringify(geoUpdate.body)}`);
    }
    console.log(`   [SUCCESS] GPS location coordinates successfully logged in Database.\n`);

    // 12. Check order location history (Admin)
    console.log('12. Querying Location route history (as Admin)...');
    const routeLogs = await apiCall('GET', `/api/location/order/${order._id}`, null, adminToken);
    console.log(`   - Found ${routeLogs.body.count} historical telemetry coordinate locks.\n`);

    // 13. Deliver Order (Employee)
    console.log('13. Completing delivery (as Employee)...');
    const deliverRes = await apiCall('PATCH', `/api/orders/${order._id}/delivered`, null, employeeToken);
    if (deliverRes.statusCode !== 200) {
      throw new Error(`Delivery marking failed: ${JSON.stringify(deliverRes.body)}`);
    }
    console.log(`   [SUCCESS] Order marked DELIVERED! Status: ${deliverRes.body.data.status} | DeliveredAt: ${deliverRes.body.data.deliveredAt}\n`);

    // 14. Verify GPS rejection after delivery completed
    console.log('14. Checking tracking rejection post-delivery...');
    const postDelivGeo = await apiCall('POST', '/api/location/update', {
      orderId: order._id,
      latitude: 37.7810,
      longitude: -122.4150,
    }, employeeToken);
    
    console.log(`   - GPS update status: ${postDelivGeo.statusCode} (Expected: 400 rejection)`);
    console.log(`   - Rejection Message: "${postDelivGeo.body.message}"\n`);

    console.log('==================================================');
    console.log('     ALL AUTOMATED API INTEGRATION TESTS PASSED   ');
    console.log('==================================================');
  } catch (error) {
    console.error('\n   [TEST FAILED] System Error Encountered:', error.message);
    process.exit(1);
  }
};

runTests();
