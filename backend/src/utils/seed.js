const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('../models/User');
const Medicine = require('../models/Medicine');
const Order = require('../models/Order');
const Location = require('../models/Location');
const StockTransaction = require('../models/StockTransaction');

dotenv.config();

const users = [
  {
    name: 'Admin Owner',
    email: 'admin@medtracker.com',
    phone: '+15550100',
    password: 'password123',
    role: 'ADMIN',
    address: 'HQ Warehouse A, Suite 101, Medical District',
    isActive: true,
  },
  {
    name: 'Delivery Agent Alex',
    email: 'alex@medtracker.com',
    phone: '+15550201',
    password: 'password123',
    role: 'EMPLOYEE',
    address: 'Driver Hub North, Dock 4',
    isActive: true,
  },
  {
    name: 'Delivery Agent Beatrice',
    email: 'beatrice@medtracker.com',
    phone: '+15550202',
    password: 'password123',
    role: 'EMPLOYEE',
    address: 'Driver Hub East, Dock 2',
    isActive: true,
  },
  {
    name: 'Delivery Agent Charlie',
    email: 'charlie@medtracker.com',
    phone: '+15550203',
    password: 'password123',
    role: 'EMPLOYEE',
    address: 'Driver Hub West, Dock 9',
    isActive: true,
  },
  {
    name: 'Apothecary Pharmacy Store',
    email: 'apothecary@medtracker.com',
    phone: '+15550301',
    password: 'password123',
    role: 'STORE',
    address: '742 Evergreen Terrace, Springfield',
    isActive: true,
  },
  {
    name: 'Wellness Pharma Care',
    email: 'wellness@medtracker.com',
    phone: '+15550302',
    password: 'password123',
    role: 'STORE',
    address: '100 Main Street, Metropolis',
    isActive: true,
  },
  {
    name: 'Corner Cure Drugstore',
    email: 'cornercure@medtracker.com',
    phone: '+15550303',
    password: 'password123',
    role: 'STORE',
    address: '321 Elm Street, Gotham City',
    isActive: true,
  },
];

const medicines = [
  {
    name: 'Amoxicillin 500mg',
    companyName: 'Sandoz Pharmaceuticals',
    category: 'Antibiotics',
    description: 'Broad-spectrum antibiotic used to treat bacterial infections.',
    batchNumber: 'AMX-202604-001',
    expiryDate: new Date('2028-04-30'),
    price: 12.50,
    stockQuantity: 150,
    unit: 'box',
  },
  {
    name: 'Paracetamol 650mg (Calpol)',
    companyName: 'GSK Consumer Healthcare',
    category: 'Pain Relievers',
    description: 'Effective analgesic and antipyretic drug for fever and pain management.',
    batchNumber: 'PCT-202605-092',
    expiryDate: new Date('2029-01-15'),
    price: 3.20,
    stockQuantity: 400,
    unit: 'strip',
  },
  {
    name: 'Ibuprofen 400mg',
    companyName: 'Pfizer Inc.',
    category: 'Pain Relievers',
    description: 'Non-steroidal anti-inflammatory drug (NSAID) used to relieve pain and reduce swelling.',
    batchNumber: 'IBU-202603-128',
    expiryDate: new Date('2028-10-31'),
    price: 5.75,
    stockQuantity: 300,
    unit: 'strip',
  },
  {
    name: 'Atorvastatin 20mg (Lipitor)',
    companyName: 'Viatris',
    category: 'Cardiology',
    description: 'Statin medication used to prevent cardiovascular disease and lower lipids.',
    batchNumber: 'ATV-202602-044',
    expiryDate: new Date('2027-12-31'),
    price: 45.00,
    stockQuantity: 80,
    unit: 'box',
  },
  {
    name: 'Metoprolol Succinate 50mg',
    companyName: 'AstraZeneca',
    category: 'Cardiology',
    description: 'Beta-blocker used to treat high blood pressure, chest pain, and heart failure.',
    batchNumber: 'MTP-202601-081',
    expiryDate: new Date('2027-09-30'),
    price: 24.50,
    stockQuantity: 120,
    unit: 'box',
  },
  {
    name: 'Albuterol Inhaler (Ventolin)',
    companyName: 'GlaxoSmithKline',
    category: 'Respiratory',
    description: 'Bronchodilator that relaxes muscles in the airways and increases airflow to the lungs.',
    batchNumber: 'ALB-202605-188',
    expiryDate: new Date('2028-06-30'),
    price: 18.00,
    stockQuantity: 65,
    unit: 'bottle',
  },
  {
    name: 'Montelukast 10mg (Singulair)',
    companyName: 'Merck & Co.',
    category: 'Respiratory',
    description: 'Leukotriene receptor antagonist used for the maintenance treatment of asthma.',
    batchNumber: 'MNK-202604-032',
    expiryDate: new Date('2028-03-20'),
    price: 28.90,
    stockQuantity: 110,
    unit: 'box',
  },
  {
    name: 'Vitamin D3 60000 IU',
    companyName: 'Cadila Pharmaceuticals',
    category: 'Vitamins',
    description: 'High-strength Vitamin D supplement for bone health and immune support.',
    batchNumber: 'VIT-202605-891',
    expiryDate: new Date('2029-05-15'),
    price: 8.40,
    stockQuantity: 250,
    unit: 'strip',
  },
  {
    name: 'Multivitamin Gold Capsules',
    companyName: 'Bayer Healthcare',
    category: 'Vitamins',
    description: 'Daily essential vitamin and mineral supplement for adults.',
    batchNumber: 'MVI-202602-501',
    expiryDate: new Date('2028-11-30'),
    price: 15.60,
    stockQuantity: 180,
    unit: 'tablet',
  },
  {
    name: 'Metformin HCl 1000mg',
    companyName: 'Teva Pharmaceuticals',
    category: 'Diabetology',
    description: 'First-line medication for the treatment of type 2 diabetes.',
    batchNumber: 'MTF-202603-010',
    expiryDate: new Date('2028-08-31'),
    price: 9.80,
    stockQuantity: 5, // Low Stock medicine for alerts!
    unit: 'box',
  },
];

const seedDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/medicine-tracker');
    console.log('Connected to MongoDB for Seeding...');

    // Clear existing collections
    await User.deleteMany({});
    await Medicine.deleteMany({});
    await Order.deleteMany({});
    await Location.deleteMany({});
    await StockTransaction.deleteMany({});
    console.log('Cleared existing database records.');

    // Seed Users (will trigger pre('save') hash)
    const seededUsers = [];
    for (const u of users) {
      const userInstance = new User(u);
      const savedUser = await userInstance.save();
      seededUsers.push(savedUser);
      console.log(`Seeded User: ${savedUser.name} [${savedUser.role}]`);
    }

    const adminUser = seededUsers.find(u => u.role === 'ADMIN');

    // Seed Medicines
    const seededMedicines = [];
    for (const m of medicines) {
      const medInstance = new Medicine(m);
      const savedMed = await medInstance.save();
      seededMedicines.push(savedMed);

      // Create Stock transaction
      await StockTransaction.create({
        medicineId: savedMed._id,
        type: 'IN',
        quantity: savedMed.stockQuantity,
        reason: 'STOCK_ADDED',
        createdBy: adminUser._id,
      });

      console.log(`Seeded Medicine: ${savedMed.name} (Stock: ${savedMed.stockQuantity})`);
    }

    console.log('Database Seeding Completed Successfully! Exiting.');
    process.exit(0);
  } catch (error) {
    console.error('Seeding Failed:', error.message);
    process.exit(1);
  }
};

seedDB();
