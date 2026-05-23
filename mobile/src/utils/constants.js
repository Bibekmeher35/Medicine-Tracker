export const COLORS = {
  // Sleek Dark Theme Colors
  background: '#0B0F19',
  surface: '#151D30',
  surfaceCard: 'rgba(21, 29, 48, 0.7)',
  glass: 'rgba(255, 255, 255, 0.06)',
  glassBorder: 'rgba(255, 255, 255, 0.1)',
  
  // Brand Gradients & Accents
  primary: '#6366F1', // Deep Indigo
  primaryLight: '#818CF8',
  secondary: '#06B6D4', // Electric Cyan
  accent: '#F43F5E', // Rose Pink
  
  // Status Indicator Colors
  pending: '#EAB308', // Amber Warning
  confirmed: '#3B82F6', // Blue Info
  dispatched: '#8B5CF6', // Purple Transition
  delivering: '#06B6D4', // Cyan Active
  success: '#10B981', // Emerald Completed
  danger: '#EF4444', // Red Cancelled
  
  // Typography
  textPrimary: '#F8FAFC', // Slate 50
  textSecondary: '#94A3B8', // Slate 400
  textMuted: '#64748B', // Slate 500
  border: '#1E293B', // Slate 800
};

export const API_ROUTES = {
  AUTH: {
    REGISTER: '/api/auth/register',
    LOGIN: '/api/auth/login',
    PROFILE: '/api/auth/profile',
  },
  MEDICINES: {
    BASE: '/api/medicines',
    STOCK: (id) => `/api/medicines/${id}/stock`,
    DETAIL: (id) => `/api/medicines/${id}`,
  },
  ORDERS: {
    BASE: '/api/orders',
    CONFIRM: (id) => `/api/orders/${id}/confirm`,
    DISPATCH: (id) => `/api/orders/${id}/dispatch`,
    ASSIGN: (id) => `/api/orders/${id}/assign-employee`,
    DELIVERED: (id) => `/api/orders/${id}/delivered`,
    CANCEL: (id) => `/api/orders/${id}/cancel`,
    DETAIL: (id) => `/api/orders/${id}`,
  },
  EMPLOYEES: {
    BASE: '/api/employees',
    ORDERS: (id) => `/api/employees/${id}/orders`,
    LOCATION: (id) => `/api/employees/${id}/location`,
    HISTORY: (id) => `/api/employees/${id}/location-history`,
  },
  LOCATION: {
    UPDATE: '/api/location/update',
    LIVE: (id) => `/api/location/live/${id}`,
    ORDER_HISTORY: (id) => `/api/location/order/${id}`,
  },
};

export const MEDICINE_CATEGORIES = [
  'Antibiotics',
  'Pain Relievers',
  'Cardiology',
  'Respiratory',
  'Vitamins',
  'Diabetology',
  'Gastroenterology',
];

export const MEDICINE_UNITS = [
  { label: 'Strip (Tablets/Capsules)', value: 'strip' },
  { label: 'Bottle (Liquid/Suspension)', value: 'bottle' },
  { label: 'Box (Vials/Ampoules)', value: 'box' },
  { label: 'Tablet (Single Dose)', value: 'tablet' },
];
