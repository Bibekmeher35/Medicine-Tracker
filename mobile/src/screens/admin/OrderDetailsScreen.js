import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, TouchableOpacity, ActivityIndicator } from 'react-native';
import axiosInstance from '../../api/axiosInstance';
import { API_ROUTES, COLORS } from '../../utils/constants';

const OrderDetailsScreen = ({ navigation, route }) => {
  const { orderId } = route.params;

  const [order, setOrder] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [showDriverSelector, setShowDriverSelector] = useState(false);

  const fetchOrderDetails = async () => {
    try {
      setLoading(true);
      const res = await axiosInstance.get(API_ROUTES.ORDERS.DETAIL(orderId));
      if (res.data.success) {
        setOrder(res.data.data);
        
        // If order is DISPATCHED, load the drivers to enable assignment
        if (res.data.data.status === 'DISPATCHED') {
          await fetchEmployees();
        }
      }
    } catch (e) {
      Alert.alert('Load Error', e.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchEmployees = async () => {
    try {
      const res = await axiosInstance.get(API_ROUTES.EMPLOYEES.BASE);
      if (res.data.success) {
        setEmployees(res.data.data);
        if (res.data.data.length > 0) {
          setSelectedEmployeeId(res.data.data[0]._id);
        }
      }
    } catch (e) {
      console.warn('[Driver Loading Error]', e.message);
    }
  };

  useEffect(() => {
    fetchOrderDetails();
  }, [orderId]);

  const handleConfirm = async () => {
    setActionLoading(true);
    try {
      const res = await axiosInstance.patch(API_ROUTES.ORDERS.CONFIRM(orderId));
      if (res.data.success) {
        Alert.alert('Confirmed', 'Order confirmed successfully!');
        setOrder(res.data.data);
      }
    } catch (e) {
      Alert.alert('Confirmation Failed', e.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleDispatch = async () => {
    setActionLoading(true);
    try {
      const res = await axiosInstance.patch(API_ROUTES.ORDERS.DISPATCH(orderId));
      if (res.data.success) {
        Alert.alert('Dispatched', 'Order dispatched and stock adjusted successfully!');
        setOrder(res.data.data);
        // Refresh to load drivers
        await fetchEmployees();
      }
    } catch (e) {
      Alert.alert('Dispatch Failed', e.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleAssignEmployee = async () => {
    if (!selectedEmployeeId) {
      Alert.alert('Required', 'Please select a delivery partner first.');
      return;
    }

    setActionLoading(true);
    try {
      const res = await axiosInstance.patch(API_ROUTES.ORDERS.ASSIGN(orderId), {
        employeeId: selectedEmployeeId,
      });
      if (res.data.success) {
        Alert.alert('Assigned', 'Delivery partner assigned. Order is out for delivery.');
        setOrder(res.data.data);
        setShowDriverSelector(false);
      }
    } catch (e) {
      Alert.alert('Assignment Failed', e.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancelOrder = async () => {
    Alert.alert(
      'Cancel Order',
      'Are you sure you want to cancel this order? This cannot be undone.',
      [
        { text: 'Keep Order', style: 'cancel' },
        {
          text: 'Cancel Order',
          style: 'destructive',
          onPress: async () => {
            setActionLoading(true);
            try {
              // Ask if we want to restore stock if the order was already dispatched
              const isDispatched = ['DISPATCHED', 'OUT_FOR_DELIVERY'].includes(order.status);
              const restoreStock = isDispatched; // Default restore stock to true if dispatched

              const res = await axiosInstance.patch(API_ROUTES.ORDERS.CANCEL(orderId), {
                restoreStock,
              });

              if (res.data.success) {
                Alert.alert('Cancelled', res.data.message);
                setOrder(res.data.data);
              }
            } catch (e) {
              Alert.alert('Cancellation Failed', e.message);
            } finally {
              setActionLoading(false);
            }
          },
        },
      ]
    );
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'PENDING': return COLORS.pending;
      case 'CONFIRMED': return COLORS.confirmed;
      case 'DISPATCHED': return COLORS.dispatched;
      case 'OUT_FOR_DELIVERY': return COLORS.delivering;
      case 'DELIVERED': return COLORS.success;
      case 'CANCELLED':
      default: return COLORS.accent;
    }
  };

  if (loading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color={COLORS.primary} />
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
        <Text style={styles.title}>Order Invoice Details</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContainer}>
        {/* Core Order Summary Panel */}
        <View style={styles.card}>
          <View style={styles.orderSummaryRow}>
            <View>
              <Text style={styles.orderLabel}>ORDER NUMBER</Text>
              <Text style={styles.orderNumber}>{order.orderNumber}</Text>
            </View>
            <View style={[styles.statusBadge, { borderColor: getStatusColor(order.status) }]}>
              <Text style={[styles.statusText, { color: getStatusColor(order.status) }]}>
                {order.status.replace(/_/g, ' ')}
              </Text>
            </View>
          </View>
          
          <Text style={styles.dateLabel}>Placed on: {new Date(order.createdAt).toLocaleString()}</Text>
        </View>

        {/* Medicines items list */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Ordered Medicine Packages</Text>
          
          {order.medicines.map((item) => (
            <View key={item._id} style={styles.itemRow}>
              <View style={styles.itemMain}>
                <Text style={styles.itemName}>{item.name}</Text>
                <Text style={styles.itemSub}>Price: ${item.price.toFixed(2)} | Qty: {item.quantity}</Text>
              </View>
              <Text style={styles.itemPrice}>${item.totalPrice.toFixed(2)}</Text>
            </View>
          ))}

          <View style={styles.divider} />
          
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total Invoice Amount</Text>
            <Text style={styles.totalValue}>${order.totalAmount.toFixed(2)}</Text>
          </View>
        </View>

        {/* Customer Store details */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Store Pharmacy Info</Text>
          <Text style={styles.storeName}>{order.storeUserId?.name || 'Pharmacy Client'}</Text>
          <Text style={styles.storeInfo}>📞 {order.storeUserId?.phone}</Text>
          <Text style={styles.storeInfo}>✉️ {order.storeUserId?.email}</Text>
          <Text style={styles.storeAddress}>📍 {order.deliveryAddress}</Text>
          
          {order.storeLocation && (
            <Text style={styles.coordinateLabel}>
              GPS Coordinates: {order.storeLocation.latitude.toFixed(5)}, {order.storeLocation.longitude.toFixed(5)}
            </Text>
          )}
        </View>

        {/* Logistics timeline and employee details */}
        {order.assignedEmployeeId && (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Delivery Agent Info</Text>
            <Text style={styles.storeName}>🚚 {order.assignedEmployeeId.name}</Text>
            <Text style={styles.storeInfo}>📞 {order.assignedEmployeeId.phone}</Text>
            
            {order.status === 'OUT_FOR_DELIVERY' && (
              <TouchableOpacity
                style={styles.liveTrackBtn}
                onPress={() => navigation.navigate('LiveTracking', { orderId: order._id })}
                activeOpacity={0.8}
              >
                <Text style={styles.liveTrackText}>📡 Open Live Map Tracking</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* Logistics Timeline status times */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Logistics Time Log</Text>
          <Text style={styles.timelineItem}>📝 Order Placed: {new Date(order.createdAt).toLocaleString()}</Text>
          {order.dispatchedAt && (
            <Text style={styles.timelineItem}>📦 Dispatched: {new Date(order.dispatchedAt).toLocaleString()}</Text>
          )}
          {order.deliveredAt && (
            <Text style={styles.timelineItem}>✅ Delivered: {new Date(order.deliveredAt).toLocaleString()}</Text>
          )}
        </View>

        {/* DRIVER ASSIGNMENT PANEL */}
        {showDriverSelector && (
          <View style={[styles.card, styles.selectorCard]}>
            <Text style={styles.sectionTitle}>Select Delivery Agent</Text>
            
            {employees.length === 0 ? (
              <Text style={styles.storeInfo}>No delivery partners are currently registered.</Text>
            ) : (
              <View style={styles.driverList}>
                {employees.map((emp) => (
                  <TouchableOpacity
                    key={emp._id}
                    style={[
                      styles.driverOption,
                      selectedEmployeeId === emp._id && styles.driverOptionActive,
                    ]}
                    onPress={() => setSelectedEmployeeId(emp._id)}
                  >
                    <Text style={[styles.driverOptionText, selectedEmployeeId === emp._id && styles.driverOptionTextActive]}>
                      👤 {emp.name} ({emp.phone})
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}

            <View style={styles.pickerActions}>
              <TouchableOpacity style={styles.cancelPickerBtn} onPress={() => setShowDriverSelector(false)}>
                <Text style={styles.cancelPickerText}>Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity style={styles.confirmPickerBtn} onPress={handleAssignEmployee}>
                <Text style={styles.confirmPickerText}>Assign Driver</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* OPERATIONAL BUTTON CONTROLS */}
        <View style={styles.actionsContainer}>
          {actionLoading ? (
            <ActivityIndicator size="small" color={COLORS.primary} style={{ marginVertical: 20 }} />
          ) : (
            <>
              {order.status === 'PENDING' && (
                <TouchableOpacity style={[styles.actionBtn, styles.confirmBtn]} onPress={handleConfirm}>
                  <Text style={styles.actionBtnText}>✅ Confirm Order</Text>
                </TouchableOpacity>
              )}

              {(order.status === 'CONFIRMED' || order.status === 'PENDING') && (
                <TouchableOpacity style={[styles.actionBtn, styles.dispatchBtn]} onPress={handleDispatch}>
                  <Text style={styles.actionBtnText}>📦 Dispatch Order (Deduct Stock)</Text>
                </TouchableOpacity>
              )}

              {order.status === 'DISPATCHED' && !showDriverSelector && (
                <TouchableOpacity style={[styles.actionBtn, styles.assignBtn]} onPress={() => setShowDriverSelector(true)}>
                  <Text style={styles.actionBtnText}>🚚 Assign Delivery Partner</Text>
                </TouchableOpacity>
              )}

              {order.status !== 'DELIVERED' && order.status !== 'CANCELLED' && (
                <TouchableOpacity style={[styles.actionBtn, styles.cancelBtn]} onPress={handleCancelOrder}>
                  <Text style={styles.cancelBtnText}>⚠️ Cancel Order</Text>
                </TouchableOpacity>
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
  card: {
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
    borderWidth: 1.5,
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
  },
  orderSummaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orderLabel: {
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
    letterSpacing: 0.5,
  },
  dateLabel: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 8,
  },
  sectionTitle: {
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 12,
    letterSpacing: 0.2,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  itemMain: {
    flex: 1,
    paddingRight: 16,
  },
  itemName: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '600',
  },
  itemSub: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  itemPrice: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 12,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalLabel: {
    color: COLORS.textSecondary,
    fontSize: 14,
    fontWeight: '600',
  },
  totalValue: {
    color: COLORS.secondary,
    fontSize: 20,
    fontWeight: '800',
  },
  storeName: {
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 4,
  },
  storeInfo: {
    color: COLORS.textSecondary,
    fontSize: 13,
    marginTop: 2,
  },
  storeAddress: {
    color: COLORS.textPrimary,
    fontSize: 13,
    marginTop: 6,
    fontWeight: '500',
  },
  coordinateLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    marginTop: 6,
  },
  timelineItem: {
    color: COLORS.textSecondary,
    fontSize: 13,
    paddingVertical: 4,
  },
  liveTrackBtn: {
    backgroundColor: 'rgba(6, 182, 212, 0.12)',
    borderColor: COLORS.secondary,
    borderWidth: 1.5,
    borderRadius: 12,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
  },
  liveTrackText: {
    color: COLORS.secondary,
    fontSize: 13,
    fontWeight: '700',
  },
  actionsContainer: {
    marginTop: 8,
  },
  actionBtn: {
    height: 52,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 6,
  },
  actionBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  confirmBtn: {
    backgroundColor: COLORS.confirmed,
  },
  dispatchBtn: {
    backgroundColor: COLORS.primary,
  },
  assignBtn: {
    backgroundColor: COLORS.secondary,
  },
  cancelBtn: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: COLORS.accent,
  },
  cancelBtnText: {
    color: COLORS.accent,
    fontSize: 14,
    fontWeight: '700',
  },
  selectorCard: {
    borderColor: COLORS.secondary,
    borderWidth: 1.5,
  },
  driverList: {
    marginVertical: 10,
  },
  driverOption: {
    padding: 12,
    borderRadius: 10,
    backgroundColor: COLORS.border,
    marginVertical: 4,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  driverOptionActive: {
    backgroundColor: 'rgba(6, 182, 212, 0.15)',
    borderColor: COLORS.secondary,
  },
  driverOptionText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  driverOptionTextActive: {
    color: COLORS.secondary,
    fontWeight: '700',
  },
  pickerActions: {
    flexDirection: 'row',
    marginTop: 12,
  },
  cancelPickerBtn: {
    flex: 1,
    height: 40,
    backgroundColor: COLORS.border,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 6,
  },
  cancelPickerText: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  confirmPickerBtn: {
    flex: 2,
    height: 40,
    backgroundColor: COLORS.secondary,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 6,
  },
  confirmPickerText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  loader: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default OrderDetailsScreen;
