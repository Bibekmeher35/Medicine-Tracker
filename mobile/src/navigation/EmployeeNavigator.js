import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { View, Text } from 'react-native';

import EmployeeDashboardScreen from '../screens/employee/EmployeeDashboardScreen';
import AssignedOrdersScreen from '../screens/employee/AssignedOrdersScreen';
import DeliveryDetailsScreen from '../screens/employee/DeliveryDetailsScreen';
import { COLORS } from '../utils/constants';

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

const DeliveryStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="AssignedList" component={AssignedOrdersScreen} />
    <Stack.Screen name="DeliveryDetails" component={DeliveryDetailsScreen} />
  </Stack.Navigator>
);

const TabIconPlaceholder = ({ label, focused }) => (
  <View style={{ alignItems: 'center', justifyContent: 'center' }}>
    <Text
      style={{
        color: focused ? COLORS.secondary : COLORS.textSecondary,
        fontSize: 10,
        fontWeight: focused ? 'bold' : 'normal',
        marginTop: 4,
      }}
    >
      {label}
    </Text>
  </View>
);

const EmployeeNavigator = () => {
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
        tabBarActiveTintColor: COLORS.secondary,
        tabBarInactiveTintColor: COLORS.textSecondary,
      }}
    >
      <Tab.Screen
        name="Dashboard"
        component={EmployeeDashboardScreen}
        options={{
          tabBarLabel: 'Dashboard',
          tabBarIcon: ({ focused }) => <TabIconPlaceholder label="👷" focused={focused} />,
        }}
      />
      <Tab.Screen
        name="DeliveriesTab"
        component={DeliveryStack}
        options={{
          tabBarLabel: 'Deliveries',
          tabBarIcon: ({ focused }) => <TabIconPlaceholder label="🚚" focused={focused} />,
        }}
      />
    </Tab.Navigator>
  );
};

export default EmployeeNavigator;
