import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TextInput, ScrollView, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import axiosInstance from '../../api/axiosInstance';
import { API_ROUTES, COLORS, MEDICINE_CATEGORIES } from '../../utils/constants';
import { useCart } from '../../context/CartContext';
import MedicineCard from '../../components/MedicineCard';

const MedicineCatalogScreen = ({ navigation }) => {
  const [medicines, setMedicines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(null);

  const { addToCart, totalItemsCount, cartTotal } = useCart();

  const fetchAvailableMedicines = async () => {
    try {
      const params = {};
      if (selectedCategory) {
        params.category = selectedCategory;
      }
      if (search) {
        params.search = search;
      }

      const res = await axiosInstance.get(API_ROUTES.MEDICINES.BASE, { params });
      if (res.data.success) {
        setMedicines(res.data.data);
      }
    } catch (e) {
      console.error('[Store Catalog Load Failed]', e.message);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchAvailableMedicines();
    }, [search, selectedCategory])
  );

  const handleAddToCart = (med) => {
    try {
      addToCart(med, 1);
      Alert.alert('Added', `${med.name} added to your cart.`);
    } catch (err) {
      Alert.alert('Cart Limit', err.message);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Medicine Shop</Text>
        <Text style={styles.subtitle}>WHOLESALE PRODUCT CATALOG</Text>
      </View>

      <View style={styles.searchBarContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="🔍 Search medicines..."
          placeholderTextColor={COLORS.textMuted}
          value={search}
          onChangeText={setSearch}
        />
      </View>

      {/* Category selector horizontal scroll */}
      <View style={styles.categoryContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryScroll}>
          <TouchableOpacity
            style={[styles.categoryTab, !selectedCategory && styles.activeTab]}
            onPress={() => setSelectedCategory(null)}
          >
            <Text style={[styles.categoryTabText, !selectedCategory && styles.activeTabText]}>
              All Categories
            </Text>
          </TouchableOpacity>
          {MEDICINE_CATEGORIES.map((cat) => (
            <TouchableOpacity
              key={cat}
              style={[styles.categoryTab, selectedCategory === cat && styles.activeTab]}
              onPress={() => setSelectedCategory(cat)}
            >
              <Text style={[styles.categoryTabText, selectedCategory === cat && styles.activeTabText]}>
                {cat}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {loading ? (
        <View style={styles.loader}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          data={medicines}
          keyExtractor={(item) => item._id}
          renderItem={({ item }) => (
            <MedicineCard
              medicine={item}
              role="STORE"
              onAddToCart={handleAddToCart}
            />
          )}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyIcon}>💊</Text>
              <Text style={styles.emptyTitle}>No Medicines Available</Text>
              <Text style={styles.emptyDesc}>
                There are no medicines matching your search criteria currently in stock. Check back later!
              </Text>
            </View>
          }
        />
      )}

      {/* Sticky Cart Floating Hub */}
      {totalItemsCount > 0 && (
        <TouchableOpacity
          style={styles.cartFloatingHub}
          onPress={() => navigation.navigate('Cart')}
          activeOpacity={0.9}
        >
          <View style={styles.cartBadge}>
            <Text style={styles.cartBadgeText}>{totalItemsCount}</Text>
          </View>
          <Text style={styles.cartHubLabel}>🛒 View Cart Checkout</Text>
          <Text style={styles.cartHubTotal}>${cartTotal.toFixed(2)}</Text>
        </TouchableOpacity>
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
    color: COLORS.primaryLight,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.5,
    marginTop: 4,
  },
  searchBarContainer: {
    paddingHorizontal: 20,
    marginTop: 16,
    marginBottom: 8,
  },
  searchInput: {
    backgroundColor: COLORS.surfaceCard,
    borderColor: COLORS.border,
    borderWidth: 1.5,
    borderRadius: 12,
    color: COLORS.textPrimary,
    paddingHorizontal: 16,
    height: 48,
    fontSize: 14,
  },
  categoryContainer: {
    height: 48,
    marginBottom: 8,
  },
  categoryScroll: {
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  categoryTab: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    marginHorizontal: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  activeTab: {
    backgroundColor: 'rgba(99, 102, 241, 0.15)',
    borderColor: COLORS.primary,
  },
  categoryTabText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  activeTabText: {
    color: COLORS.primaryLight,
    fontWeight: '700',
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 100,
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
  cartFloatingHub: {
    position: 'absolute',
    bottom: 24,
    left: 20,
    right: 20,
    backgroundColor: COLORS.primary,
    height: 56,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 8,
  },
  cartBadge: {
    backgroundColor: '#FFFFFF',
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartBadgeText: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '800',
  },
  cartHubLabel: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
    flex: 1,
    textAlign: 'left',
    marginLeft: 12,
  },
  cartHubTotal: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
});

export default MedicineCatalogScreen;
