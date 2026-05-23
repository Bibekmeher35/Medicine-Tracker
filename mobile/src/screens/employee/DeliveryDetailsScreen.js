import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, Linking, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useSocket } from '../../context/SocketContext';
import { useAuth } from '../../context/AuthContext';
import axiosInstance from '../../api/axiosInstance';
import { API_ROUTES, COLORS } from '../../utils/constants';
import { startActiveDeliveryTracking, stopActiveDeliveryTracking } from '../../services/locationService';
import CustomButton from '../../components/CustomButton';

const DeliveryDetailsScreen = ({ navigation, route }) => {
  const { orderId } = route.params;
  const { user } = useAuth();
  const socketContext = useSocket();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [isTransitActive, setIsTransitActive] = useState(false);
  const [currentGPS, setCurrentGPS] = useState(null);

  const fetchDeliveryDetails = async () => {
    try {
      setLoading(true);
      const res = await axiosInstance.get(API_ROUTES.ORDERS.DETAIL(orderId));
      if (res.data.success) {
        const orderData = res.data.data;
        setOrder(orderData);
        
        // If order was already OUT_FOR_DELIVERY, keep local transit state synced
        if (orderData.status === 'OUT_FOR_DELIVERY') {
          setIsTransitActive(true);
          // Resume tracking loops if active
          handleResumeTracking(orderData);
        }
      }
    } catch (e) {
      Alert.alert('Load Error', e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDeliveryDetails();

    // Clean up tracking on unmount
    return () => {
      stopActiveDeliveryTracking();
    };
  }, [orderId]);

  // Resume location stream if driver re-opens the app during an active delivery
  const handleResumeTracking = (orderData) => {
    startActiveDeliveryTracking(
      orderId,
      user._id,
      socketContext,
      (telemetry) => {
        setCurrentGPS(telemetry);
      },
      (err) => {
        Alert.alert('Location Error', err.message);
        setIsTransitActive(false);
      }
    );
  };

  const handleStartTransit = async () => {
    setActionLoading(true);
    try {
      // 1. request permissions and start GPS logging interval
      await startActiveDeliveryTracking(
        orderId,
        user._id,
        socketContext,
        (telemetry) => {
          setCurrentGPS(telemetry);
        },
        (err) => {
          throw err;
        }
      );

      setIsTransitActive(true);
      
      // If order status is still DISPATCHED, promote it to OUT_FOR_DELIVERY
      if (order.status === 'DISPATCHED') {
        const res = await axiosInstance.patch(API_ROUTES.ORDERS.DETAIL(orderId) + '/status', {
          status: 'OUT_FOR_DELIVERY'
        }); // Alternatively, let backend handle it, or we already have the state updated.
        
        // For E2E simplicity, we can fetch order details again to update fields
        const refetch = await axiosInstance.get(API_ROUTES.ORDERS.DETAIL(orderId));
        setOrder(refetch.data.data);
      }

      Alert.alert('Transit Active', 'GPS telemetry streaming is active. Safe travels!');
    } catch (e) {
      Alert.alert('Start Failed', e.message);
      setIsTransitActive(false);
      stopActiveDeliveryTracking();
    } finally {
      setActionLoading(false);
    }
  };

  const handleMarkDelivered = async () => {
    Alert.alert(
      'Complete Delivery',
      'Confirm that you have successfully delivered all packages to the storefront.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm Delivered',
          onPress: async () => {
            setActionLoading(true);
            try {
              // 1. Halt location streaming immediately
              stopActiveDeliveryTracking();
              setIsTransitActive(false);

              // 2. Post completion to database API
              const res = await axiosInstance.patch(API_ROUTES.ORDERS.DELIVERED(orderId));
              if (res.data.success) {
                Alert.alert('Delivered', 'Shipment marked DELIVERED successfully.');
                setOrder(res.data.data);
                navigation.goBack();
              }
            } catch (e) {
              Alert.alert('Submission Failed', e.message);
            } finally {
              setActionLoading(false);
            }
          },
        },
      ]
    );
  };

  const handleOpenNavigation = () => {
    if (!order?.storeLocation) return;
    const { latitude, longitude } = order.storeLocation;
    const label = encodeURIComponent(order.storeUserId?.name || 'Customer Pharmacy');
    
    // Choose correct navigation protocol depending on OS
    const url = Platform.select({
      ios: `maps:0,0?q=${label}@${latitude},${longitude}`,
      android: `geo:0,0?q=${latitude},${longitude}(${label})`,
      default: `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`,
    });

    Linking.canOpenURL(url)
      .then((supported) => {
        if (supported) {
          Linking.openURL(url);
        } else {
          Alert.alert('Error', 'Unable to launch maps application.');
        }
      })
      .catch((err) => console.error(err));
  };

  if (loading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color={COLORS.secondary} />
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
        <Text style={styles.title}>Delivery Transit Panel</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContainer}>
        {/* Active Telemetry Monitor */}
        {isTransitActive && (
          <View style={styles.telemetryCard}>
            <View style={styles.radarHeader}>
              <Text style={styles.telemetryLabel}>📡 LIVE GPS TELEMETRY ACTIVE</Text>
              <View style={styles.pulseNode} />
            </View>

            {currentGPS ? (
              <View style={styles.gpsGrid}>
                <View style={styles.gpsBox}>
                  <Text style={styles.gpsLabel}>LATITUDE</Text>
                  <Text style={styles.gpsValue}>{currentGPS.latitude.toFixed(5)}</Text>
                </View>
                <View style={styles.gpsBox}>
                  <Text style={styles.gpsLabel}>LONGITUDE</Text>
                  <Text style={styles.gpsValue}>{currentGPS.longitude.toFixed(5)}</Text>
                </View>
                <View style={styles.gpsBox}>
                  <Text style={styles.gpsLabel}>SPEED</Text>
                  <Text style={styles.gpsValue}>
                    {currentGPS.speed ? `${Math.round(currentGPS.speed * 3.6)} km/h` : '0 km/h'}
                  </Text>
                </View>
              </View>
            ) : (
              <Text style={styles.gpsWaiting}>Locking GPS satellite signal... ⏳</Text>
            )}
          </View>
        )}

        {/* Invoice Info */}
        <View style={styles.card}>
          <View style={styles.summaryRow}>
            <View>
              <Text style={styles.cardLabel}>ORDER NUMBER</Text>
              <Text style={styles.orderNumber}>{order.orderNumber}</Text>
            </View>
            <View style={[styles.statusBadge, { borderColor: order.status === 'DELIVERED' ? COLORS.success : COLORS.secondary }]}>
              <Text style={[styles.statusText, { color: order.status === 'DELIVERED' ? COLORS.success : COLORS.secondary }]}>
                {order.status}
              </Text>
            </View>
          </View>
          
          <Text style={styles.invoiceTotal}>Total Invoice Value: ${order.totalAmount.toFixed(2)}</Text>
        </View>

        {/* Store customer pharmacy contacts */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Pharmacy Store Contact Info</Text>
          <Text style={styles.storeName}>{order.storeUserId?.name}</Text>
          <Text style={styles.storeAddress}>📍 Address: {order.deliveryAddress}</Text>
          <Text style={styles.storePhone}>📞 Contact Phone: {order.storeUserId?.phone}</Text>
          
          {order.status === 'OUT_FOR_DELIVERY' && (
            <TouchableOpacity
              style={styles.navBtn}
              onPress={handleOpenNavigation}
              activeOpacity={0.8}
            >
              <Text style={styles.navText}>🗺️ Launch Turn-By-Turn Navigation</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Cargo items checklist */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Cargo Checklist Items</Text>
          {order.medicines.map((m) => (
            <View key={m._id} style={styles.itemRow}>
              <Text style={styles.itemBullet}>📦</Text>
              <Text style={styles.itemName}>{m.name}</Text>
              <Text style={styles.itemQty}>x {m.quantity} {m.unit}s</Text>
            </View>
          ))}
        </View>

        {/* TRANSIT CONTROL TRIGGERS */}
        <View style={styles.actionsContainer}>
          {actionLoading ? (
            <ActivityIndicator size="small" color={COLORS.secondary} style={{ marginVertical: 20 }} />
          ) : (
            <>
              {order.status === 'DISPATCHED' && !isTransitActive && (
                <CustomButton
                  title="🏁 Start Delivery Transit"
                  onPress={handleStartTransit}
                  variant="secondary"
                />
              )}

              {isTransitActive && (
                <CustomButton
                  title="✅ Arrived: Mark Delivered"
                  onPress={handleMarkDelivered}
                  variant="primary"
                  style={{ backgroundColor: COLORS.success }}
                />
              )}
            </>
          )}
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
  },
  scrollContainer: {
    padding: 20,
    paddingBottom: 60,
  },
  telemetryCard: {
    backgroundColor: 'rgba(6, 182, 212, 0.05)',
    borderColor: 'rgba(6, 182, 212, 0.3)',
    borderWidth: 1.5,
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
  },
  radarHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  telemetryLabel: {
    color: COLORS.secondary,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  pulseNode: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.secondary,
  },
  gpsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  gpsBox: {
    flex: 1,
    alignItems: 'center',
  },
  gpsLabel: {
    color: COLORS.textMuted,
    fontSize: 9,
    fontWeight: '700',
  },
  gpsValue: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '800',
    marginTop: 4,
  },
  gpsWaiting: {
    color: COLORS.textSecondary,
    fontSize: 13,
    textAlign: 'center',
    fontWeight: '600',
  },
  card: {
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
    borderWidth: 1.5,
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardLabel: {
    color: COLORS.textMuted,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  orderNumber: {
    color: COLORS.textPrimary,
    fontSize: 18,
    fontWeight: '800',
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '800',
  },
  invoiceTotal: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '600',
    marginTop: 10,
  },
  sectionTitle: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 12,
  },
  storeName: {
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  storeAddress: {
    color: COLORS.textSecondary,
    fontSize: 13,
    marginTop: 6,
    lineHeight: 18,
  },
  storePhone: {
    color: COLORS.textSecondary,
    fontSize: 13,
    marginTop: 4,
  },
  navBtn: {
    backgroundColor: 'rgba(6, 182, 212, 0.12)',
    borderColor: COLORS.secondary,
    borderWidth: 1.5,
    borderRadius: 12,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
  },
  navText: {
    color: COLORS.secondary,
    fontSize: 13,
    fontWeight: '700',
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
  },
  itemBullet: {
    fontSize: 14,
    marginRight: 8,
  },
  itemName: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },
  itemQty: {
    color: COLORS.secondary,
    fontSize: 13,
    fontWeight: '700',
  },
  actionsContainer: {
    marginTop: 8,
  },
  loader: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default DeliveryDetailsScreen;
