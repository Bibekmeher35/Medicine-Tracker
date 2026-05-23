# Medicine Tracker - E2E Wholesales Supply & Delivery Tracker

Medicine Tracker is an E2E wholesale supply chain, stock auditing, and real-time delivery telemetry system. It is designed for pharmaceutical wholesales and manufacturing companies to monitor medicine reserves, dispatch store procurement orders, and track delivery agents live on Mapbox.

---

## 🏗️ System Architecture

```mermaid
graph TD
  A[Apothecary / Store Client] -->|Places Orders / Locks GPS| B(Node.js Express Backend)
  C[Admin Web Console] -->|Audit Invoices / Assign Drivers| B
  D[Delivery Employee App] -->|Streams GPS Telemetry| B
  B -->|WebSocket broadcast| C
  B -->|WebSocket broadcast| A
  B -->|Audit Trails| E[(MongoDB Atlas Cloud)]
```

The stack is composed of three primary nodes:
1. **Express & Socket.IO Backend API**: A Node.js server connecting securely to your MongoDB Atlas cloud. Enforces custom role permissions (`ADMIN`, `EMPLOYEE`, `STORE`), implements atomic stock decrement controls during dispatch, rejects unauthorized GPS tracking, and serves the static Admin Web Portal on a customizable port.
2. **Admin Web Control Center**: A stunning, glassmorphic desktop console serving statically from `/admin`. Powered by modern CSS, Vanilla JavaScript, CDN Leaflet dark-style maps, and Socket.IO, it tracks stock levels, performs manual refills, dispatches cargo, and maps active driver paths.
3. **React Native (Expo) Mobile Client**: Structured specifically for **Store Customers** (to catalog drugs, manage shopping carts, secure storefront coordinate locks, and track incoming delivery vans) and **Delivery Agents** (to review assigned logs, open navigators, and stream GPS coordinate telemetry). Admins are safely redirected to the web portal.

---

## 💡 Quick Sandbox Test Credentials

The database has been fully seeded on your **MongoDB Atlas Cloud**. You can use these sandbox credentials for instant testing:

| User Profile / Role | Sandbox Email | Sandbox Password | Main Interface |
| :--- | :--- | :--- | :--- |
| **Admin Owner** | `admin@medtracker.com` | `password123` | Desktop Web Browser |
| **Store Customer** | `apothecary@medtracker.com` | `password123` | Mobile Phone Client |
| **Store Customer 2** | `wellness@medtracker.com` | `password123` | Mobile Phone Client |
| **Delivery Driver** | `alex@medtracker.com` | `password123` | Mobile Phone Client |
| **Delivery Driver 2** | `beatrice@medtracker.com` | `password123` | Mobile Phone Client |

---

## 🚀 Step-by-Step Execution Guide

### Prerequisite Setup
Ensure that you have [Node.js (v18+)](https://nodejs.org/) installed on your machine.

---

### Step 1: Boot and Verify the Backend Server

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```

2. All package dependencies are already installed. You can re-verify or refresh by running:
   ```bash
   npm install
   ```

3. **Database Seeding**: Your MongoDB Atlas database is already fully populated with 10+ medicines across multiple categories (Antibiotics, Pain Relievers, Cardiology, etc.). To clear and seed again at any time, run:
   ```bash
   npm run seed
   ```

4. **Start the API Server**: Launch the Express and Socket.IO servers:
   ```bash
   npm start
   ```
   *The console will print:*
   ```text
   Server running in development mode on port 5050
   MongoDB Connected: cluster70736.ya3tcqy.mongodb.net
   ```

5. **Execute Programmatic E2E Tests**: Open a new terminal window, navigate to `backend/`, and run:
   ```bash
   npm test
   ```
   This will execute 14 rigorous programmatic test validations (health checks, JWT logins, stock checks, order placements, dispatch stock adjustments, GPS telemetry streams, and complete delivery closures), confirming E2E correct operation.

---

### Step 2: Open the Admin Desktop Web Portal

Once the backend server is running, the Admin console is hosted natively:
1. Open your web browser (Chrome, Safari, Firefox).
2. Navigate to the URL:
   ```url
   http://localhost:5050/admin
   ```
3. Authenticate using the Admin credentials:
   - **Email:** `admin@medtracker.com`
   - **Password:** `password123`
4. Inspect the **Dashboard Analytics**, add medicines in **Inventory**, review procurement invoices in **Orders**, or trace active trucks in the **Live Telemetry Radar Map**.

---

### Step 3: Run the React Native Mobile Client

1. Open a new terminal window and navigate to the mobile directory:
   ```bash
   cd mobile
   ```

2. Install Expo and React Native dependencies:
   ```bash
   npm install
   ```

3. **Configure Environment Connection**:
   The `mobile/.env` file is already pre-configured to point to your backend port:
   ```env
   API_URL=http://localhost:5050
   MAPBOX_ACCESS_TOKEN=pk.eyJ1IjoibWVkdHJhY2tlciIsImEiOiJjbHkxMngxOHUwMDB0MndzY2d5OXpweXZ2In0.mocktoken12345
   ```

4. Launch the Expo Developer tools:
   ```bash
   npm start
   ```
5. Scan the QR code using your iOS/Android camera, or press `a` for Android Emulator / `i` for iOS Simulator. 
6. Login as **`apothecary@medtracker.com`** (Store User) to shop and place orders, or **`alex@medtracker.com`** (Delivery Agent) to capture GPS coordinates and complete deliveries. Admins logging in will be routed to a helpful redirection page detailing the desktop URL.

---

## 🛡️ E2E Logistics Workflow & Business Rules

1. **Place Order**: Store user creates a PENDING purchase order. Backend validates stock levels prior to locking the order. Physical stock remains unaffected during PENDING states.
2. **Dispatch Order**: Admin audits and dispatches the order on the Web Portal. Backend checks stock levels again and atomically subtracts quantities, creating a `StockTransaction` audit log.
3. **Assign Delivery**: Admin selects a driver from the dropdown. Status updates to `OUT_FOR_DELIVERY` and is visible on the employee's phone screen.
4. **Stream Telemetry**: Employee taps **Start Transit**. The mobile app locks GPS coordinates and broadcasts periodic updates over Socket.IO (`employeeLocationUpdate`) and HTTP every 8 seconds, plotting live markers on the Admin Web Portal.
5. **Mark Delivered**: Employee taps **Arrived**. Location tracking is terminated, the tracking loops are closed, and the final delivery timestamp is saved in the database.
