import React from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert } from 'react-native';
import { useCart } from '../../context/CartContext';
import { COLORS } from '../../utils/constants';
import axiosInstance from '../../api/axiosInstance';
import { API_ROUTES } from '../../utils/constants';

const CartScreen = ({ navigation }) => {
  const { cartItems, updateQuantity, removeFromCart, cartTotal, clearCart } = useCart();

  const handleQtyChange = async (item, delta) => {
    try {
      // 1. Fetch live stock level from API to double check in real-time
      const res = await axiosInstance.get(API_ROUTES.MEDICINES.DETAIL(item.medicineId));
      if (res.data.success) {
        const liveMed = res.data.data;
        const newQty = item.quantity + delta;
        updateQuantity(item.medicineId, newQty, liveMed.stockQuantity);
      }
    } catch (err) {
      Alert.alert('Stock Constraint', err.message);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backBtnText}>⬅️ Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Your Shopping Cart</Text>
        
        {cartItems.length > 0 && (
          <TouchableOpacity onPress={clearCart} style={styles.clearBtn}>
            <Text style={styles.clearBtnText}>Clear All</Text>
          </TouchableOpacity>
        )}
      </View>

      {cartItems.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>🛒</Text>
          <Text style={styles.emptyTitle}>Your Cart is Empty</Text>
          <Text style={styles.emptyDesc}>
            Go back to the catalog and select medicines to order for your store pharmacy.
          </Text>
          <TouchableOpacity
            style={styles.browseBtn}
            onPress={() => navigation.navigate('Catalog')}
          >
            <Text style={styles.browseBtnText}>Browse Medicines</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <FlatList
            data={cartItems}
            keyExtractor={(item) => item.medicineId}
            renderItem={({ item }) => (
              <View style={styles.cartCard}>
                <View style={styles.cardHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.itemName}>{item.name}</Text>
                    <Text style={styles.itemUnit}>{item.unit.toUpperCase()} FORM</Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => removeFromCart(item.medicineId)}
                    style={styles.removeBtn}
                  >
                    <Text style={styles.removeText}>🗑️</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.cardFooter}>
                  <Text style={styles.itemPrice}>${item.price.toFixed(2)} / unit</Text>
                  
                  <View style={styles.qtyContainer}>
                    <TouchableOpacity
                      onPress={() => handleQtyChange(item, -1)}
                      style={styles.qtyBtn}
                    >
                      <Text style={styles.qtyBtnText}>-</Text>
                    </TouchableOpacity>
                    
                    <Text style={styles.qtyVal}>{item.quantity}</Text>
                    
                    <TouchableOpacity
                      onPress={() => handleQtyChange(item, 1)}
                      style={styles.qtyBtn}
                    >
                      <Text style={styles.qtyBtnText}>+</Text>
                    </TouchableOpacity>
                  </View>

                  <Text style={styles.itemTotal}>${item.totalPrice.toFixed(2)}</Text>
                </View>
              </View>
            )}
            contentContainerStyle={styles.listContent}
          />

          <View style={styles.footerHub}>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Grand Total (Wholesale Value):</Text>
              <Text style={styles.totalValue}>${cartTotal.toFixed(2)}</Text>
            </View>

            <TouchableOpacity
              style={styles.checkoutBtn}
              onPress={() => navigation.navigate('PlaceOrder')}
              activeOpacity={0.8}
            >
              <Text style={styles.checkoutBtnText}>🚚 Proceed to Shipping & Location Lock</Text>
            </TouchableOpacity>
          </View>
        </>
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
  clearBtn: {
    paddingHorizontal: 8,
  },
  clearBtnText: {
    color: COLORS.accent,
    fontSize: 13,
    fontWeight: '700',
  },
  listContent: {
    padding: 20,
    paddingBottom: 40,
  },
  cartCard: {
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
    borderWidth: 1.5,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  itemName: {
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  itemUnit: {
    color: COLORS.textSecondary,
    fontSize: 10,
    fontWeight: '800',
    marginTop: 2,
    letterSpacing: 0.5,
  },
  removeBtn: {
    padding: 4,
  },
  removeText: {
    fontSize: 16,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 12,
  },
  itemPrice: {
    color: COLORS.textMuted,
    fontSize: 12,
  },
  qtyContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.border,
    borderRadius: 8,
    padding: 2,
  },
  qtyBtn: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyBtnText: {
    color: COLORS.textPrimary,
    fontSize: 18,
    fontWeight: 'bold',
  },
  qtyVal: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '800',
    paddingHorizontal: 12,
  },
  itemTotal: {
    color: COLORS.secondary,
    fontSize: 16,
    fontWeight: '800',
  },
  footerHub: {
    backgroundColor: COLORS.surface,
    borderTopWidth: 1.5,
    borderTopColor: COLORS.border,
    padding: 20,
    paddingBottom: 32,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  totalLabel: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  totalValue: {
    color: COLORS.secondary,
    fontSize: 22,
    fontWeight: '900',
  },
  checkoutBtn: {
    backgroundColor: COLORS.primary,
    height: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
  },
  checkoutBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyTitle: {
    color: COLORS.textPrimary,
    fontSize: 18,
    fontWeight: '700',
  },
  emptyDesc: {
    color: COLORS.textSecondary,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
    marginBottom: 24,
  },
  browseBtn: {
    backgroundColor: COLORS.border,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.glassBorder,
  },
  browseBtnText: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
});

export default CartScreen;
