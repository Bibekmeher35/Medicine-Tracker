import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import CustomInput from '../../components/CustomInput';
import CustomButton from '../../components/CustomButton';
import { COLORS } from '../../utils/constants';

const RegisterScreen = ({ navigation }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [address, setAddress] = useState('');
  const [role, setRole] = useState('STORE'); // Default role 'STORE'

  const [validationErrors, setValidationErrors] = useState({});
  const { register, isLoading, error, setError } = useAuth();

  const validateForm = () => {
    const errors = {};
    if (!name.trim()) errors.name = 'Full Name is required';
    
    if (!email.trim()) {
      errors.email = 'Email address is required';
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      errors.email = 'Please enter a valid email address';
    }

    if (!phone.trim()) {
      errors.phone = 'Phone number is required';
    }

    if (!password) {
      errors.password = 'Password is required';
    } else if (password.length < 6) {
      errors.password = 'Password must be at least 6 characters';
    }

    if (!address.trim()) errors.address = 'Store or Dispatch Address is required';

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleRegister = async () => {
    if (!validateForm()) return;
    setError(null);

    const result = await register(
      name.trim(),
      email.trim().toLowerCase(),
      phone.trim(),
      password,
      role,
      address.trim()
    );

    if (result.success) {
      console.log('Registration successful, role:', result.role);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
        <View style={styles.glowSphere} />

        <View style={styles.header}>
          <Text style={styles.title}>Create Account</Text>
          <Text style={styles.subtitle}>JOIN THE MEDICINE TRACKER NETWORK</Text>
        </View>

        <View style={styles.card}>
          {error && <Text style={styles.errorMessage}>⚠️ {error}</Text>}

          {/* Role Segmented Selector */}
          <View style={styles.roleContainer}>
            <Text style={styles.roleLabel}>Account Profile Role:</Text>
            <View style={styles.roleSelector}>
              <TouchableOpacity
                onPress={() => setRole('STORE')}
                style={[styles.roleOption, role === 'STORE' && styles.roleActiveStore]}
                activeOpacity={0.7}
              >
                <Text style={[styles.roleText, role === 'STORE' && styles.roleTextActive]}>
                  🏥 Store User
                </Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                onPress={() => setRole('EMPLOYEE')}
                style={[styles.roleOption, role === 'EMPLOYEE' && styles.roleActiveEmployee]}
                activeOpacity={0.7}
              >
                <Text style={[styles.roleText, role === 'EMPLOYEE' && styles.roleTextActive]}>
                  🚚 Delivery Partner
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <CustomInput
            label="Full Name / Store Name"
            value={name}
            onChangeText={setName}
            placeholder="Apothecary Drug Store Inc."
            icon="👤"
            error={validationErrors.name}
          />

          <CustomInput
            label="Email Address"
            value={email}
            onChangeText={setEmail}
            placeholder="store@medtracker.com"
            keyboardType="email-address"
            icon="✉️"
            error={validationErrors.email}
          />

          <CustomInput
            label="Phone Number"
            value={phone}
            onChangeText={setPhone}
            placeholder="+1 555-0301"
            keyboardType="phone-pad"
            icon="📞"
            error={validationErrors.phone}
          />

          <CustomInput
            label="Dispatch / Pharmacy Location Address"
            value={address}
            onChangeText={setAddress}
            placeholder="742 Evergreen Terrace, Springfield"
            icon="📍"
            error={validationErrors.address}
          />

          <CustomInput
            label="Password"
            value={password}
            onChangeText={setPassword}
            placeholder="Min 6 characters"
            secureTextEntry
            icon="🔑"
            error={validationErrors.password}
          />

          <CustomButton
            title="Create Account"
            onPress={handleRegister}
            loading={isLoading}
            variant="primary"
            style={styles.button}
          />
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Already have an account?</Text>
          <TouchableOpacity onPress={() => navigation.navigate('Login')}>
            <Text style={styles.loginLink}> Sign In</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContainer: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 50,
    paddingBottom: 40,
    justifyContent: 'center',
  },
  glowSphere: {
    position: 'absolute',
    bottom: -50,
    left: -50,
    width: 250,
    height: 250,
    borderRadius: 125,
    backgroundColor: 'rgba(6, 182, 212, 0.08)',
    blurRadius: 50,
  },
  header: {
    alignItems: 'center',
    marginBottom: 28,
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  subtitle: {
    color: COLORS.secondary,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.5,
    marginTop: 4,
  },
  card: {
    backgroundColor: COLORS.surfaceCard,
    borderRadius: 24,
    padding: 24,
    borderWidth: 1.5,
    borderColor: COLORS.glassBorder,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 15,
    elevation: 8,
  },
  roleContainer: {
    marginBottom: 18,
  },
  roleLabel: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  roleSelector: {
    flexDirection: 'row',
    backgroundColor: COLORS.border,
    borderRadius: 10,
    padding: 4,
  },
  roleOption: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
  },
  roleActiveStore: {
    backgroundColor: COLORS.primary,
  },
  roleActiveEmployee: {
    backgroundColor: COLORS.secondary,
  },
  roleText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '700',
  },
  roleTextActive: {
    color: '#FFFFFF',
  },
  button: {
    marginTop: 8,
  },
  errorMessage: {
    color: COLORS.accent,
    backgroundColor: 'rgba(244, 63, 94, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(244, 63, 94, 0.3)',
    borderRadius: 10,
    padding: 12,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 16,
    textAlign: 'center',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 24,
  },
  footerText: {
    color: COLORS.textSecondary,
    fontSize: 14,
  },
  loginLink: {
    color: COLORS.primaryLight,
    fontWeight: '700',
    fontSize: 14,
  },
});

export default RegisterScreen;
