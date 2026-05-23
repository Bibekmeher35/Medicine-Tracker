import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, KeyboardAvoidingView, Platform, TouchableOpacity } from 'react-native';
import axiosInstance from '../../api/axiosInstance';
import { API_ROUTES, COLORS, MEDICINE_CATEGORIES, MEDICINE_UNITS } from '../../utils/constants';
import CustomInput from '../../components/CustomInput';
import CustomButton from '../../components/CustomButton';

const AddEditMedicineScreen = ({ navigation, route }) => {
  const medicineToEdit = route.params?.medicine || null;
  const isEditing = !!medicineToEdit;

  // Form Fields
  const [name, setName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [category, setCategory] = useState(MEDICINE_CATEGORIES[0]);
  const [description, setDescription] = useState('');
  const [batchNumber, setBatchNumber] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [price, setPrice] = useState('');
  const [stockQuantity, setStockQuantity] = useState('');
  const [unit, setUnit] = useState('strip');
  const [imageUrl, setImageUrl] = useState('');

  // Stock Adjustment Fields (Edit mode)
  const [adjustQty, setAdjustQty] = useState('');
  const [adjustType, setAdjustType] = useState('IN'); // 'IN' or 'OUT'
  const [adjustReason, setAdjustReason] = useState('MANUAL_UPDATE');

  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  // Prefill in edit mode
  useEffect(() => {
    if (isEditing && medicineToEdit) {
      setName(medicineToEdit.name);
      setCompanyName(medicineToEdit.companyName);
      setCategory(medicineToEdit.category);
      setDescription(medicineToEdit.description || '');
      setBatchNumber(medicineToEdit.batchNumber);
      
      // Format date for text field (YYYY-MM-DD)
      const expDateObj = new Date(medicineToEdit.expiryDate);
      const formattedDate = expDateObj.toISOString().split('T')[0];
      setExpiryDate(formattedDate);

      setPrice(medicineToEdit.price.toString());
      setStockQuantity(medicineToEdit.stockQuantity.toString());
      setUnit(medicineToEdit.unit);
      setImageUrl(medicineToEdit.imageUrl || '');
    }
  }, [isEditing, medicineToEdit]);

  const validateForm = () => {
    const errs = {};
    if (!name.trim()) errs.name = 'Medicine name is required';
    if (!companyName.trim()) errs.companyName = 'Manufacturing company is required';
    if (!batchNumber.trim()) errs.batchNumber = 'Batch number is required';
    
    if (!expiryDate.trim()) {
      errs.expiryDate = 'Expiry date is required';
    } else if (isNaN(Date.parse(expiryDate))) {
      errs.expiryDate = 'Enter a valid date (YYYY-MM-DD)';
    }

    if (!price.trim() || isNaN(price) || Number(price) < 0) {
      errs.price = 'Enter a valid price (e.g. 12.50)';
    }

    if (!isEditing) {
      if (!stockQuantity.trim() || isNaN(stockQuantity) || Number(stockQuantity) < 0) {
        errs.stockQuantity = 'Enter a starting stock quantity';
      }
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = async () => {
    if (!validateForm()) return;
    setLoading(true);

    const payload = {
      name: name.trim(),
      companyName: companyName.trim(),
      category,
      description: description.trim(),
      batchNumber: batchNumber.trim(),
      expiryDate: new Date(expiryDate),
      price: Number(price),
      unit,
      imageUrl: imageUrl.trim(),
    };

    if (!isEditing) {
      payload.stockQuantity = Number(stockQuantity);
    }

    try {
      if (isEditing) {
        // Update general details
        const res = await axiosInstance.put(API_ROUTES.MEDICINES.DETAIL(medicineToEdit._id), payload);
        if (res.data.success) {
          Alert.alert('Success', 'Medicine details updated successfully.');
          navigation.goBack();
        }
      } else {
        // Create new entry
        const res = await axiosInstance.post(API_ROUTES.MEDICINES.BASE, payload);
        if (res.data.success) {
          Alert.alert('Success', 'New medicine registered successfully.');
          navigation.goBack();
        }
      }
    } catch (e) {
      Alert.alert('Save Failed', e.message);
    } finally {
      setLoading(false);
    }
  };

  // Process a manual stock adjustment
  const handleStockAdjustment = async () => {
    if (!adjustQty.trim() || isNaN(adjustQty) || Number(adjustQty) <= 0) {
      Alert.alert('Invalid Input', 'Please enter a valid positive adjustment quantity.');
      return;
    }
    
    if (adjustType === 'OUT' && Number(adjustQty) > medicineToEdit.stockQuantity) {
      Alert.alert('Warning', `Insufficient stock. Cannot subtract ${adjustQty} from ${medicineToEdit.stockQuantity} remaining.`);
      return;
    }

    setLoading(true);
    try {
      const res = await axiosInstance.patch(API_ROUTES.MEDICINES.STOCK(medicineToEdit._id), {
        quantity: Number(adjustQty),
        type: adjustType,
        reason: adjustReason,
      });

      if (res.data.success) {
        Alert.alert('Success', `Stock adjusted. New stock level: ${res.data.data.stockQuantity} units.`);
        setStockQuantity(res.data.data.stockQuantity.toString());
        setAdjustQty('');
      }
    } catch (e) {
      Alert.alert('Adjustment Failed', e.message);
    } finally {
      setLoading(false);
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
        <Text style={styles.title}>{isEditing ? 'Modify Medicine' : 'Register Medicine'}</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
        
        {/* MANUAL STOCK ADJUSTMENT FOR EDIT MODE */}
        {isEditing && (
          <View style={styles.stockAdjustmentCard}>
            <Text style={styles.sectionTitle}>⚙️ Manual Stock Adjustment</Text>
            <Text style={styles.stockSub}>
              Current inventory levels: <Text style={{ color: COLORS.secondary, fontWeight: 'bold' }}>{stockQuantity} {unit}s</Text>
            </Text>

            <View style={styles.adjustRow}>
              <View style={styles.adjustSelector}>
                <TouchableOpacity
                  style={[styles.adjustBtn, adjustType === 'IN' && styles.adjustActiveIn]}
                  onPress={() => {
                    setAdjustType('IN');
                    setAdjustReason('STOCK_ADDED');
                  }}
                >
                  <Text style={[styles.adjustBtnText, adjustType === 'IN' && styles.adjustTextActive]}>
                    📈 ADD (IN)
                  </Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  style={[styles.adjustBtn, adjustType === 'OUT' && styles.adjustActiveOut]}
                  onPress={() => {
                    setAdjustType('OUT');
                    setAdjustReason('MANUAL_UPDATE');
                  }}
                >
                  <Text style={[styles.adjustBtnText, adjustType === 'OUT' && styles.adjustTextActive]}>
                    📉 SUBTRACT (OUT)
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            <CustomInput
              label="Adjustment Quantity"
              value={adjustQty}
              onChangeText={setAdjustQty}
              placeholder="e.g. 50"
              keyboardType="number-pad"
              icon="⚖️"
            />

            <View style={styles.reasonRow}>
              <Text style={styles.reasonLabel}>Audit Reason:</Text>
              <View style={styles.reasonsList}>
                <TouchableOpacity
                  style={[styles.reasonChip, adjustReason === 'STOCK_ADDED' && styles.reasonChipActive]}
                  onPress={() => setAdjustReason('STOCK_ADDED')}
                >
                  <Text style={[styles.reasonChipText, adjustReason === 'STOCK_ADDED' && styles.reasonChipTextActive]}>
                    Stock Added
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.reasonChip, adjustReason === 'MANUAL_UPDATE' && styles.reasonChipActive]}
                  onPress={() => setAdjustReason('MANUAL_UPDATE')}
                >
                  <Text style={[styles.reasonChipText, adjustReason === 'MANUAL_UPDATE' && styles.reasonChipTextActive]}>
                    Correction
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            <CustomButton
              title="Apply Stock Change"
              onPress={handleStockAdjustment}
              loading={loading}
              variant="secondary"
              style={{ height: 42, marginTop: 4 }}
            />
          </View>
        )}

        <View style={styles.formCard}>
          <Text style={styles.sectionTitle}>📋 Drug Catalog Parameters</Text>

          <CustomInput
            label="Medicine / Product Name"
            value={name}
            onChangeText={setName}
            placeholder="Paracetamol 650mg"
            icon="💊"
            error={errors.name}
          />

          <CustomInput
            label="Manufacturing Company"
            value={companyName}
            onChangeText={setCompanyName}
            placeholder="GSK Consumer Healthcare"
            icon="🏭"
            error={errors.companyName}
          />

          {/* Category Picker */}
          <Text style={styles.pickerLabel}>Therapeutic Category</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.pickerScroll}>
            {MEDICINE_CATEGORIES.map((cat) => (
              <TouchableOpacity
                key={cat}
                style={[styles.pickerChip, category === cat && styles.pickerChipActive]}
                onPress={() => setCategory(cat)}
              >
                <Text style={[styles.pickerChipText, category === cat && styles.pickerChipTextActive]}>
                  {cat}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Unit Selection */}
          <Text style={[styles.pickerLabel, { marginTop: 12 }]}>Dosing Unit Form</Text>
          <View style={styles.unitSelectorContainer}>
            {MEDICINE_UNITS.map((item) => (
              <TouchableOpacity
                key={item.value}
                style={[styles.unitChip, unit === item.value && styles.unitChipActive]}
                onPress={() => setUnit(item.value)}
              >
                <Text style={[styles.unitChipText, unit === item.value && styles.unitChipTextActive]}>
                  {item.value.toUpperCase()}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <CustomInput
            label="Batch Number"
            value={batchNumber}
            onChangeText={setBatchNumber}
            placeholder="PCT-202605-092"
            icon="🏷️"
            error={errors.batchNumber}
            editable={!isEditing} // batchNumber shouldn't change for inventory integrity
          />

          <CustomInput
            label="Expiry Date (YYYY-MM-DD)"
            value={expiryDate}
            onChangeText={setExpiryDate}
            placeholder="2029-05-15"
            icon="📅"
            error={errors.expiryDate}
          />

          <CustomInput
            label="Unit Wholesales Price ($)"
            value={price}
            onChangeText={setPrice}
            placeholder="3.20"
            keyboardType="numeric"
            icon="💲"
            error={errors.price}
          />

          {!isEditing && (
            <CustomInput
              label="Initial Stock Quantity"
              value={stockQuantity}
              onChangeText={setStockQuantity}
              placeholder="400"
              keyboardType="number-pad"
              icon="📦"
              error={errors.stockQuantity}
            />
          )}

          <CustomInput
            label="Description / Instructions"
            value={description}
            onChangeText={setDescription}
            placeholder="Analgesic and antipyretic..."
            icon="📝"
            multiline
            numberOfLines={3}
            style={{ height: 80 }}
          />

          <CustomButton
            title={isEditing ? 'Save Changes' : 'Register Medicine'}
            onPress={handleSave}
            loading={loading}
            variant="primary"
            style={{ marginTop: 16 }}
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
  stockAdjustmentCard: {
    backgroundColor: 'rgba(99, 102, 241, 0.04)',
    borderColor: 'rgba(99, 102, 241, 0.2)',
    borderWidth: 1.5,
    borderRadius: 20,
    padding: 16,
    marginBottom: 20,
  },
  sectionTitle: {
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 12,
  },
  stockSub: {
    color: COLORS.textSecondary,
    fontSize: 13,
    marginBottom: 16,
  },
  adjustRow: {
    marginBottom: 12,
  },
  adjustSelector: {
    flexDirection: 'row',
    backgroundColor: COLORS.border,
    borderRadius: 10,
    padding: 3,
  },
  adjustBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 8,
  },
  adjustActiveIn: {
    backgroundColor: COLORS.success,
  },
  adjustActiveOut: {
    backgroundColor: COLORS.accent,
  },
  adjustBtnText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  adjustTextActive: {
    color: '#FFFFFF',
  },
  reasonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  reasonLabel: {
    color: COLORS.textSecondary,
    fontSize: 13,
    marginRight: 8,
  },
  reasonsList: {
    flexDirection: 'row',
  },
  reasonChip: {
    backgroundColor: COLORS.border,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    marginHorizontal: 4,
  },
  reasonChipActive: {
    backgroundColor: 'rgba(6, 182, 212, 0.15)',
    borderWidth: 1,
    borderColor: COLORS.secondary,
  },
  reasonChipText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  reasonChipTextActive: {
    color: COLORS.secondary,
    fontWeight: '700',
  },
  formCard: {
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
    borderWidth: 1.5,
    borderRadius: 20,
    padding: 16,
  },
  pickerLabel: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  pickerScroll: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  pickerChip: {
    backgroundColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    marginRight: 6,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  pickerChipActive: {
    backgroundColor: 'rgba(99, 102, 241, 0.12)',
    borderColor: COLORS.primary,
  },
  pickerChipText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  pickerChipTextActive: {
    color: COLORS.primaryLight,
    fontWeight: '700',
  },
  unitSelectorContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 16,
  },
  unitChip: {
    backgroundColor: COLORS.border,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
    marginRight: 6,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  unitChipActive: {
    backgroundColor: 'rgba(6, 182, 212, 0.12)',
    borderColor: COLORS.secondary,
  },
  unitChipText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  unitChipTextActive: {
    color: COLORS.secondary,
  },
});

export default AddEditMedicineScreen;
