import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import axiosInstance from '../../api/axiosInstance';
import { API_ROUTES, COLORS } from '../../utils/constants';
import { useAuth } from '../../context/AuthContext';

const EmployeeDashboardScreen = ({ navigation }) => {
  const [stats, setStats] = useState({
    assignedCount: 0,
    activeCount: 0,
    completedCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  
  const { logout, user } = useAuth();

  const fetchDriverStats = async () => {
    try {
      const res = await axiosInstance.get(API_ROUTES.EMPLOYEES.ORDERS(user._id));
      if (res.data.success) {
        const orders = res.data.data;
        
        const assigned = orders.filter((o) => o.status === 'OUT_FOR_DELIVERY');
        const completed = orders.filter((o) => o.status === 'DELIVERED');
        
        setStats({
          assignedCount: orders.length,
          activeCount: assigned.length,
          completedCount: completed.length,
        });
      }
    } catch (e) {
      console.error('[Driver Dashboard Loading Failed]', e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      if (user?._id) {
        fetchDriverStats();
      }
    }, [user])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchDriverStats();
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Delivery Dashboard</Text>
          <Text style={styles.headerSubtitle}>{user?.name} | {user?.email}</Text>
        </View>
        <TouchableOpacity onPress={logout} style={styles.logoutBtn}>
          <Text style={styles.logoutBtnText}>🚪 Exit</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.secondary} />}
      >
        <Text style={styles.sectionTitle}>Your Logistics Performance</Text>

        {loading ? (
          <ActivityIndicator size="large" color={COLORS.secondary} style={{ marginTop: 40 }} />
        ) : (
          <View style={styles.statsContainer}>
            <View style={[styles.statCard, { borderLeftColor: COLORS.pending }]}>
              <Text style={styles.cardEmoji}>📦</Text>
              <Text style={styles.cardValue}>{stats.assignedCount}</Text>
              <Text style={styles.cardTitle}>Assigned Loads</Text>
            </View>

            <View style={[styles.statCard, { borderLeftColor: COLORS.secondary }]}>
              <Text style={styles.cardEmoji}>🚚</Text>
              <Text style={styles.cardValue}>{stats.activeCount}</Text>
              <Text style={styles.cardTitle}>Active Shipments</Text>
            </View>

            <View style={[styles.statCard, { borderLeftColor: COLORS.success }]}>
              <Text style={styles.cardEmoji}>✅</Text>
              <Text style={styles.cardValue}>{stats.completedCount}</Text>
              <Text style={styles.cardTitle}>Completed Trips</Text>
            </View>
          </View>
        )}

        <Text style={styles.sectionTitle}>Logistics Controls</Text>
        <TouchableOpacity
          style={styles.actionCard}
          onPress={() => navigation.navigate('DeliveriesTab', { screen: 'AssignedList' })}
          activeOpacity={0.8}
        >
          <Text style={styles.actionIcon}>🚚</Text>
          <View style={styles.actionContent}>
            <Text style={styles.actionTitle}>Active Shipments List</Text>
            <Text style={styles.actionDesc}>Check assigned stores, trigger GPS streaming, and complete delivery.</Text>
          </View>
        </TouchableOpacity>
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
  },
  statsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  statCard: {
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
    borderWidth: 1.5,
    borderRadius: 16,
    width: '48%',
    padding: 16,
    marginBottom: 16,
    borderLeftWidth: 4,
  },
  cardEmoji: {
    fontSize: 22,
    marginBottom: 4,
  },
  cardValue: {
    color: COLORS.textPrimary,
    fontSize: 24,
    fontWeight: '800',
  },
  cardTitle: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
  },
  actionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
    borderWidth: 1.5,
    borderRadius: 16,
    padding: 16,
    marginTop: 8,
  },
  actionIcon: {
    fontSize: 32,
    marginRight: 16,
  },
  actionContent: {
    flex: 1,
  },
  actionTitle: {
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  actionDesc: {
    color: COLORS.textMuted,
    fontSize: 11,
    marginTop: 4,
    lineHeight: 16,
  },
});

export default EmployeeDashboardScreen;
