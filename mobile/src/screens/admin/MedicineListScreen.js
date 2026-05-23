import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TextInput, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import axiosInstance from '../../api/axiosInstance';
import { API_ROUTES, COLORS, MEDICINE_CATEGORIES } from '../../utils/constants';
import MedicineCard from '../../components/MedicineCard';

const MedicineListScreen = ({ navigation, route }) => {
  const filterLowStock = route.params?.filterLowStock || false;

  const [medicines, setMedicines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [showOnlyLowStock, setShowOnlyLowStock] = useState(filterLowStock);

  const fetchMedicines = async () => {
    try {
      setLoading(true);
      const params = {};
      if (showOnlyLowStock) {
        params.lowStock = 'true';
      }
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
      console.error('[Medicine List Loading Error]:', e.message);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchMedicines();
    }, [search, selectedCategory, showOnlyLowStock])
  );

  const handleCardEditPress = (med) => {
    navigation.navigate('AddEditMedicine', { medicine: med });
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Inventory Manager</Text>
        <Text style={styles.subtitle}>MANAGE MEDICINE STOCK & PRICING</Text>
      </View>

      <View style={styles.searchBarContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="🔍 Search medicine or brand..."
          placeholderTextColor={COLORS.textMuted}
          value={search}
          onChangeText={setSearch}
        />
      </View>

      {/* Category Selection Tabs */}
      <View style={styles.categoryContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryScroll}>
          <TouchableOpacity
            style={[styles.categoryTab, !selectedCategory && styles.activeTab]}
            onPress={() => setSelectedCategory(null)}
          >
            <Text style={[styles.categoryTabText, !selectedCategory && styles.activeTabText]}>
              All Drugs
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

      {/* Low Stock Toggle Badge */}
      <View style={styles.filterBar}>
        <TouchableOpacity
          style={[styles.lowStockToggle, showOnlyLowStock && styles.lowStockToggleActive]}
          onPress={() => setShowOnlyLowStock(!showOnlyLowStock)}
          activeOpacity={0.8}
        >
          <Text style={[styles.lowStockToggleText, showOnlyLowStock && styles.lowStockToggleTextActive]}>
            ⚠️ {showOnlyLowStock ? 'Showing Low Stock Only' : 'Filter Low Stock (< 10 units)'}
          </Text>
        </TouchableOpacity>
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
              role="ADMIN"
              onActionPress={handleCardEditPress}
            />
          )}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyIcon}>🔍</Text>
              <Text style={styles.emptyTitle}>No Medicines Found</Text>
              <Text style={styles.emptyDesc}>Try modifying your filters, search keyword or add a new drug.</Text>
            </View>
          }
        />
      )}

      {/* Floating Add Button */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('AddEditMedicine')}
        activeOpacity={0.85}
      >
        <Text style={styles.fabIcon}>➕</Text>
      </TouchableOpacity>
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
  filterBar: {
    paddingHorizontal: 20,
    marginBottom: 8,
  },
  lowStockToggle: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  lowStockToggleActive: {
    backgroundColor: 'rgba(244, 63, 94, 0.12)',
    borderColor: COLORS.accent,
  },
  lowStockToggleText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  lowStockToggleTextActive: {
    color: COLORS.accent,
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
    marginTop: 60,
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
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    backgroundColor: COLORS.primary,
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 5,
  },
  fabIcon: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: 'bold',
  },
});

export default MedicineListScreen;
