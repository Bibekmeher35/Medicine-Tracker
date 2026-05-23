import React from 'react';
import { View, ActivityIndicator, Text } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';

import { useAuth } from '../context/AuthContext';
import AuthNavigator from './AuthNavigator';
import AdminWebRedirectScreen from '../screens/admin/AdminWebRedirectScreen';
import EmployeeNavigator from './EmployeeNavigator';
import StoreNavigator from './StoreNavigator';
import { COLORS } from '../utils/constants';

const Stack = createStackNavigator();

const AppNavigator = () => {
  const { user, token, isLoading } = useAuth();

  // Sleek animated loading screen for startup audits
  if (isLoading) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: COLORS.background,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text
          style={{
            color: COLORS.textSecondary,
            fontSize: 14,
            marginTop: 16,
            fontWeight: '600',
            letterSpacing: 1,
          }}
        >
          CONNECTING TO PORTAL...
        </Text>
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!token || !user ? (
          // Unauthenticated user flow
          <Stack.Screen name="AuthFlow" component={AuthNavigator} />
        ) : user.role === 'ADMIN' ? (
          // Admin-only Web Portal Redirect flow
          <Stack.Screen name="AdminFlow" component={AdminWebRedirectScreen} />
        ) : user.role === 'EMPLOYEE' ? (
          // Delivery Agent routing/telemetry flow
          <Stack.Screen name="EmployeeFlow" component={EmployeeNavigator} />
        ) : (
          // Apothecary/Store purchase catalog flow
          <Stack.Screen name="StoreFlow" component={StoreNavigator} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default AppNavigator;
