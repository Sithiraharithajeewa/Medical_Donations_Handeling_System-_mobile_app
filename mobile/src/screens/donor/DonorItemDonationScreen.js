import { useEffect, useMemo, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';

import ErrorBanner from '../../components/common/ErrorBanner';
import GlassCard from '../../components/common/GlassCard';
import LoadingState from '../../components/common/LoadingState';
import RoleHeader from '../../components/common/RoleHeader';
import ScreenContainer from '../../components/common/ScreenContainer';
import SectionHeader from '../../components/common/SectionHeader';
import ActionButton from '../../components/form/ActionButton';
import DateInput from '../../components/form/DateInput';
import FormInput from '../../components/form/FormInput';
import SelectInput from '../../components/form/SelectInput';
import SettingsToggleRow from '../../components/form/SettingsToggleRow';
import { useAppTheme } from '../../context/AppThemeContext';
import { useAsyncAction } from '../../hooks/useAsyncAction';
import { useAsyncData } from '../../hooks/useAsyncData';
import { donorService } from '../../services/donor.service';
import { uploadService } from '../../services/upload.service';
import {
  donorTypeOptions,
  preferredDonationMethodOptions,
  validateItemDonationForm,
} from './donorFormHelpers';

const itemTypeOptions = [
  { label: 'Medical supplies', value: 'SUPPLY' },
  { label: 'Medical equipment', value: 'EQUIPMENT' },
];

const quantityUnitOptions = [
  { label: 'Piece', value: 'Piece' },
  { label: 'Box', value: 'Box' },
  { label: 'Pack', value: 'Pack' },
  { label: 'Unit', value: 'Unit' },
];

const equipmentConditionOptions = [
  { label: 'Good', value: 'GOOD' },
  { label: 'Working', value: 'WORKING' },
  { label: 'Needs service', value: 'NEEDS_SERVICE' },
];

function toIsoDate(date) {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export default function DonorItemDonationScreen({ navigation, route }) {
  const { theme } = useAppTheme();
  const linkedRequest = route.params?.request || null;
  const profileState = useAsyncData(donorService.getProfile, { focusRefresh: true });
  const itemMasterState = useAsyncData(donorService.getItemMaster, {
    focusRefresh: true,
    initialData: [],
  });
  const hospitalsState = useAsyncData(donorService.getHospitals, {
    focusRefresh: true,
    initialData: [],
  });
  const submitAction = useAsyncAction();
  const uploadAction = useAsyncAction();
  const [fieldErrors, setFieldErrors] = useState({});
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phoneNumber: '',
    address: '',
    cityDistrict: '',
    donorType: 'INDIVIDUAL',
    donationPurpose: linkedRequest
      ? 'URGENT_HOSPITAL_REQUEST'
      : 'GENERAL_DONATION_OFFER',
    hospitalRequestId: linkedRequest?.id || null,
    preferredHospitalId: '',
    itemType: linkedRequest?.itemCategory?.toLowerCase().includes('equipment')
      ? 'EQUIPMENT'
      : 'SUPPLY',
    itemMasterId: linkedRequest?.itemMasterId ? String(linkedRequest.itemMasterId) : '',
    itemName: linkedRequest?.itemName || '',
    brand: linkedRequest?.preferredBrand || '',
    quantity: linkedRequest?.remainingUnits ? String(linkedRequest.remainingUnits) : '1',
    quantityUnit: linkedRequest?.unit || 'Piece',
    comments: linkedRequest?.description || '',
    preferredDonationMethod: 'DROP_OFF',
    pickupAddress: '',
    preferredDate: '',
    preferredTime: '',
    safeForMedicalUse: true,
    unusedItems: false,
    knownDefects: '',
    declarationAccepted: false,
    condition: 'GOOD',
  });
  const [uploadedImages, setUploadedImages] = useState([]);
  const [uploadedDocuments, setUploadedDocuments] = useState([]);
  const styles = createStyles(theme);
  const pickupMinDate = toIsoDate(new Date());

  useEffect(() => {
    if (!profileState.data) {
      return;
    }
    setForm((current) => ({
      ...current,
      fullName: current.fullName || profileState.data.fullName || '',
      email: current.email || profileState.data.email || '',
      phoneNumber: current.phoneNumber || profileState.data.phoneNumber || '',
      address: current.address || profileState.data.address || '',
      cityDistrict: current.cityDistrict || profileState.data.city || '',
    }));
  }, [profileState.data]);

  const hospitalOptions = useMemo(
    () =>
      (hospitalsState.data || []).map((hospital) => ({
        label: hospital.name,
        value: String(hospital.id),
      })),
    [hospitalsState.data],
  );

  const itemMasterOptions = useMemo(
    () =>
      (itemMasterState.data || []).map((item) => ({
        label: `${item.itemName}${item.itemCode ? ` (${item.itemCode})` : ''}`,
        value: String(item.id),
      })),
    [itemMasterState.data],
  );

  const selectedItem = (itemMasterState.data || []).find(
    (item) => String(item.id) === String(form.itemMasterId),
  );

  function clearFieldError(key) {
    setFieldErrors((current) => {
      if (!current[key]) {
        return current;
      }
      const next = { ...current };
      delete next[key];
      return next;
    });
  }

  function updateField(key, value) {
    clearFieldError(key);
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function pickAsset(kind) {
    const result = await DocumentPicker.getDocumentAsync({
      multiple: false,
      type:
        kind === 'images'
          ? ['image/*']
          : [
              'image/*',
              'application/pdf',
              'application/msword',
              'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            ],
    });

    if (result.canceled || !result.assets?.length) {
      return;
    }

    const asset = result.assets[0];
    await uploadAction
      .run(async () => {
        const uploaded = await uploadService.uploadItemAsset(asset, kind);
        const nextFile = uploaded?.url
          ? { url: uploaded.url, filename: uploaded.filename || asset.name }
          : { url: uploaded?.data?.url, filename: uploaded?.data?.filename || asset.name };

        if (kind === 'images') {
          setUploadedImages((current) => [...current, nextFile]);
        } else {
          setUploadedDocuments((current) => [...current, nextFile]);
        }
      })
      .catch(() => {});
  }

  async function handleSubmit() {
    const errors = validateItemDonationForm(form, { linkedRequest });
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }

    await submitAction
      .run(async () => {
        const payload = {
          fullName: form.fullName.trim(),
          email: form.email.trim().toLowerCase(),
          phoneNumber: form.phoneNumber.trim(),
          address: form.address.trim(),
          cityDistrict: form.cityDistrict.trim(),
          donorType: form.donorType,
          donationPurpose: form.donationPurpose,
          hospitalRequestId: form.hospitalRequestId || null,
          preferredHospitalId:
            form.donationPurpose === 'GENERAL_DONATION_OFFER' && form.preferredHospitalId
              ? Number(form.preferredHospitalId)
              : null,
          donateMedicalSupplies: form.itemType === 'SUPPLY',
          donateMedicalEquipment: form.itemType === 'EQUIPMENT',
          medicalSupplies:
            form.itemType === 'SUPPLY'
              ? [
                  {
                    itemName: selectedItem?.itemName || form.itemName.trim(),
                    itemMasterId: form.itemMasterId ? Number(form.itemMasterId) : null,
                    itemCode: selectedItem?.itemCode || linkedRequest?.itemCode || '',
                    itemSelectionMode: form.itemMasterId ? 'catalog' : 'manual',
                    brand: form.brand.trim(),
                    quantity: Number(form.quantity),
                    quantityUnit: form.quantityUnit,
                    unit: selectedItem?.unit || form.quantityUnit,
                    category:
                      selectedItem?.category ||
                      linkedRequest?.itemCategory ||
                      'Medical Supplies',
                    comments: form.comments.trim(),
                  },
                ]
              : [],
          medicalEquipment:
            form.itemType === 'EQUIPMENT'
              ? [
                  {
                    equipmentName: selectedItem?.itemName || form.itemName.trim(),
                    itemMasterId: form.itemMasterId ? Number(form.itemMasterId) : null,
                    itemCode: selectedItem?.itemCode || linkedRequest?.itemCode || '',
                    itemSelectionMode: form.itemMasterId ? 'catalog' : 'manual',
                    quantity: Number(form.quantity),
                    quantityUnit: 'Unit',
                    equipmentSpecification: form.comments.trim(),
                    condition: form.condition,
                    workingStatus: form.condition,
                    unit: 'Unit',
                    category:
                      selectedItem?.category ||
                      linkedRequest?.itemCategory ||
                      'Medical Equipment',
                    comments: form.comments.trim(),
                  },
                ]
              : [],
          preferredDonationMethod: form.preferredDonationMethod,
          pickupAddress:
            form.preferredDonationMethod === 'PICKUP_REQUIRED'
              ? form.pickupAddress.trim()
              : '',
          preferredDate: form.preferredDate.trim(),
          preferredTime: form.preferredTime.trim(),
          safeForMedicalUse: form.safeForMedicalUse,
          unusedItems: form.unusedItems,
          knownDefects: form.knownDefects.trim(),
          imageUrls: uploadedImages.map((item) => item.url),
          documentUrls: uploadedDocuments.map((item) => item.url),
          declarationAccepted: form.declarationAccepted,
        };

        await donorService.donateItem(payload);
        Alert.alert(
          'Item donation submitted',
          'Your item donation is now waiting for manager review. You can track it in your history.',
        );
        navigation.getParent()?.navigate('History', {
          screen: 'DonorHistory',
        });
      })
      .catch(() => {});
  }

  if (profileState.loading && !profileState.data) {
    return (
      <ScreenContainer role="donor">
        <LoadingState label="Loading item donation form..." />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer role="donor" keyboardAware>
      <RoleHeader
        role="donor"
        eyebrow="Item donation"
        title="Offer medical supplies or equipment"
        subtitle="This mobile form is lighter than the web version but still sends the real item donation payload to the backend."
        statusLabel={linkedRequest ? 'Linked request' : 'General offer'}
        statusTone={linkedRequest ? 'warning' : 'info'}
      />

      <ErrorBanner
        message={
          profileState.error ||
          itemMasterState.error ||
          hospitalsState.error ||
          submitAction.error ||
          uploadAction.error
        }
      />

      <GlassCard role="donor">
        <SectionHeader
          title="Donor details"
          description="Start with the details managers need for coordination."
        />
        <FormInput
          label="Full name"
          value={form.fullName}
          onChangeText={(value) => updateField('fullName', value)}
          placeholder="Full name"
        />
        {fieldErrors.fullName ? <Text style={styles.errorText}>{fieldErrors.fullName}</Text> : null}
        <FormInput
          label="Email"
          value={form.email}
          onChangeText={(value) => updateField('email', value)}
          placeholder="Email"
          keyboardType="email-address"
          autoCapitalize="none"
        />
        {fieldErrors.email ? <Text style={styles.errorText}>{fieldErrors.email}</Text> : null}
        <FormInput
          label="Phone number"
          value={form.phoneNumber}
          onChangeText={(value) => updateField('phoneNumber', value)}
          placeholder="07xxxxxxxx"
          keyboardType="phone-pad"
        />
        {fieldErrors.phoneNumber ? (
          <Text style={styles.errorText}>{fieldErrors.phoneNumber}</Text>
        ) : null}
        <FormInput
          label="Address"
          value={form.address}
          onChangeText={(value) => updateField('address', value)}
          placeholder="Address"
          multiline
        />
        {fieldErrors.address ? <Text style={styles.errorText}>{fieldErrors.address}</Text> : null}
        <FormInput
          label="City / District"
          value={form.cityDistrict}
          onChangeText={(value) => updateField('cityDistrict', value)}
          placeholder="City or district"
        />
        {fieldErrors.cityDistrict ? (
          <Text style={styles.errorText}>{fieldErrors.cityDistrict}</Text>
        ) : null}
        <SelectInput
          label="Donor type"
          value={form.donorType}
          onChange={(value) => updateField('donorType', value)}
          options={donorTypeOptions}
          role="donor"
        />
        {fieldErrors.donorType ? <Text style={styles.errorText}>{fieldErrors.donorType}</Text> : null}
      </GlassCard>

      <GlassCard role="donor">
        <SectionHeader
          title="Donation intent"
          description="Choose whether you are answering an urgent request or making a general offer."
        />
        <Text style={styles.infoText}>
          {linkedRequest
            ? `This donation stays linked to ${linkedRequest.hospitalName} and its open request.`
            : 'This donation will be submitted as a general offer that a manager can review and route.'}
        </Text>
        {linkedRequest ? null : (
          <Text style={styles.infoText}>Donation purpose: General donation offer</Text>
        )}
        {fieldErrors.donationPurpose ? (
          <Text style={styles.errorText}>{fieldErrors.donationPurpose}</Text>
        ) : null}
        {form.donationPurpose === 'GENERAL_DONATION_OFFER' ? (
          <SelectInput
            label="Preferred hospital"
            value={form.preferredHospitalId}
            onChange={(value) => updateField('preferredHospitalId', value)}
            options={hospitalOptions}
            role="donor"
            placeholder="Optional hospital target"
          />
        ) : null}
        {!linkedRequest ? (
          <SelectInput
            label="Item type"
            value={form.itemType}
            onChange={(value) => updateField('itemType', value)}
            options={itemTypeOptions}
            role="donor"
          />
        ) : (
          <Text style={styles.infoText}>
            Request type: {form.itemType === 'EQUIPMENT' ? 'Medical equipment' : 'Medical supplies'}
          </Text>
        )}
        {fieldErrors.itemType ? <Text style={styles.errorText}>{fieldErrors.itemType}</Text> : null}
      </GlassCard>

      <GlassCard role="donor">
        <SectionHeader
          title="Item details"
          description="Keep the mobile form focused on one clear donation package."
        />
        <SelectInput
          label="Standard item"
          value={form.itemMasterId}
          onChange={(value) => {
            updateField('itemMasterId', value);
            clearFieldError('itemName');
            setForm((current) => ({ ...current, itemName: '' }));
          }}
          options={itemMasterOptions}
          role="donor"
          placeholder="Choose from item catalog if available"
        />
        <FormInput
          label={form.itemType === 'SUPPLY' ? 'Supply name' : 'Equipment name'}
          value={form.itemName}
          onChangeText={(value) => updateField('itemName', value)}
          placeholder="Item name if not in the catalog"
        />
        {fieldErrors.itemName ? <Text style={styles.errorText}>{fieldErrors.itemName}</Text> : null}
        <FormInput
          label="Brand"
          value={form.brand}
          onChangeText={(value) => updateField('brand', value)}
          placeholder="Preferred or actual brand"
        />
        <FormInput
          label="Quantity"
          value={form.quantity}
          onChangeText={(value) => updateField('quantity', value)}
          placeholder="1"
          keyboardType="number-pad"
        />
        {fieldErrors.quantity ? <Text style={styles.errorText}>{fieldErrors.quantity}</Text> : null}
        <SelectInput
          label="Quantity unit"
          value={form.quantityUnit}
          onChange={(value) => updateField('quantityUnit', value)}
          options={quantityUnitOptions}
          role="donor"
        />
        {fieldErrors.quantityUnit ? (
          <Text style={styles.errorText}>{fieldErrors.quantityUnit}</Text>
        ) : null}
        {form.itemType === 'EQUIPMENT' ? (
          <SelectInput
            label="Equipment condition"
            value={form.condition}
            onChange={(value) => updateField('condition', value)}
            options={equipmentConditionOptions}
            role="donor"
          />
        ) : null}
        <FormInput
          label="Notes or specification"
          value={form.comments}
          onChangeText={(value) => updateField('comments', value)}
          placeholder="Condition, accessories, packaging, or special notes"
          multiline
        />
        {fieldErrors.comments ? <Text style={styles.errorText}>{fieldErrors.comments}</Text> : null}
      </GlassCard>

      <GlassCard role="donor">
        <SectionHeader
          title="Delivery and safety"
          description="Keep only the delivery details the manager really needs on mobile."
        />
        <SelectInput
          label="Preferred donation method"
          value={form.preferredDonationMethod}
          onChange={(value) => updateField('preferredDonationMethod', value)}
          options={preferredDonationMethodOptions}
          role="donor"
        />
        {form.preferredDonationMethod === 'PICKUP_REQUIRED' ? (
          <FormInput
            label="Pickup address"
            value={form.pickupAddress}
            onChangeText={(value) => updateField('pickupAddress', value)}
            placeholder="Pickup address"
            multiline
          />
        ) : null}
        {fieldErrors.pickupAddress ? (
          <Text style={styles.errorText}>{fieldErrors.pickupAddress}</Text>
        ) : null}
        <DateInput
          label="Preferred date"
          value={form.preferredDate}
          onChange={(value) => updateField('preferredDate', value)}
          placeholder="YYYY-MM-DD"
          minimumDate={pickupMinDate}
        />
        {fieldErrors.preferredDate ? (
          <Text style={styles.errorText}>{fieldErrors.preferredDate}</Text>
        ) : null}
        <FormInput
          label="Preferred time"
          value={form.preferredTime}
          onChangeText={(value) => updateField('preferredTime', value)}
          placeholder="Morning / Afternoon / Evening"
        />
        {fieldErrors.preferredTime ? (
          <Text style={styles.errorText}>{fieldErrors.preferredTime}</Text>
        ) : null}
        <FormInput
          label="Known defects (optional)"
          value={form.knownDefects}
          onChangeText={(value) => updateField('knownDefects', value)}
          placeholder="Any known damage or limitations"
          multiline
        />
        {fieldErrors.knownDefects ? (
          <Text style={styles.errorText}>{fieldErrors.knownDefects}</Text>
        ) : null}
        <SettingsToggleRow
          label="Safe for medical use"
          description="Confirm the donated items are safe for healthcare environments."
          value={form.safeForMedicalUse}
          onValueChange={(value) => updateField('safeForMedicalUse', value)}
        />
        {fieldErrors.safeForMedicalUse ? (
          <Text style={styles.errorText}>{fieldErrors.safeForMedicalUse}</Text>
        ) : null}
        <SettingsToggleRow
          label="Unused items"
          description="Turn this on if the donated items are unused."
          value={form.unusedItems}
          onValueChange={(value) => updateField('unusedItems', value)}
        />
      </GlassCard>

      <GlassCard role="donor">
        <SectionHeader
          title="Supporting files"
          description="Upload only the images or documents needed for manager verification."
        />
        <ActionButton
          role="donor"
          variant="secondary"
          label="Upload image"
          icon="image-outline"
          onPress={() => pickAsset('images')}
          loading={uploadAction.busy}
        />
        {uploadedImages.map((item) => (
          <Text key={item.url} style={styles.uploadText}>
            Image: {item.filename}
          </Text>
        ))}
        <ActionButton
          role="donor"
          variant="secondary"
          label="Upload document"
          icon="file-document-outline"
          onPress={() => pickAsset('documents')}
          loading={uploadAction.busy}
        />
        {uploadedDocuments.map((item) => (
          <Text key={item.url} style={styles.uploadText}>
            Document: {item.filename}
          </Text>
        ))}
      </GlassCard>

      <GlassCard role="donor">
        <SettingsToggleRow
          label="I confirm this donation information is accurate"
          description="This declaration is required before the item donation can be submitted."
          value={form.declarationAccepted}
          onValueChange={(value) => updateField('declarationAccepted', value)}
        />
        {fieldErrors.declarationAccepted ? (
          <Text style={styles.errorText}>{fieldErrors.declarationAccepted}</Text>
        ) : null}
      </GlassCard>

      <View style={styles.actions}>
        <ActionButton
          role="donor"
          label="Submit item donation"
          icon="check-bold"
          onPress={handleSubmit}
          loading={submitAction.busy}
        />
        <ActionButton
          role="donor"
          variant="secondary"
          label="Back"
          icon="arrow-left"
          onPress={() => navigation.goBack()}
        />
      </View>
    </ScreenContainer>
  );
}

function createStyles(theme) {
  return StyleSheet.create({
    actions: {
      gap: theme.spacing.sm,
    },
    uploadText: {
      ...theme.typography.small,
      color: theme.colors.text.secondary,
    },
    infoText: {
      ...theme.typography.body,
      color: theme.colors.text.secondary,
    },
    errorText: {
      ...theme.typography.small,
      color: theme.colors.semantic.danger,
    },
  });
}
