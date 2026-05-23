// ==========================================================================
// CORE APP CONFIGURATION & STATES
// ==========================================================================
const BASE_URL = 'http://localhost:5050';
let token = localStorage.getItem('admin_token') || null;
let activeTab = 'dashboard-tab';
let socket = null;

// Leaflet Map States
let leafletMap = null;
const driverMarkers = {}; // orderId -> L.marker
const destinationMarkers = {}; // orderId -> L.marker
const routeLines = {}; // orderId -> L.polyline
let selectedTrackingOrderId = null;

// Lists Cache
let medicinesList = [];
let ordersList = [];
let employeesList = [];

// ==========================================================================
// APPS INITIALIZATION & AUTH CHECKS
// ==========================================================================
document.addEventListener('DOMContentLoaded', () => {
  initApp();
});

function initApp() {
  bindAuthEvents();
  
  if (token) {
    verifyAdminToken();
  } else {
    showLoginOverlay();
  }
}

function showLoginOverlay() {
  document.getElementById('login-overlay').classList.remove('hide');
  document.getElementById('app-container').classList.add('hide');
}

function hideLoginOverlay() {
  document.getElementById('login-overlay').classList.add('hide');
  document.getElementById('app-container').classList.remove('hide');
}

function bindAuthEvents() {
  document.getElementById('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;
    const errorBox = document.getElementById('login-error');
    
    errorBox.classList.add('hide');
    
    try {
      const res = await fetch(`${BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      
      const data = await res.json();
      
      if (data.success) {
        if (data.data.role !== 'ADMIN') {
          throw new Error('Access Forbidden: Only Administrators can log in here.');
        }
        
        token = data.data.token;
        localStorage.setItem('admin_token', token);
        document.getElementById('admin-name').innerText = data.data.name;
        
        hideLoginOverlay();
        bootConsole();
      } else {
        throw new Error(data.message || 'Login failed');
      }
    } catch (err) {
      errorBox.innerText = `⚠️ ${err.message}`;
      errorBox.classList.remove('hide');
    }
  });

  document.getElementById('logout-btn').addEventListener('click', () => {
    localStorage.removeItem('admin_token');
    token = null;
    if (socket) {
      socket.disconnect();
    }
    showLoginOverlay();
  });
}

async function verifyAdminToken() {
  try {
    const res = await fetch(`${BASE_URL}/api/auth/profile`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    
    const data = await res.json();
    
    if (data.success && data.data.role === 'ADMIN') {
      document.getElementById('admin-name').innerText = data.data.name;
      hideLoginOverlay();
      bootConsole();
    } else {
      localStorage.removeItem('admin_token');
      token = null;
      showLoginOverlay();
    }
  } catch (err) {
    console.error('Session verify failed:', err);
    showLoginOverlay();
  }
}

// ==========================================================================
// CONSOLE RUNNING MODE & WS CONNECTION
// ==========================================================================
function bootConsole() {
  // 1. Establish Sockets Connection
  connectWebSockets();
  
  // 2. Bind navigation tab switching
  bindTabEvents();
  
  // 3. Load core catalogs
  loadAllData();
  
  // 4. Initialize Modals Forms Actions
  bindModalsActions();
}

function connectWebSockets() {
  socket = io(BASE_URL, {
    auth: { token },
    transports: ['websocket']
  });

  socket.on('connect', () => {
    console.log('[WS Connected] Session bound to Server:', socket.id);
  });

  // Listen Event 3: liveLocationUpdated
  socket.on('liveLocationUpdated', (telemetry) => {
    handleDriverLiveCoordinate(telemetry);
  });

  // Listen Event 4: orderStatusUpdated
  socket.on('orderStatusUpdated', (payload) => {
    console.log('[Order Status Broadcast received]:', payload);
    loadAllData(); // Reload stats and lists
  });

  socket.on('disconnect', () => {
    console.log('[WS Offline]');
  });
}

function bindTabEvents() {
  const tabs = document.querySelectorAll('.nav-item');
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      
      const targetPanel = tab.getAttribute('data-tab');
      document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
      document.getElementById(targetPanel).classList.add('active');
      
      activeTab = targetPanel;
      
      // Lazy Map Loader
      if (activeTab === 'map-tab') {
        setTimeout(initLeafletMap, 100);
      }
    });
  });
}

// ==========================================================================
// API REST READ LAYERS (DATA RETRIEVALS)
// ==========================================================================
async function loadAllData() {
  try {
    await Promise.all([
      fetchDashboardStats(),
      fetchMedicines(),
      fetchOrders(),
      fetchEmployees()
    ]);
  } catch (e) {
    console.error('[API Fetch Error]:', e);
  }
}

async function fetchDashboardStats() {
  try {
    const [medsRes, ordersRes] = await Promise.all([
      fetch(`${BASE_URL}/api/medicines`, { headers: { 'Authorization': `Bearer ${token}` } }),
      fetch(`${BASE_URL}/api/orders`, { headers: { 'Authorization': `Bearer ${token}` } })
    ]);

    const medsData = await medsRes.json();
    const ordersData = await ordersRes.json();

    const medicines = medsData.data || [];
    const orders = ordersData.data || [];

    const pending = orders.filter(o => o.status === 'PENDING' || o.status === 'CONFIRMED');
    const transit = orders.filter(o => o.status === 'DISPATCHED' || o.status === 'OUT_FOR_DELIVERY');
    const delivered = orders.filter(o => o.status === 'DELIVERED');
    const lowStock = medicines.filter(m => m.stockQuantity < 10);

    // Bind UI Metrics Counters
    document.getElementById('med-total-count').innerText = medicines.length;
    document.getElementById('order-total-count').innerText = orders.length;
    document.getElementById('order-pending-count').innerText = pending.length;
    document.getElementById('order-transit-count').innerText = transit.length;
    document.getElementById('order-delivered-count').innerText = delivered.length;
    document.getElementById('med-lowstock-count').innerText = lowStock.length;

    // Load warnings list
    const tbody = document.getElementById('low-stock-tbody');
    tbody.innerHTML = '';
    
    if (lowStock.length === 0) {
      tbody.innerHTML = `<tr><td colspan="5" style="text-align: center; color: var(--text-secondary);">No low stock items. All inventory safe!</td></tr>`;
    } else {
      lowStock.forEach(item => {
        tbody.innerHTML += `
          <tr>
            <td class="cell-bold">${item.name}</td>
            <td><code>${item.batchNumber}</code></td>
            <td class="stock-depleted">${item.stockQuantity} ${item.unit}s</td>
            <td>${item.unit}</td>
            <td><button class="btn-sm stock" onclick="showStockModal('${item._id}', '${item.name}')">⚡ Refill</button></td>
          </tr>
        `;
      });
    }

  } catch (err) {
    console.error('Stats loading failed:', err.message);
  }
}

async function fetchMedicines() {
  try {
    const searchVal = document.getElementById('med-search-input').value;
    const catVal = document.getElementById('med-category-select').value;
    const lowStockCheckbox = document.getElementById('med-lowstock-checkbox').checked;

    const query = new URLSearchParams();
    if (searchVal) query.append('search', searchVal);
    if (catVal) query.append('category', catVal);
    if (lowStockCheckbox) query.append('lowStock', 'true');

    const res = await fetch(`${BASE_URL}/api/medicines?${query.toString()}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await res.json();
    medicinesList = data.data || [];

    const tbody = document.getElementById('medicines-tbody');
    tbody.innerHTML = '';

    if (medicinesList.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align: center; color: var(--text-secondary);">No medicines found matching filters.</td></tr>`;
      return;
    }

    medicinesList.forEach(med => {
      const isOutOfStock = med.stockQuantity <= 0;
      const isLowStock = med.stockQuantity > 0 && med.stockQuantity < 10;
      let stockClass = '';
      if (isOutOfStock) stockClass = 'stock-depleted';
      else if (isLowStock) stockClass = 'stock-warning';

      tbody.innerHTML += `
        <tr>
          <td>
            <div class="cell-bold">${med.name}</div>
            <div class="cell-sub">${med.companyName}</div>
          </td>
          <td><span class="status-badge" style="background: rgba(99, 102, 241, 0.1); color: var(--primary-color); border: none;">${med.category}</span></td>
          <td>
            <div><code>${med.batchNumber}</code></div>
            <div class="cell-sub">Exp: ${new Date(med.expiryDate).toLocaleDateString()}</div>
          </td>
          <td class="cell-bold">$${med.price.toFixed(2)}</td>
          <td class="${stockClass}">${med.stockQuantity} ${med.unit}s</td>
          <td>
            <span class="status-badge ${med.isAvailable ? 'delivered' : 'cancelled'}">
              ${med.isAvailable ? 'AVAILABLE' : 'DEPLETED'}
            </span>
          </td>
          <td>
            <div class="row-actions">
              <button class="btn-sm edit" onclick="showEditMedModal('${med._id}')">✏️ Details</button>
              <button class="btn-sm stock" onclick="showStockModal('${med._id}', '${med.name}')">⚖️ Adjust</button>
              <button class="btn-sm delete" onclick="deleteMedicine('${med._id}')">🗑️ Delete</button>
            </div>
          </td>
        </tr>
      `;
    });
  } catch (err) {
    console.error('Failed to load medicines:', err);
  }
}

async function fetchOrders() {
  try {
    const statusVal = document.getElementById('order-status-select').value;
    const query = statusVal ? `?status=${statusVal}` : '';

    const res = await fetch(`${BASE_URL}/api/orders${query}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await res.json();
    ordersList = data.data || [];

    const tbody = document.getElementById('orders-tbody');
    tbody.innerHTML = '';

    if (ordersList.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align: center; color: var(--text-secondary);">No orders placed yet.</td></tr>`;
      return;
    }

    ordersList.forEach(o => {
      const itemsCount = o.medicines.reduce((acc, m) => acc + m.quantity, 0);
      const employeeName = o.assignedEmployeeId ? o.assignedEmployeeId.name : '<span style="color: var(--text-muted);">None</span>';
      
      tbody.innerHTML += `
        <tr>
          <td class="cell-bold">${o.orderNumber || 'MED-NEW'}</td>
          <td>
            <div class="cell-bold">${o.storeUserId?.name || 'Store'}</div>
            <div class="cell-sub">Address: ${o.deliveryAddress.substring(0, 20)}...</div>
          </td>
          <td>${new Date(o.createdAt).toLocaleDateString()}</td>
          <td class="cell-bold">$${o.totalAmount.toFixed(2)}</td>
          <td>
            <span class="status-badge ${o.status.toLowerCase()}">
              ${o.status.replace(/_/g, ' ')}
            </span>
          </td>
          <td>${employeeName}</td>
          <td>
            <button class="btn-sm details" onclick="showOrderInvoice('${o._id}')">📋 Audit Fulfillment</button>
          </td>
        </tr>
      `;
    });
  } catch (err) {
    console.error('Orders loading failed:', err);
  }
}

async function fetchEmployees() {
  try {
    const res = await fetch(`${BASE_URL}/api/employees`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await res.json();
    employeesList = data.data || [];
  } catch (e) {
    console.warn('Failed to load employees:', e);
  }
}

// Bind live search key events
document.getElementById('med-search-input').addEventListener('input', fetchMedicines);
document.getElementById('med-category-select').addEventListener('change', fetchMedicines);
document.getElementById('med-lowstock-checkbox').addEventListener('change', fetchMedicines);
document.getElementById('order-status-select').addEventListener('change', fetchOrders);

// ==========================================================================
// MEDICINE CRUD FORM ACTIONS
// ==========================================================================
function bindModalsActions() {
  // Bind Add Medicine button click
  document.getElementById('add-medicine-btn').addEventListener('click', () => {
    document.getElementById('med-form').reset();
    document.getElementById('med-id').value = '';
    document.getElementById('modal-title').innerText = 'Register Medicine';
    document.getElementById('initial-stock-group').classList.remove('hide');
    document.getElementById('med-batch').readOnly = false;
    document.getElementById('med-modal').classList.remove('hide');
  });

  // Bind Submit event for Add/Edit Medicine form
  document.getElementById('med-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('med-id').value;
    const isEdit = !!id;

    const payload = {
      name: document.getElementById('med-name').value,
      companyName: document.getElementById('med-company').value,
      category: document.getElementById('med-category').value,
      unit: document.getElementById('med-unit').value,
      batchNumber: document.getElementById('med-batch').value,
      expiryDate: new Date(document.getElementById('med-expiry').value),
      price: Number(document.getElementById('med-price').value),
      description: document.getElementById('med-description').value,
    };

    if (!isEdit) {
      payload.stockQuantity = Number(document.getElementById('med-stock').value);
    }

    try {
      const url = isEdit ? `${BASE_URL}/api/medicines/${id}` : `${BASE_URL}/api/medicines`;
      const method = isEdit ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (data.success) {
        alert(isEdit ? 'Medicine details modified!' : 'New medicine cataloged!');
        hideMedModal();
        loadAllData();
      } else {
        throw new Error(data.message);
      }
    } catch (err) {
      alert(`Save Failed: ${err.message}`);
    }
  });

  // Bind Manual Stock Adjustments submission
  document.getElementById('stock-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('stock-med-id').value;
    const qty = Number(document.getElementById('stock-qty').value);
    const type = document.querySelector('input[name="stock-type"]:checked').value;
    const reason = document.getElementById('stock-reason').value;

    try {
      const res = await fetch(`${BASE_URL}/api/medicines/${id}/stock`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ quantity: qty, type, reason })
      });

      const data = await res.json();
      if (data.success) {
        alert(`Stock successfully adjusted! New level: ${data.data.stockQuantity} units.`);
        hideStockModal();
        loadAllData();
      } else {
        throw new Error(data.message);
      }
    } catch (err) {
      alert(`Adjustment Failed: ${err.message}`);
    }
  });
}

window.showEditMedModal = function(id) {
  const med = medicinesList.find(m => m._id === id);
  if (!med) return;

  document.getElementById('med-id').value = med._id;
  document.getElementById('med-name').value = med.name;
  document.getElementById('med-company').value = med.companyName;
  document.getElementById('med-category').value = med.category;
  document.getElementById('med-unit').value = med.unit;
  document.getElementById('med-batch').value = med.batchNumber;
  document.getElementById('med-batch').readOnly = true;
  
  // Format Date format YYYY-MM-DD
  const dateStr = new Date(med.expiryDate).toISOString().split('T')[0];
  document.getElementById('med-expiry').value = dateStr;
  
  document.getElementById('med-price').value = med.price;
  document.getElementById('med-description').value = med.description || '';

  document.getElementById('modal-title').innerText = 'Modify Medicine';
  document.getElementById('initial-stock-group').classList.add('hide'); // stock updated via adjustment modal
  
  document.getElementById('med-modal').classList.remove('hide');
};

window.hideMedModal = function() {
  document.getElementById('med-modal').classList.add('hide');
};

window.showStockModal = function(id, name) {
  document.getElementById('stock-med-id').value = id;
  document.getElementById('stock-med-name').innerText = `Adjusting stock for: ${name}`;
  document.getElementById('stock-qty').value = '';
  document.getElementById('stock-modal').classList.remove('hide');
};

window.hideStockModal = function() {
  document.getElementById('stock-modal').classList.add('hide');
};

window.deleteMedicine = async function(id) {
  if (!confirm('Are you absolutely sure you want to delete this medicine? This will delete its record.')) return;
  
  try {
    const res = await fetch(`${BASE_URL}/api/medicines/${id}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await res.json();
    if (data.success) {
      alert('Product successfully removed from catalog.');
      loadAllData();
    } else {
      throw new Error(data.message);
    }
  } catch (err) {
    alert(err.message);
  }
};

// ==========================================================================
// ORDERS INVOICES FULFILLMENT HANDLERS
// ==========================================================================
window.showOrderInvoice = async function(id) {
  try {
    const res = await fetch(`${BASE_URL}/api/orders/${id}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await res.json();
    const o = data.data;

    const modalBody = document.getElementById('order-modal-details');
    modalBody.innerHTML = '';

    // Render detailed invoices inside modal
    let medicinesRows = '';
    o.medicines.forEach(item => {
      medicinesRows += `
        <div class="invoice-item-row">
          <span><span class="qty">${item.quantity}x</span> ${item.name}</span>
          <span class="price">$${item.totalPrice.toFixed(2)}</span>
        </div>
      `;
    });

    const isDispatched = ['DISPATCHED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED'].includes(o.status);
    const canConfirm = o.status === 'PENDING';
    const canDispatch = o.status === 'CONFIRMED' || o.status === 'PENDING';
    const canAssign = o.status === 'DISPATCHED';

    let controlsHTML = '<div class="invoice-actions">';

    if (canConfirm) {
      controlsHTML += `<button class="btn-confirm" onclick="confirmOrder('${o._id}')">✅ Confirm Order</button>`;
    }
    
    if (canDispatch) {
      controlsHTML += `<button class="btn-dispatch" onclick="dispatchOrder('${o._id}')">📦 Dispatch Order (Reduces Stock)</button>`;
    }

    if (canAssign) {
      let driverOptions = '';
      employeesList.forEach(e => {
        driverOptions += `<option value="${e._id}">${e.name} (${e.phone})</option>`;
      });

      controlsHTML += `
        <div class="driver-assign-selector">
          <select id="assign-driver-select">
            ${driverOptions || '<option value="">No Active Drivers</option>'}
          </select>
          <button onclick="assignDriverToOrder('${o._id}')">Assign</button>
        </div>
      `;
    }

    if (o.status !== 'DELIVERED' && o.status !== 'CANCELLED') {
      controlsHTML += `<button class="btn-cancel" onclick="cancelOrder('${o._id}', ${isDispatched})">⚠️ Cancel Order</button>`;
    }

    controlsHTML += '</div>';

    modalBody.innerHTML = `
      <div class="invoice-grid">
        <div class="invoice-panel">
          <h4>Order Tracking Details</h4>
          <p><strong>Order ID:</strong> ${o.orderNumber || 'MED-NEW'}</p>
          <p><strong>Timeline:</strong> Placed on ${new Date(o.createdAt).toLocaleString()}</p>
          <p><strong>Status:</strong> <span class="status-badge ${o.status.toLowerCase()}">${o.status}</span></p>
          ${o.assignedEmployeeId ? `<p><strong>Delivery Partner:</strong> ${o.assignedEmployeeId.name} (${o.assignedEmployeeId.phone})</p>` : ''}
        </div>
        
        <div class="invoice-panel">
          <h4>Store / Customer Pharmacy</h4>
          <p><strong>Pharmacy Name:</strong> ${o.storeUserId?.name || 'Apothecary'}</p>
          <p><strong>Address:</strong> ${o.deliveryAddress}</p>
          <p><strong>Store Contacts:</strong> 📞 ${o.storeUserId?.phone || 'N/A'}</p>
        </div>
      </div>

      <div class="invoice-items">
        <h4>Ordered Medicine Checklist</h4>
        ${medicinesRows}
        
        <div class="invoice-total-row">
          <h3>Total Invoice Amount</h3>
          <span class="amount">$${o.totalAmount.toFixed(2)}</span>
        </div>
      </div>

      ${controlsHTML}
    `;

    document.getElementById('order-modal').classList.remove('hide');
  } catch (err) {
    alert(`Audit Failed: ${err.message}`);
  }
};

window.hideOrderModal = function() {
  document.getElementById('order-modal').classList.add('hide');
};

window.confirmOrder = async function(id) {
  try {
    const res = await fetch(`${BASE_URL}/api/orders/${id}/confirm`, {
      method: 'PATCH',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await res.json();
    if (data.success) {
      alert('Order status confirmed successfully!');
      hideOrderModal();
      loadAllData();
    } else {
      throw new Error(data.message);
    }
  } catch (err) {
    alert(err.message);
  }
};

window.dispatchOrder = async function(id) {
  try {
    const res = await fetch(`${BASE_URL}/api/orders/${id}/dispatch`, {
      method: 'PATCH',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await res.json();
    if (data.success) {
      alert('Order dispatched successfully! Medicine stock has been decreased atomically.');
      hideOrderModal();
      loadAllData();
    } else {
      throw new Error(data.message);
    }
  } catch (err) {
    alert(err.message);
  }
};

window.assignDriverToOrder = async function(id) {
  const driverId = document.getElementById('assign-driver-select').value;
  if (!driverId) {
    alert('Please select an active driver agent.');
    return;
  }

  try {
    const res = await fetch(`${BASE_URL}/api/orders/${id}/assign-employee`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ employeeId: driverId })
    });
    const data = await res.json();
    if (data.success) {
      alert('Delivery agent assigned! Order status updated to OUT FOR DELIVERY.');
      hideOrderModal();
      loadAllData();
      
      // Auto open Map screen
      document.querySelector('[data-tab="map-tab"]').click();
      setTimeout(() => {
        selectTrackingOrder(id);
      }, 500);
    } else {
      throw new Error(data.message);
    }
  } catch (err) {
    alert(err.message);
  }
};

window.cancelOrder = async function(id, isDispatched) {
  let msg = 'Are you sure you want to cancel this order?';
  if (isDispatched) {
    msg += ' It has already been dispatched. Click OK to cancel order and restore stock quantities.';
  }

  if (!confirm(msg)) return;

  try {
    const res = await fetch(`${BASE_URL}/api/orders/${id}/cancel`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ restoreStock: isDispatched })
    });
    const data = await res.json();
    if (data.success) {
      alert(data.message);
      hideOrderModal();
      loadAllData();
    } else {
      throw new Error(data.message);
    }
  } catch (err) {
    alert(err.message);
  }
};

// ==========================================================================
// RADAR FLEET LIVE TRACKING MAP (LEAFLET ENGINE)
// ==========================================================================
function initLeafletMap() {
  if (leafletMap) return; // Map already loaded

  console.log('[Leaflet] Booting radar map canvas...');
  
  // Center centered on Springfield (or generic middle coordinates)
  leafletMap = L.map('live-leaflet-map').setView([37.7749, -122.4194], 13);
  
  // Apply premium CartoDB Dark Matter tile layer to match dark glassmorphic layout
  L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
    attribution: '&copy; <a href="https://carto.com/">CARTO</a> &copy; OpenStreetMap contributors',
    maxZoom: 20
  }).addTo(leafletMap);

  renderActiveTrackingSidebar();
}

function renderActiveTrackingSidebar() {
  const container = document.getElementById('active-tracking-list');
  container.innerHTML = '';

  // Filter orders that are active in transit (OUT_FOR_DELIVERY)
  const activeOrders = ordersList.filter(o => o.status === 'OUT_FOR_DELIVERY');

  if (activeOrders.length === 0) {
    container.innerHTML = `<p style="color: var(--text-muted); font-size: 13px; text-align: center; margin-top: 20px;">No shipments out for delivery currently.</p>`;
    // Clear all mapping markers if no deliveries are active
    clearAllMappingTraces();
    return;
  }

  activeOrders.forEach(o => {
    const isSelected = selectedTrackingOrderId === o._id;
    
    // Add custom storefront marker onto map immediately
    plotDestinationMarker(o);

    container.innerHTML += `
      <div class="tracking-driver-card ${isSelected ? 'selected' : ''}" onclick="selectTrackingOrder('${o._id}')">
        <h4>📦 Order: ${o.orderNumber || 'MED-NEW'}</h4>
        <p><strong>Agent:</strong> ${o.assignedEmployeeId?.name || 'Driver'}</p>
        <p><strong>Destination:</strong> ${o.storeUserId?.name || 'Pharmacy'}</p>
        <p><strong>Address:</strong> ${o.deliveryAddress.substring(0, 30)}...</p>
      </div>
    `;
  });
}

function clearAllMappingTraces() {
  Object.keys(driverMarkers).forEach(id => {
    leafletMap.removeLayer(driverMarkers[id]);
    delete driverMarkers[id];
  });
  Object.keys(destinationMarkers).forEach(id => {
    leafletMap.removeLayer(destinationMarkers[id]);
    delete destinationMarkers[id];
  });
  Object.keys(routeLines).forEach(id => {
    leafletMap.removeLayer(routeLines[id]);
    delete routeLines[id];
  });
}

window.selectTrackingOrder = function(orderId) {
  selectedTrackingOrderId = orderId;
  renderActiveTrackingSidebar();
  
  // Join the socket room for live updates on this order specifically
  if (socket) {
    socket.emit('adminTrackOrder', { orderId });
  }

  const driverMarker = driverMarkers[orderId];
  if (driverMarker) {
    // Center map and focus on the driver coordinate
    leafletMap.setView(driverMarker.getLatLng(), 15);
    driverMarker.openPopup();
  } else {
    // Focus on the destination storefront if driver is not online yet
    const storeMarker = destinationMarkers[orderId];
    if (storeMarker) {
      leafletMap.setView(storeMarker.getLatLng(), 14);
      storeMarker.openPopup();
    }
  }
};

function plotDestinationMarker(order) {
  if (!leafletMap || !order.storeLocation) return;
  const orderId = order._id;

  if (destinationMarkers[orderId]) return; // Marker already plotted

  const { latitude, longitude } = order.storeLocation;
  
  // Custom glassmorphic icon for storefront
  const storeIcon = L.divIcon({
    className: 'custom-leaflet-marker',
    html: '🏥',
    iconSize: [28, 28],
    iconAnchor: [14, 14]
  });

  const marker = L.marker([latitude, longitude], { icon: storeIcon })
    .addTo(leafletMap)
    .bindPopup(`<b>🏪 Storefront: ${order.storeUserId?.name || 'Pharmacy'}</b><br>Address: ${order.deliveryAddress}`);

  destinationMarkers[orderId] = marker;
}

// ==========================================================================
// RADAR WEBSOCKET COORDINATES STREAM RECEIVER
// ==========================================================================
function handleDriverLiveCoordinate(telemetry) {
  if (!leafletMap) return;
  
  const { employeeId, orderId, latitude, longitude, speed, heading } = telemetry;
  
  // Check if order exists in current list
  const activeOrder = ordersList.find(o => o._id === orderId);
  if (!activeOrder) return;

  const latlng = [Number(latitude), Number(longitude)];

  // Plot custom van/delivery marker
  const vanIcon = L.divIcon({
    className: 'custom-leaflet-marker',
    html: '🚚',
    iconSize: [30, 30],
    iconAnchor: [15, 15]
  });

  // If driver marker already exists, slide it. Otherwise, initialize it.
  if (driverMarkers[orderId]) {
    driverMarkers[orderId].setLatLng(latlng);
  } else {
    const marker = L.marker(latlng, { icon: vanIcon })
      .addTo(leafletMap)
      .bindPopup(`<b>🚚 Driver: ${activeOrder.assignedEmployeeId?.name || 'Driver'}</b><br>Speed: ${Math.round(speed * 3.6)} km/h`);
    
    driverMarkers[orderId] = marker;
  }

  // Draw dynamic routing lines between the driver and the store
  if (activeOrder.storeLocation) {
    const storeLatLng = [activeOrder.storeLocation.latitude, activeOrder.storeLocation.longitude];
    
    if (routeLines[orderId]) {
      routeLines[orderId].setLatLngs([latlng, storeLatLng]);
    } else {
      const line = L.polyline([latlng, storeLatLng], {
        color: '#06B6D4',
        weight: 3.5,
        opacity: 0.8,
        dashArray: '5, 8'
      }).addTo(leafletMap);
      
      routeLines[orderId] = line;
    }
  }

  // Auto center focus if this order is selected
  if (selectedTrackingOrderId === orderId) {
    leafletMap.setView(latlng, leafletMap.getZoom());
  }
}
