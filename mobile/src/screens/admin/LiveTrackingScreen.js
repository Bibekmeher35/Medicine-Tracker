import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { useSocket } from '../../context/SocketContext';
import axiosInstance from '../../api/axiosInstance';
import { API_ROUTES, COLORS } from '../../utils/constants';
import MapTracker from '../../components/MapTracker';

const LiveTrackingScreen = ({ navigation, route }) => {
  const { orderId } = route.params;

  const [order, setOrder] = useState(null);
  const [employeeLocation, setEmployeeLocation] = useState(null);
  const [loading, setLoading] = useState(true);
  
  const { socket, isConnected, joinOrderRoom, leaveOrderRoom } = useSocket();

  useEffect(() => {
    const fetchOrderAndLocation = async () => {
      try {
        const res = await axiosInstance.get(API_ROUTES.ORDERS.DETAIL(orderId));
        if (res.data.success) {
          const orderData = res.data.data;
          setOrder(orderData);

          // Get latest locked location prior to socket updates
          if (orderData.assignedEmployeeId) {
            try {
              const locRes = await axiosInstance.get(API_ROUTES.EMPLOYEES.LOCATION(orderData.assignedEmployeeId._id));
              if (locRes.data.success && locRes.data.data) {
                setEmployeeLocation({
                  latitude: locRes.data.data.latitude,
                  longitude: locRes.data.data.longitude,
                  speed: locRes.data.data.speed,
                  heading: locRes.data.data.heading,
                });
              }
            } catch (locErr) {
              console.log('[Initial GPS Retrieval Failed]', locErr.message);
            }
          }
        }
      } catch (e) {
        Alert.alert('Error', e.message);
      } finally {
        setLoading(false);
      }
    };

    fetchOrderAndLocation();
  }, [orderId]);

  // Handle live WebSocket connection stream
  useEffect(() => {
    if (!order || !socket) return;

    // Join room dedicated to this order
    joinOrderRoom(orderId);

    // Listen for live location coordinates broadcasts from the backend Socket
    const handleLocationUpdate = (telemetry) => {
      console.log('[Live GPS Packet Received]:', telemetry);
      if (telemetry.orderId === orderId) {
        setEmployeeLocation({
          latitude: Number(telemetry.latitude),
          longitude: Number(telemetry.longitude),
          speed: Number(telemetry.speed || 0),
          heading: Number(telemetry.heading || 0),
        });
      }
    };

    socket.on('liveLocationUpdated', handleLocationUpdate);

    // Clean up connections on screen unmount
    return () => {
      leaveOrderRoom(orderId);
      socket.off('liveLocationUpdated', handleLocationUpdate);
    };
  }, [order, socket]);

  if (loading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loaderText}>ESTABLISHING LIVE TRACKING CHANNEL...</Text>
      </View>
    );
  }

  if (!order) return null;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backBtnText}>⬅️ Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Live Telemetry Map</Text>
        <View style={[styles.socketBadge, { backgroundColor: isConnected ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)' }]}>
          <Text style={[styles.socketText, { color: isConnected ? COLORS.success : COLORS.accent }]}>
            {isConnected ? '📡 Connected' : '📡 Offline'}
          </Text>
        </View>
      </View>

      <View style={styles.mapWrapper}>
        <MapTracker
          employeeLocation={employeeLocation}
          destinationLocation={order.storeLocation}
          employeeName={order.assignedEmployeeId?.name || 'Driver'}
          employeePhone={order.assignedEmployeeId?.phone || 'N/A'}
          storeName={order.storeUserId?.name || 'Store'}
          activeDelivery={order.status === 'OUT_FOR_DELIVERY'}
        />
      </View>

      <View style={styles.profileCard}>
        <Text style={styles.sectionTitle}>📦 Shipment Tracking Summary</Text>
        <View style={styles.infoRow}>
          <Text style={styles.label}>Order Number:</Text>
          <Text style={styles.value}>{order.orderNumber}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.label}>Destination Store:</Text>
          <Text style={styles.value} numberOfLines={1}>{order.storeUserId?.name}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.label}>Address:</Text>
          <Text style={[styles.value, { fontSize: 12 }]} numberOfLines={2}>{order.deliveryAddress}</Text>
        </View>
      </View>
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
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 16,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backBtn: {
    marginRight: 16,
    backgroundColor: COLORS.border,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  backBtnText: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 18,
    fontWeight: '800',
    flex: 1,
  },
  socketBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  socketText: {
    fontSize: 10,
    fontWeight: '700',
  },
  mapWrapper: {
    flex: 1,
    padding: 16,
  },
  profileCard: {
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
    borderWidth: 1.5,
    borderRadius: 20,
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 24,
  },
  sectionTitle: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 10,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 3,
  },
  label: {
    color: COLORS.textSecondary,
    fontSize: 13,
  },
  value: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '600',
    maxWidth: '65%',
  },
  loader: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loaderText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 16,
    letterSpacing: 1,
  },
});

export default LiveTrackingScreen;
