import React, { useState, useCallback, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl, Modal, ActivityIndicator } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSocket } from '../../context/SocketContext';
import axiosInstance from '../../api/axiosInstance';
import { API_ROUTES, COLORS } from '../../utils/constants';
import OrderCard from '../../components/OrderCard';
import MapTracker from '../../components/MapTracker';

const MyOrdersScreen = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Live Map tracking modal states
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [isMapModalVisible, setIsMapModalVisible] = useState(false);
  const [employeeLocation, setEmployeeLocation] = useState(null);
  
  const { socket, joinOrderRoom, leaveOrderRoom } = useSocket();

  const fetchMyOrders = async () => {
    try {
      const res = await axiosInstance.get(API_ROUTES.ORDERS.BASE);
      if (res.data.success) {
        setOrders(res.data.data);
      }
    } catch (e) {
      console.error('[Store Orders Loading Failed]', e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchMyOrders();
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchMyOrders();
  };

  // Launch live map modal for OUT_FOR_DELIVERY orders
  const handleTrackLive = async (order) => {
    setSelectedOrder(order);
    setEmployeeLocation(null);
    setIsMapModalVisible(true);

    // 1. Fetch initial coordinate locks prior to socket streaming
    if (order.assignedEmployeeId) {
      try {
        const res = await axiosInstance.get(API_ROUTES.EMPLOYEES.LOCATION(order.assignedEmployeeId._id));
        if (res.data.success && res.data.data) {
          setEmployeeLocation({
            latitude: res.data.data.latitude,
            longitude: res.data.data.longitude,
            speed: res.data.data.speed,
            heading: res.data.data.heading,
          });
        }
      } catch (err) {
        console.log('[Initial GPS Lock Fail]', err.message);
      }
    }
  };

  // WebSocket Live Coordinates Stream Binder
  useEffect(() => {
    if (!selectedOrder || !socket || !isMapModalVisible) return;

    const orderId = selectedOrder._id;

    // Join room for this order
    joinOrderRoom(orderId);

    // Listen for live location coordinates updates from server
    const handleLiveLocationUpdate = (telemetry) => {
      if (telemetry.orderId === orderId) {
        console.log('[Store Live GPS Update]:', telemetry);
        setEmployeeLocation({
          latitude: Number(telemetry.latitude),
          longitude: Number(telemetry.longitude),
          speed: Number(telemetry.speed || 0),
          heading: Number(telemetry.heading || 0),
        });
      }
    };

    socket.on('liveLocationUpdated', handleLiveLocationUpdate);

    return () => {
      leaveOrderRoom(orderId);
      socket.off('liveLocationUpdated', handleLiveLocationUpdate);
    };
  }, [selectedOrder, socket, isMapModalVisible]);

  const handleCloseMapModal = () => {
    setIsMapModalVisible(false);
    setSelectedOrder(null);
    setEmployeeLocation(null);
  };

  // Segment orders into Active Deliveries vs Historical receipts
  const getActiveOrders = () => orders.filter((o) => ['PENDING', 'CONFIRMED', 'DISPATCHED', 'OUT_FOR_DELIVERY'].includes(o.status));
  const getHistoricalOrders = () => orders.filter((o) => ['DELIVERED', 'CANCELLED'].includes(o.status));

  const [activeSegment, setActiveSegment] = useState('ACTIVE'); // 'ACTIVE' or 'HISTORY'

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Procured Orders</Text>
        <Text style={styles.subtitle}>TRACK PROCUREMENT & SHIPMENTS</Text>
      </View>

      <View style={styles.segmentContainer}>
        <TouchableOpacity
          style={[styles.segmentBtn, activeSegment === 'ACTIVE' && styles.segmentBtnActive]}
          onPress={() => setActiveSegment('ACTIVE')}
        >
          <Text style={[styles.segmentText, activeSegment === 'ACTIVE' && styles.segmentTextActive]}>
            Active Deliveries ({getActiveOrders().length})
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.segmentBtn, activeSegment === 'HISTORY' && styles.segmentBtnActive]}
          onPress={() => setActiveSegment('HISTORY')}
        >
          <Text style={[styles.segmentText, activeSegment === 'HISTORY' && styles.segmentTextActive]}>
            Purchase History ({getHistoricalOrders().length})
          </Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.loader}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          data={activeSegment === 'ACTIVE' ? getActiveOrders() : getHistoricalOrders()}
          keyExtractor={(item) => item._id}
          renderItem={({ item }) => (
            <View>
              <OrderCard
                order={item}
                role="STORE"
                onPress={() => {}}
              />
              {item.status === 'OUT_FOR_DELIVERY' && (
                <TouchableOpacity
                  style={styles.liveTrackFloatingBtn}
                  onPress={() => handleTrackLive(item)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.liveTrackFloatingText}>📡 Track Live Delivery Progress</Text>
                </TouchableOpacity>
              )}
            </View>
          )}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyIcon}>🧾</Text>
              <Text style={styles.emptyTitle}>No Orders Placed</Text>
              <Text style={styles.emptyDesc}>
                {activeSegment === 'ACTIVE'
                  ? "You have no active drug orders in transit. Visit the Catalog to place an order."
                  : "No purchase invoice history logged."}
              </Text>
            </View>
          }
        />
      )}

      {/* ================= E2E LIVE MAP TELEMETRY MODAL ================= */}
      <Modal
        visible={isMapModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={handleCloseMapModal}
      >
        <View style={styles.modalBg}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}> Live Cargo Telemetry</Text>
              <TouchableOpacity onPress={handleCloseMapModal} style={styles.closeBtn}>
                <Text style={styles.closeText}>✖</Text>
              </TouchableOpacity>
            </View>

            {selectedOrder && (
              <View style={styles.mapWrapper}>
                <MapTracker
                  employeeLocation={employeeLocation}
                  destinationLocation={selectedOrder.storeLocation}
                  employeeName={selectedOrder.assignedEmployeeId?.name || 'Delivery Partner'}
                  employeePhone={selectedOrder.assignedEmployeeId?.phone || 'N/A'}
                  storeName={user?.name || 'My Pharmacy Store'}
                  activeDelivery={selectedOrder.status === 'OUT_FOR_DELIVERY'}
                />
              </View>
            )}

            <View style={styles.modalInfoPanel}>
              <Text style={styles.modalShipInfo}>
                Package: <Text style={{ color: COLORS.textPrimary, fontWeight: 'bold' }}>{selectedOrder?.orderNumber}</Text>
              </Text>
              <Text style={styles.modalShipDesc}>
                Your order is currently OUT FOR DELIVERY. Keep this screen open to monitor your driver's van marker live.
              </Text>
            </View>
          </View>
        </View>
      </Modal>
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
    color: COLORS.primaryLight,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.5,
    marginTop: 4,
  },
  segmentContainer: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    padding: 6,
    borderRadius: 12,
    marginHorizontal: 20,
    marginVertical: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
  },
  segmentBtnActive: {
    backgroundColor: COLORS.border,
  },
  segmentText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  segmentTextActive: {
    color: COLORS.primaryLight,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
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
  liveTrackFloatingBtn: {
    backgroundColor: 'rgba(6, 182, 212, 0.12)',
    borderColor: COLORS.secondary,
    borderWidth: 1.5,
    borderRadius: 12,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -4,
    marginBottom: 12,
  },
  liveTrackFloatingText: {
    color: COLORS.secondary,
    fontSize: 12,
    fontWeight: '700',
  },
  // Modal tracking views
  modalBg: {
    flex: 1,
    backgroundColor: 'rgba(7, 11, 22, 0.85)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 24,
    height: '75%',
    borderTopWidth: 1.5,
    borderTopColor: COLORS.border,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    color: COLORS.textPrimary,
    fontSize: 18,
    fontWeight: '800',
  },
  closeBtn: {
    padding: 6,
    backgroundColor: COLORS.border,
    borderRadius: 8,
  },
  closeText: {
    color: COLORS.textPrimary,
    fontSize: 12,
  },
  mapWrapper: {
    flex: 1,
  },
  modalInfoPanel: {
    marginTop: 16,
    backgroundColor: COLORS.border,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.glassBorder,
  },
  modalShipInfo: {
    color: COLORS.textSecondary,
    fontSize: 12,
  },
  modalShipDesc: {
    color: COLORS.textPrimary,
    fontSize: 12.5,
    lineHeight: 18,
    marginTop: 4,
    fontWeight: '500',
  },
});

export default MyOrdersScreen;
