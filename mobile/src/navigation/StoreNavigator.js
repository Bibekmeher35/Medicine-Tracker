import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { View, Text } from 'react-native';

import MedicineCatalogScreen from '../screens/store/MedicineCatalogScreen';
import CartScreen from '../screens/store/CartScreen';
import PlaceOrderScreen from '../screens/store/PlaceOrderScreen';
import MyOrdersScreen from '../screens/store/MyOrdersScreen';
import { COLORS } from '../utils/constants';

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

const ShopStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="Catalog" component={MedicineCatalogScreen} />
    <Stack.Screen name="Cart" component={CartScreen} />
    <Stack.Screen name="PlaceOrder" component={PlaceOrderScreen} />
  </Stack.Navigator>
);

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

const StoreNavigator = () => {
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
        name="ShopTab"
        component={ShopStack}
        options={{
          tabBarLabel: 'Catalog',
          tabBarIcon: ({ focused }) => <TabIconPlaceholder label="🏪" focused={focused} />,
        }}
      />
      <Tab.Screen
        name="MyOrders"
        component={MyOrdersScreen}
        options={{
          tabBarLabel: 'My Orders',
          tabBarIcon: ({ focused }) => <TabIconPlaceholder label="🧾" focused={focused} />,
        }}
      />
    </Tab.Navigator>
  );
};

export default StoreNavigator;
