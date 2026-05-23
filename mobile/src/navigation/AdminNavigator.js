import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { View, Text } from 'react-native';

import AdminDashboardScreen from '../screens/admin/AdminDashboardScreen';
import MedicineListScreen from '../screens/admin/MedicineListScreen';
import AddEditMedicineScreen from '../screens/admin/AddEditMedicineScreen';
import OrdersScreen from '../screens/admin/OrdersScreen';
import OrderDetailsScreen from '../screens/admin/OrderDetailsScreen';
import LiveTrackingScreen from '../screens/admin/LiveTrackingScreen';
import { COLORS } from '../utils/constants';

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

// Stacks for individual tabs to allow deeper drill-downs
const MedicineStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="MedicineList" component={MedicineListScreen} />
    <Stack.Screen name="AddEditMedicine" component={AddEditMedicineScreen} />
  </Stack.Navigator>
);

const OrdersStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="OrdersList" component={OrdersScreen} />
    <Stack.Screen name="OrderDetails" component={OrderDetailsScreen} />
    <Stack.Screen name="LiveTracking" component={LiveTrackingScreen} />
  </Stack.Navigator>
);

// Tab Bar Icon Component Helper (simulates custom icons cleanly in vectorless setups)
const TabIconPlaceholder = ({ label, focused }) => (
  <View style={{ alignItems: 'center', justifyContent: 'center' }}>
    <Text
      style={{
        color: focused ? COLORS.primaryLight : COLORS.textSecondary,
        fontSize: 10,
        fontWeight: focused ? 'bold' : 'normal',
        marginTop: 4,
      }}
    >
      {label}
    </Text>
  </View>
);

const AdminNavigator = () => {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: COLORS.surface,
          borderTopColor: COLORS.border,
          borderTopWidth: 1.5,
          paddingBottom: 8,
          paddingTop: 8,
          height: 60,
        },
        tabBarActiveTintColor: COLORS.primaryLight,
        tabBarInactiveTintColor: COLORS.textSecondary,
      }}
    >
      <Tab.Screen
        name="Dashboard"
        component={AdminDashboardScreen}
        options={{
          tabBarLabel: 'Dashboard',
          tabBarIcon: ({ focused }) => <TabIconPlaceholder label="📊" focused={focused} />,
        }}
      />
      <Tab.Screen
        name="MedicinesTab"
        component={MedicineStack}
        options={{
          tabBarLabel: 'Inventory',
          tabBarIcon: ({ focused }) => <TabIconPlaceholder label="💊" focused={focused} />,
        }}
      />
      <Tab.Screen
        name="OrdersTab"
        component={OrdersStack}
        options={{
          tabBarLabel: 'Orders',
          tabBarIcon: ({ focused }) => <TabIconPlaceholder label="📦" focused={focused} />,
        }}
      />
    </Tab.Navigator>
  );
};

export default AdminNavigator;
