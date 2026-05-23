const React = require('react');
const { createStackNavigator } = require('@react-navigation/stack');
const LoginScreen = require('../screens/auth/LoginScreen').default;
const RegisterScreen = require('../screens/auth/RegisterScreen').default;
const { COLORS } = require('../utils/constants');

const Stack = createStackNavigator();

const AuthNavigator = () => {
  return (
    <Stack.Navigator
      initialRouteName="Login"
      screenOptions={{
        headerShown: false,
        cardStyle: { backgroundColor: COLORS.background },
      }}
    >
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Register" component={RegisterScreen} />
    </Stack.Navigator>
  );
};

module.exports = AuthNavigator;
