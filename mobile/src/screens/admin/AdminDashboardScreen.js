import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import axiosInstance from '../../api/axiosInstance';
import { API_ROUTES, COLORS } from '../../utils/constants';
import { useAuth } from '../../context/AuthContext';

const AdminDashboardScreen = ({ navigation }) => {
  const [stats, setStats] = useState({
    totalMedicines: 0,
    totalOrders: 0,
    pendingOrders: 0,
    dispatchedOrders: 0,
    deliveredOrders: 0,
    lowStockCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const { logout, user } = useAuth();

  const fetchDashboardData = async () => {
    try {
      const [medsRes, ordersRes] = await Promise.all([
        axiosInstance.get(API_ROUTES.MEDICINES.BASE),
        axiosInstance.get(API_ROUTES.ORDERS.BASE),
      ]);

      const medicines = medsRes.data.data;
      const orders = ordersRes.data.data;

      const lowStockMeds = medicines.filter((m) => m.stockQuantity < 10);
      const pending = orders.filter((o) => o.status === 'PENDING' || o.status === 'CONFIRMED');
      const dispatched = orders.filter((o) => o.status === 'DISPATCHED' || o.status === 'OUT_FOR_DELIVERY');
      const delivered = orders.filter((o) => o.status === 'DELIVERED');

      setStats({
        totalMedicines: medicines.length,
        totalOrders: orders.length,
        pendingOrders: pending.length,
        dispatchedOrders: dispatched.length,
        deliveredOrders: delivered.length,
        lowStockCount: lowStockMeds.length,
      });
    } catch (e) {
      console.error('[Dashboard Load Error]:', e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchDashboardData();
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchDashboardData();
  };

  const StatCard = ({ title, value, emoji, color, onPress }) => (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={onPress}
      style={[styles.statCard, { borderLeftColor: color, borderLeftWidth: 4 }]}
    >
      <View style={styles.cardHeader}>
        <Text style={styles.cardEmoji}>{emoji}</Text>
        <Text style={styles.cardValue}>{value}</Text>
      </View>
      <Text style={styles.cardTitle}>{title}</Text>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loaderText}>RETRIEVING ANALYTICS...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Welcome, Admin</Text>
          <Text style={styles.headerSubtitle}>{user?.email}</Text>
        </View>
        <TouchableOpacity onPress={logout} style={styles.logoutBtn}>
          <Text style={styles.logoutBtnText}>🚪 Logout</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />}
      >
        <Text style={styles.sectionTitle}>Analytics Dashboard</Text>
        
        <View style={styles.gridContainer}>
          <StatCard
            title="Total Medicines"
            value={stats.totalMedicines}
            emoji="💊"
            color={COLORS.primary}
            onPress={() => navigation.navigate('MedicinesTab', { screen: 'MedicineList' })}
          />
          <StatCard
            title="Total Orders"
            value={stats.totalOrders}
            emoji="📦"
            color={COLORS.confirmed}
            onPress={() => navigation.navigate('OrdersTab', { screen: 'OrdersList' })}
          />
          <StatCard
            title="Active / Pending"
            value={stats.pendingOrders}
            emoji="⏳"
            color={COLORS.pending}
            onPress={() => navigation.navigate('OrdersTab', { screen: 'OrdersList', params: { initialFilter: 'PENDING' } })}
          />
          <StatCard
            title="Out for Delivery"
            value={stats.dispatchedOrders}
            emoji="🚚"
            color={COLORS.delivering}
            onPress={() => navigation.navigate('OrdersTab', { screen: 'OrdersList', params: { initialFilter: 'DISPATCHED' } })}
          />
          <StatCard
            title="Delivered Orders"
            value={stats.deliveredOrders}
            emoji="✅"
            color={COLORS.success}
            onPress={() => navigation.navigate('OrdersTab', { screen: 'OrdersList', params: { initialFilter: 'DELIVERED' } })}
          />
          <StatCard
            title="Low Stock Alerts"
            value={stats.lowStockCount}
            emoji="⚠️"
            color={COLORS.accent}
            onPress={() => navigation.navigate('MedicinesTab', { screen: 'MedicineList', params: { filterLowStock: true } })}
          />
        </View>

        <Text style={styles.sectionTitle}>Quick Management Actions</Text>
        <View style={styles.actionsContainer}>
          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => navigation.navigate('MedicinesTab', { screen: 'AddEditMedicine' })}
          >
            <Text style={styles.actionCardIcon}>➕</Text>
            <Text style={styles.actionCardTitle}>Add Medicine</Text>
            <Text style={styles.actionCardDesc}>Create new drug entry in catalog</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => navigation.navigate('OrdersTab', { screen: 'OrdersList' })}
          >
            <Text style={styles.actionCardIcon}>📋</Text>
            <Text style={styles.actionCardTitle}>Audit Orders</Text>
            <Text style={styles.actionCardDesc}>Dispatch shipments or assign partners</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  headerTitle: {
    color: COLORS.textPrimary,
    fontSize: 20,
    fontWeight: '800',
  },
  headerSubtitle: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  logoutBtn: {
    backgroundColor: 'rgba(244, 63, 94, 0.12)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(244, 63, 94, 0.3)',
  },
  logoutBtnText: {
    color: COLORS.accent,
    fontSize: 12,
    fontWeight: '700',
  },
  scrollContainer: {
    padding: 20,
  },
  sectionTitle: {
    color: COLORS.textPrimary,
    fontSize: 17,
    fontWeight: '700',
    marginTop: 12,
    marginBottom: 16,
    letterSpacing: 0.5,
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  statCard: {
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
    borderWidth: 1.5,
    borderRadius: 16,
    width: '48%',
    padding: 16,
    marginBottom: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardEmoji: {
    fontSize: 22,
  },
  cardValue: {
    color: COLORS.textPrimary,
    fontSize: 22,
    fontWeight: '800',
  },
  cardTitle: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 8,
  },
  actionsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  actionCard: {
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
    borderWidth: 1.5,
    borderRadius: 16,
    width: '48%',
    padding: 16,
    alignItems: 'center',
    textAlign: 'center',
  },
  actionCardIcon: {
    fontSize: 26,
    marginBottom: 10,
  },
  actionCardTitle: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  actionCardDesc: {
    color: COLORS.textMuted,
    fontSize: 10,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 14,
  },
  loaderContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loaderText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 16,
    letterSpacing: 1,
  },
});

export default AdminDashboardScreen;
