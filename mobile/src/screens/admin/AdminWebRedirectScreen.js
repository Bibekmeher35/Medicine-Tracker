import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { COLORS } from '../../utils/constants';
import CustomButton from '../../components/CustomButton';

const AdminWebRedirectScreen = () => {
  const { logout, user } = useAuth();

  return (
    <View style={styles.container}>
      <View style={styles.glowSphere} />

      <View style={styles.card}>
        <Text style={styles.logoEmoji}>🖥️</Text>
        <Text style={styles.title}>Admin Web Portal Active</Text>
        
        <Text style={styles.desc}>
          Hi <Text style={{ color: COLORS.primaryLight, fontWeight: '700' }}>{user?.name}</Text>, all management controls, inventory managers, and live tracking radar maps are served on the desktop web interface.
        </Text>

        <View style={styles.urlBox}>
          <Text style={styles.urlLabel}>DESKTOP PORTAL URL:</Text>
          <Text style={styles.urlValue}>http://localhost:5050/admin</Text>
        </View>

        <Text style={styles.note}>
          This mobile app is reserved for Delivery Agents and Pharmacy Store users. Please log in to your desktop web browser.
        </Text>

        <CustomButton
          title="🚪 Sign Out of Console"
          onPress={logout}
          variant="danger"
          style={styles.btn}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  glowSphere: {
    position: 'absolute',
    top: '20%',
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: 'rgba(99, 102, 241, 0.1)',
    blurRadius: 50,
  },
  card: {
    backgroundColor: COLORS.surfaceCard,
    borderColor: COLORS.glassBorder,
    borderWidth: 1.5,
    borderRadius: 24,
    padding: 28,
    width: '100%',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 15,
    elevation: 8,
  },
  logoEmoji: {
    fontSize: 54,
    marginBottom: 16,
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 12,
  },
  desc: {
    color: COLORS.textSecondary,
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 20,
  },
  urlBox: {
    backgroundColor: COLORS.border,
    borderRadius: 12,
    padding: 14,
    width: '100%',
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: COLORS.glassBorder,
  },
  urlLabel: {
    color: COLORS.secondary,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  urlValue: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '700',
    marginTop: 4,
    letterSpacing: 0.5,
  },
  note: {
    color: COLORS.textMuted,
    fontSize: 11.5,
    textAlign: 'center',
    lineHeight: 16,
    marginBottom: 24,
  },
  btn: {
    height: 48,
  },
});

export default AdminWebRedirectScreen;
