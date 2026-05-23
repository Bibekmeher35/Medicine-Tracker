import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl, ActivityIndicator } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import axiosInstance from '../../api/axiosInstance';
import { API_ROUTES, COLORS } from '../../utils/constants';
import OrderCard from '../../components/OrderCard';

const OrdersScreen = ({ navigation, route }) => {
  const initialFilter = route.params?.initialFilter || 'PENDING'; // 'PENDING' | 'DISPATCHED' | 'DELIVERED' | 'CANCELLED'

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState(initialFilter); // 'PENDING', 'ACTIVE', 'DELIVERED', 'CANCELLED'

  const fetchOrders = async () => {
    try {
      const res = await axiosInstance.get(API_ROUTES.ORDERS.BASE);
      if (res.data.success) {
        setOrders(res.data.data);
      }
    } catch (e) {
      console.error('[Orders Load Error]:', e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchOrders();
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchOrders();
  };

  // Filter orders by selected status tab
  const getFilteredOrders = () => {
    switch (activeTab) {
      case 'PENDING':
        return orders.filter((o) => o.status === 'PENDING' || o.status === 'CONFIRMED');
      case 'ACTIVE':
        return orders.filter((o) => o.status === 'DISPATCHED' || o.status === 'OUT_FOR_DELIVERY');
      case 'DELIVERED':
        return orders.filter((o) => o.status === 'DELIVERED');
      case 'CANCELLED':
        return orders.filter((o) => o.status === 'CANCELLED');
      default:
        return orders;
    }
  };

  const handleOrderPress = (order) => {
    navigation.navigate('OrderDetails', { orderId: order._id });
  };

  const TabButton = ({ title, statusKey, count }) => (
    <TouchableOpacity
      style={[styles.tab, activeTab === statusKey && styles.activeTab]}
      onPress={() => setActiveTab(statusKey)}
    >
      <Text style={[styles.tabText, activeTab === statusKey && styles.activeTabText]}>
        {title}
      </Text>
      {count > 0 && (
        <View style={[styles.badge, activeTab === statusKey ? styles.badgeActive : styles.badgeInactive]}>
          <Text style={styles.badgeText}>{count}</Text>
        </View>
      )}
    </TouchableOpacity>
  );

  // Compute tab counts
  const pendingCount = orders.filter((o) => o.status === 'PENDING' || o.status === 'CONFIRMED').length;
  const activeCount = orders.filter((o) => o.status === 'DISPATCHED' || o.status === 'OUT_FOR_DELIVERY').length;
  const deliveredCount = orders.filter((o) => o.status === 'DELIVERED').length;
  const cancelledCount = orders.filter((o) => o.status === 'CANCELLED').length;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Orders Console</Text>
        <Text style={styles.subtitle}>MONITOR LOGISTICS & CONFIRM SHIPMENTS</Text>
      </View>

      {/* Dynamic Status Tabs */}
      <View style={styles.tabBar}>
        <TabButton title="Pending" statusKey="PENDING" count={pendingCount} />
        <TabButton title="Active" statusKey="ACTIVE" count={activeCount} />
        <TabButton title="Done" statusKey="DELIVERED" count={deliveredCount} />
        <TabButton title="Cancelled" statusKey="CANCELLED" count={cancelledCount} />
      </View>

      {loading ? (
        <View style={styles.loader}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          data={getFilteredOrders()}
          keyExtractor={(item) => item._id}
          renderItem={({ item }) => (
            <OrderCard
              order={item}
              role="ADMIN"
              onPress={handleOrderPress}
            />
          )}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyIcon}>📦</Text>
              <Text style={styles.emptyTitle}>No Orders Registered</Text>
              <Text style={styles.emptyDesc}>
                There are no orders matching this state at the moment.
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 16,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 20,
    fontWeight: '800',
  },
  subtitle: {
    color: COLORS.secondary,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.5,
    marginTop: 4,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 8,
    marginHorizontal: 2,
  },
  activeTab: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  tabText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  activeTabText: {
    color: COLORS.textPrimary,
  },
  badge: {
    marginLeft: 5,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  badgeActive: {
    backgroundColor: COLORS.primary,
  },
  badgeInactive: {
    backgroundColor: COLORS.border,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 60,
    paddingTop: 8,
  },
  loader: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    alignItems: 'center',
    marginTop: 80,
    paddingHorizontal: 40,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyTitle: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  emptyDesc: {
    color: COLORS.textSecondary,
    fontSize: 12,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18,
  },
});

export default OrdersScreen;
