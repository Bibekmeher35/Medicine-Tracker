import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { COLORS } from '../utils/constants';

const OrderCard = ({ order, role, onPress }) => {
  const getStatusStyle = (status) => {
    switch (status) {
      case 'PENDING':
        return { bg: 'rgba(234, 179, 8, 0.15)', text: COLORS.pending, border: 'rgba(234, 179, 8, 0.3)' };
      case 'CONFIRMED':
        return { bg: 'rgba(59, 130, 246, 0.15)', text: COLORS.confirmed, border: 'rgba(59, 130, 246, 0.3)' };
      case 'DISPATCHED':
        return { bg: 'rgba(139, 92, 246, 0.15)', text: COLORS.dispatched, border: 'rgba(139, 92, 246, 0.3)' };
      case 'OUT_FOR_DELIVERY':
        return { bg: 'rgba(6, 182, 212, 0.15)', text: COLORS.delivering, border: 'rgba(6, 182, 212, 0.3)' };
      case 'DELIVERED':
        return { bg: 'rgba(16, 185, 129, 0.15)', text: COLORS.success, border: 'rgba(16, 185, 129, 0.3)' };
      case 'CANCELLED':
      default:
        return { bg: 'rgba(239, 68, 68, 0.15)', text: COLORS.danger, border: 'rgba(239, 68, 68, 0.3)' };
    }
  };

  const statusColors = getStatusStyle(order.status);
  const formattedDate = new Date(order.createdAt).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const totalItems = order.medicines.reduce((acc, m) => acc + m.quantity, 0);

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={() => onPress(order)}
      style={styles.card}
    >
      <View style={styles.header}>
        <View>
          <Text style={styles.orderNumber}>{order.orderNumber || 'MED-NEW-ORDER'}</Text>
          <Text style={styles.date}>{formattedDate}</Text>
        </View>
        
        <View
          style={[
            styles.badge,
            { backgroundColor: statusColors.bg, borderColor: statusColors.border },
          ]}
        >
          <Text style={[styles.badgeText, { color: statusColors.text }]}>
            {order.status.replace(/_/g, ' ')}
          </Text>
        </View>
      </View>

      <View style={styles.divider} />

      <View style={styles.body}>
        <Text style={styles.itemsSummary} numberOfLines={1}>
          {order.medicines.map((m) => `${m.quantity}x ${m.name}`).join(', ')}
        </Text>
        
        <View style={styles.detailRow}>
          <Text style={styles.label}>Total Items:</Text>
          <Text style={styles.value}>{totalItems} units</Text>
        </View>

        {role === 'ADMIN' && order.storeUserId && (
          <View style={styles.detailRow}>
            <Text style={styles.label}>Customer:</Text>
            <Text style={styles.value}>{order.storeUserId.name}</Text>
          </View>
        )}

        {order.assignedEmployeeId && (
          <View style={styles.detailRow}>
            <Text style={styles.label}>Assigned Agent:</Text>
            <Text style={styles.value}>{order.assignedEmployeeId.name || 'Agent'}</Text>
          </View>
        )}
      </View>

      <View style={styles.footer}>
        <Text style={styles.totalAmount}>${order.totalAmount.toFixed(2)}</Text>
        
        <View style={styles.actionBtn}>
          <Text style={styles.actionBtnText}>View Details ➡️</Text>
        </View>
      </View>
    </TouchableOpacity>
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
    alignItems: 'center',
  },
  orderNumber: {
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  date: {
    color: COLORS.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 12,
  },
  body: {
    marginBottom: 12,
  },
  itemsSummary: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  label: {
    color: COLORS.textSecondary,
    fontSize: 13,
  },
  value: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '500',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  totalAmount: {
    color: COLORS.secondary,
    fontSize: 18,
    fontWeight: '800',
  },
  actionBtn: {
    paddingVertical: 4,
  },
  actionBtnText: {
    color: COLORS.primaryLight,
    fontSize: 13,
    fontWeight: '600',
  },
});

export default OrderCard;
