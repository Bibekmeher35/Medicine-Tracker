import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, KeyboardAvoidingView, Platform, TouchableOpacity, ActivityIndicator } from 'react-native';
import * as Location from 'expo-location';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import axiosInstance from '../../api/axiosInstance';
import { API_ROUTES, COLORS } from '../../utils/constants';
import CustomInput from '../../components/CustomInput';
import CustomButton from '../../components/CustomButton';

const PlaceOrderScreen = ({ navigation }) => {
  const { cartItems, cartTotal, clearCart } = useCart();
  const { user } = useAuth();

  const [deliveryAddress, setDeliveryAddress] = useState(user?.address || '');
  const [storeLocation, setStoreLocation] = useState(null);
  
  const [locLoading, setLocLoading] = useState(false);
  const [orderLoading, setOrderLoading] = useState(false);

  // Auto lock location on screen focus
  useEffect(() => {
    handleLockStoreLocation();
  }, []);

  const handleLockStoreLocation = async () => {
    setLocLoading(true);
    try {
      // 1. Request GPS permissions
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Location Denied',
          'GPS permissions are required to lock your storefront destination coordinates for the delivery partner.'
        );
        return;
      }

      // 2. Fetch high-precision coordinate locks
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      setStoreLocation({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      });
    } catch (e) {
      Alert.alert('GPS Lock Failed', 'Unable to retrieve precise storefront coordinates: ' + e.message);
    } finally {
      setLocLoading(false);
    }
  };

  const handlePlaceOrder = async () => {
    if (!deliveryAddress.trim()) {
      Alert.alert('Required', 'Please enter a valid shipping address for your pharmacy.');
      return;
    }

    if (!storeLocation) {
      Alert.alert(
        'GPS Lock Missing',
        'Storefront coordinates are required. Please click "Lock Location Coordinates" to lock your GPS node first.'
      );
      return;
    }

    setOrderLoading(true);
    
    // Structure order medicines payload
    const medicinesPayload = cartItems.map((item) => ({
      medicineId: item.medicineId,
      name: item.name,
      quantity: item.quantity,
    }));

    try {
      const res = await axiosInstance.post(API_ROUTES.ORDERS.BASE, {
        medicines: medicinesPayload,
        deliveryAddress: deliveryAddress.trim(),
        storeLocation: storeLocation,
      });

      if (res.data.success) {
        Alert.alert(
          'Procured!',
          `Your order has been placed in PENDING status. Order Number: ${res.data.data.orderNumber}`
        );
        clearCart();
        navigation.navigate('MyOrders');
      }
    } catch (err) {
      Alert.alert('Procurement Failed', err.message);
    } finally {
      setOrderLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backBtnText}>⬅️ Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Secure Procurement</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
        {/* Cart Pricing Summary */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Procurement Bill Summary</Text>
          <View style={styles.summaryBox}>
            <Text style={styles.itemCount}>{cartItems.length} Products Selected</Text>
            <Text style={styles.pricingTotal}>Total: ${cartTotal.toFixed(2)}</Text>
          </View>
        </View>

        {/* Shipping Form */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Shipping / Delivery Address</Text>
          <CustomInput
            value={deliveryAddress}
            onChangeText={setDeliveryAddress}
            placeholder="Apothecary Pharmacy, 742 Evergreen Terrace..."
            icon="📍"
            multiline
            numberOfLines={2}
            style={{ height: 60 }}
          />
        </View>

        {/* GPS Location Lock Card */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Storefront Destination Coordinates</Text>
          <Text style={styles.desc}>
            Delivery partners require a GPS coordinate lock to navigate precisely to your warehouse dock or storefront pharmacy.
          </Text>

          {locLoading ? (
            <ActivityIndicator size="small" color={COLORS.secondary} style={{ marginVertical: 12 }} />
          ) : storeLocation ? (
            <View style={styles.gpsSuccessBox}>
              <Text style={styles.gpsStatusText}>🛰️ DESTINATION COORDINATES SECURED</Text>
              <Text style={styles.gpsCoordsText}>
                Lat: {storeLocation.latitude.toFixed(5)} | Lng: {storeLocation.longitude.toFixed(5)}
              </Text>
            </View>
          ) : (
            <Text style={styles.gpsWarningText}>⚠️ GPS destination lock is currently missing.</Text>
          )}

          <TouchableOpacity
            style={styles.gpsLockBtn}
            onPress={handleLockStoreLocation}
            activeOpacity={0.8}
          >
            <Text style={styles.gpsLockText}>🔄 Re-acquire GPS Coordinates</Text>
          </TouchableOpacity>
        </View>

        {/* Final Order Placement button */}
        <View style={styles.actionContainer}>
          <CustomButton
            title="🔒 Place Purchase Order"
            onPress={handlePlaceOrder}
            loading={orderLoading}
            variant="primary"
          />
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
  sectionTitle: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 12,
    letterSpacing: 0.2,
  },
  summaryBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  itemCount: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  pricingTotal: {
    color: COLORS.secondary,
    fontSize: 18,
    fontWeight: '800',
  },
  desc: {
    color: COLORS.textSecondary,
    fontSize: 12.5,
    lineHeight: 18,
    marginBottom: 14,
  },
  gpsSuccessBox: {
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
    borderWidth: 1.5,
    borderColor: COLORS.success,
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    marginBottom: 14,
  },
  gpsStatusText: {
    color: COLORS.success,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  gpsCoordsText: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '700',
    marginTop: 4,
  },
  gpsWarningText: {
    color: COLORS.accent,
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
    marginVertical: 10,
  },
  gpsLockBtn: {
    backgroundColor: COLORS.border,
    borderColor: COLORS.glassBorder,
    borderWidth: 1,
    borderRadius: 12,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gpsLockText: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  actionContainer: {
    marginTop: 10,
  },
});

export default PlaceOrderScreen;
