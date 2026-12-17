import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { bookLeopardsPacket } from '../services/leopards';
import { generateAndShareSlipPdf } from '../services/pdfSlip';
import { AppSettings, SlipData } from '../types';

interface Props {
  settings: AppSettings;
}

export function ManualSlipScreen({ settings }: Props) {
  const [orderRef, setOrderRef] = useState('');
  const [consigneeName, setConsigneeName] = useState('');
  const [consigneePhone, setConsigneePhone] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [consigneeAddress, setConsigneeAddress] = useState('');
  const [codAmount, setCodAmount] = useState('');
  const [weightGrams, setWeightGrams] = useState('500');
  const [pieces, setPieces] = useState('1');
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [busy, setBusy] = useState(false);

  function buildSlip(): SlipData | null {
    if (!consigneeName.trim() || !consigneePhone.trim() || !destinationCity.trim() || !consigneeAddress.trim()) {
      Alert.alert('Missing Fields', 'Please fill Name, Phone, City, and Address.');
      return null;
    }

    return {
      orderRef: orderRef.trim() || String(Date.now()).slice(-6),
      consigneeName: consigneeName.trim(),
      consigneePhone: consigneePhone.trim(),
      destinationCity: destinationCity.trim(),
      consigneeAddress: consigneeAddress.trim(),
      codAmount: Number(codAmount) || 0,
      weightGrams: Number(weightGrams) || 500,
      pieces: Number(pieces) || 1,
      shipperName: settings.shipperName,
      shipperPhone: settings.shipperPhone,
      shipperAddress: settings.shipperAddress,
      originCity: settings.originCity,
      specialInstructions: specialInstructions.trim() || undefined,
    };
  }

  async function handlePdfOnly() {
    const slip = buildSlip();
    if (!slip) return;

    setBusy(true);
    try {
      await generateAndShareSlipPdf(slip);
    } catch (err: any) {
      Alert.alert('PDF Error', err?.message || 'Failed to generate PDF');
    } finally {
      setBusy(false);
    }
  }

  async function handleBookAndPdf() {
    const slip = buildSlip();
    if (!slip) return;

    setBusy(true);
    try {
      const res = await bookLeopardsPacket(settings, slip);
      slip.trackingNumber = res.track_number;
      await generateAndShareSlipPdf(slip);
      Alert.alert('Booked & PDF Ready', `Tracking #: ${res.track_number || 'Generated'}`);
    } catch (err: any) {
      Alert.alert('Booking Failed', err?.message || 'Failed to book with Leopards');
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.sectionTitle}>Consignee Details</Text>

      <TextInput
        style={styles.input}
        placeholder="Order Ref # (optional)"
        value={orderRef}
        onChangeText={setOrderRef}
      />
      <TextInput
        style={styles.input}
        placeholder="Customer Name *"
        value={consigneeName}
        onChangeText={setConsigneeName}
      />
      <TextInput
        style={styles.input}
        placeholder="Phone (e.g. 03001234567) *"
        keyboardType="phone-pad"
        value={consigneePhone}
        onChangeText={setConsigneePhone}
      />
      <TextInput
        style={styles.input}
        placeholder="Destination City (e.g. Lahore) *"
        value={destinationCity}
        onChangeText={setDestinationCity}
      />
      <TextInput
        style={[styles.input, styles.multiline]}
        placeholder="Full Delivery Address *"
        multiline
        value={consigneeAddress}
        onChangeText={setConsigneeAddress}
      />

      <Text style={styles.sectionTitle}>Parcel & COD</Text>
      <View style={styles.row}>
        <TextInput
          style={[styles.input, styles.flex1]}
          placeholder="COD Amount (PKR)"
          keyboardType="numeric"
          value={codAmount}
          onChangeText={setCodAmount}
        />
        <TextInput
          style={[styles.input, styles.flex1]}
          placeholder="Weight (grams)"
          keyboardType="numeric"
          value={weightGrams}
          onChangeText={setWeightGrams}
        />
        <TextInput
          style={[styles.input, styles.piecesInput]}
          placeholder="Pcs"
          keyboardType="numeric"
          value={pieces}
          onChangeText={setPieces}
        />
      </View>

      <TextInput
        style={styles.input}
        placeholder="Special Instructions (optional)"
        value={specialInstructions}
        onChangeText={setSpecialInstructions}
      />

      <View style={styles.actions}>
        <TouchableOpacity
          style={[styles.btn, styles.secondaryBtn]}
          disabled={busy}
          onPress={handlePdfOnly}
        >
          <Text style={styles.btnText}>PDF Only</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.btn, styles.primaryBtn]}
          disabled={busy}
          onPress={handleBookAndPdf}
        >
          {busy ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.btnText}>Book & PDF</Text>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0d1117' },
  content: { padding: 16, gap: 10 },
  sectionTitle: { fontSize: 14, fontWeight: '800', color: '#f0f6fc', marginTop: 6 },
  input: {
    backgroundColor: '#161b22',
    borderWidth: 1,
    borderColor: '#30363d',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#f0f6fc',
  },
  multiline: { minHeight: 68, textAlignVertical: 'top' },
  row: { flexDirection: 'row', gap: 8 },
  flex1: { flex: 1 },
  piecesInput: { width: 64 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 12 },
  btn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  primaryBtn: { backgroundColor: '#f59e0b' },
  secondaryBtn: { backgroundColor: '#21262d', borderWidth: 1, borderColor: '#30363d' },
  btnText: { color: '#fff', fontWeight: '800', fontSize: 14 },
});
