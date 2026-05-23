import React from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity } from 'react-native';
import { COLORS } from '../utils/constants';
import CustomButton from './CustomButton';

const MedicineCard = ({ medicine, role, onActionPress, onAddToCart }) => {
  const isOutOfStock = medicine.stockQuantity <= 0;
  const isLowStock = medicine.stockQuantity > 0 && medicine.stockQuantity < 10;

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.titleContainer}>
          <Text style={styles.name}>{medicine.name}</Text>
          <Text style={styles.company}>{medicine.companyName}</Text>
        </View>
        <View style={styles.categoryBadge}>
          <Text style={styles.categoryText}>{medicine.category}</Text>
        </View>
      </View>

      <View style={styles.divider} />

      <View style={styles.details}>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Form Unit:</Text>
          <Text style={styles.detailValue}>{medicine.unit.toUpperCase()}</Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Batch / Exp:</Text>
          <Text style={styles.detailValue}>
            {medicine.batchNumber} | {new Date(medicine.expiryDate).toLocaleDateString(undefined, { month: '2-digit', year: '2-digit' })}
          </Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Stock:</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text
              style={[
                styles.detailValue,
                isOutOfStock && styles.outText,
                isLowStock && styles.lowText,
              ]}
            >
              {medicine.stockQuantity} {medicine.unit}s
            </Text>
            {isOutOfStock && <Text style={styles.alertIcon}> ⚠️ Out</Text>}
            {isLowStock && <Text style={styles.alertIcon}> ⚠️ Low</Text>}
          </View>
        </View>
      </View>

      <View style={styles.footer}>
        <Text style={styles.price}>${medicine.price.toFixed(2)}</Text>
        
        <View style={styles.actionContainer}>
          {role === 'ADMIN' ? (
            <TouchableOpacity
              onPress={() => onActionPress(medicine)}
              style={styles.adminEditBtn}
              activeOpacity={0.7}
            >
              <Text style={styles.adminEditBtnText}>✏️ Edit Stock</Text>
            </TouchableOpacity>
          ) : (
            <CustomButton
              title={isOutOfStock ? 'Sold Out' : 'Add to Cart'}
              onPress={() => onAddToCart(medicine)}
              disabled={isOutOfStock}
              variant={isOutOfStock ? 'outline' : 'secondary'}
              style={styles.cartButton}
              textStyle={{ fontSize: 13 }}
            />
          )}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 16,
    marginVertical: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  titleContainer: {
    flex: 1,
    paddingRight: 8,
  },
  name: {
    color: COLORS.textPrimary,
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  company: {
    color: COLORS.textSecondary,
    fontSize: 13,
    marginTop: 2,
  },
  categoryBadge: {
    backgroundColor: 'rgba(99, 102, 241, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(99, 102, 241, 0.3)',
  },
  categoryText: {
    color: COLORS.primaryLight,
    fontSize: 11,
    fontWeight: '700',
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 12,
  },
  details: {
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 3,
  },
  detailLabel: {
    color: COLORS.textMuted,
    fontSize: 13,
  },
  detailValue: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '500',
  },
  outText: {
    color: COLORS.accent,
    fontWeight: '700',
  },
  lowText: {
    color: COLORS.pending,
    fontWeight: '700',
  },
  alertIcon: {
    fontSize: 11,
    fontWeight: 'bold',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  price: {
    color: COLORS.secondary,
    fontSize: 20,
    fontWeight: '800',
  },
  actionContainer: {
    width: '50%',
  },
  cartButton: {
    height: 38,
    marginVertical: 0,
  },
  adminEditBtn: {
    backgroundColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.glassBorder,
  },
  adminEditBtnText: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '600',
  },
});

export default MedicineCard;
