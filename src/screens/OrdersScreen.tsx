import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Linking,
  Modal,
  Platform,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  bookLeopardsPacket,
  CityNotFoundError,
  fetchLeopardsCities,
  LeopardsCity,
} from '../services/leopards';
import { generateAndShareSlipPdf } from '../services/pdfSlip';
import { loadBookedTrackingMap, saveBookedTracking } from '../services/storage';
import { fetchWooOrders } from '../services/woocommerce';
import { AppSettings, SlipData, WooOrder } from '../types';

interface Props {
  settings: AppSettings;
  onOpenSettings: () => void;
}

const STATUS_FILTERS = ['processing', 'pending', 'on-hold', 'completed'] as const;

function showAlert(title: string, message: string) {
  if (Platform.OS === 'web') {
    window.alert(`${title}\n\n${message}`);
  } else {
    Alert.alert(title, message);
  }
}

export function OrdersScreen({ settings, onOpenSettings }: Props) {
  const [orders, setOrders] = useState<WooOrder[]>([]);
  const [status, setStatus] = useState<string>('processing');
  const [loading, setLoading] = useState(false);
  const [busyOrderId, setBusyOrderId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [bookedMap, setBookedMap] = useState<Record<string, string>>({});
  const [cityModalOrder, setCityModalOrder] = useState<WooOrder | null>(null);
  const [cities, setCities] = useState<LeopardsCity[]>([]);
  const [citySearch, setCitySearch] = useState('');

  useEffect(() => {
    loadBookedTrackingMap().then(setBookedMap);
  }, []);

  const loadOrders = useCallback(async () => {
    if (!settings.wooUrl || !settings.wooConsumerKey || !settings.wooConsumerSecret) {
      setOrders([]);
      setError('WooCommerce API is not configured yet.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const list = await fetchWooOrders(settings, status);
      setOrders(list);
    } catch (err: any) {
      setError(err?.message || 'Failed to load orders.');
    } finally {
      setLoading(false);
    }
  }, [settings, status]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  function orderToSlipData(order: WooOrder): SlipData {
    const first = order.shipping?.first_name || order.billing?.first_name || '';
    const last = order.shipping?.last_name || order.billing?.last_name || '';
    const address = [
      order.shipping?.address_1 || order.billing?.address_1,
      order.shipping?.address_2 || order.billing?.address_2,
    ]
      .filter(Boolean)
      .join(', ');
    const city = order.shipping?.city || order.billing?.city || '';
    const phone = order.shipping?.phone || order.billing?.phone || '';
    const isCod = order.payment_method === 'cod';
    const codAmount = isCod ? Number(order.total || 0) : 0;
    const itemsSummary = order.line_items
      .map((item) => `${item.quantity}x ${item.name}`)
      .join(', ');

    return {
      orderRef: order.number || String(order.id),
      consigneeName: `${first} ${last}`.trim() || 'Customer',
      consigneePhone: phone,
      consigneeAddress: address,
      destinationCity: city,
      codAmount,
      weightGrams: 500,
      pieces: 1,
      shipperName: settings.shipperName,
      shipperPhone: settings.shipperPhone,
      shipperAddress: settings.shipperAddress,
      originCity: settings.originCity,
      specialInstructions: order.customer_note || undefined,
      itemsSummary,
    };
  }

  async function handleQuickPdf(order: WooOrder) {
    setBusyOrderId(order.id);
    try {
      const slip = orderToSlipData(order);
      await generateAndShareSlipPdf(slip);
    } catch (err: any) {
      showAlert('PDF Error', err?.message || 'Could not generate PDF');
    } finally {
      setBusyOrderId(null);
    }
  }

  async function handleBookAndPdf(order: WooOrder, overrideCity?: string) {
    setBusyOrderId(order.id);
    try {
      const slip = orderToSlipData(order);
      if (overrideCity) {
        slip.destinationCity = overrideCity;
      }

      const existingTracking = bookedMap[String(order.id)];
      if (existingTracking) {
        slip.trackingNumber = existingTracking;
        await generateAndShareSlipPdf(slip);
        return;
      }

      const res = await bookLeopardsPacket(settings, slip);
      const trackNum = res.track_number || '';
      if (trackNum) {
        const updated = await saveBookedTracking(order.id, trackNum);
        setBookedMap(updated);
      }
      slip.trackingNumber = trackNum;
      await generateAndShareSlipPdf(slip);
      showAlert(
        'Booked & PDF Ready',
        `Tracking #: ${trackNum || 'Generated'}`
      );
    } catch (err: any) {
      if (err instanceof CityNotFoundError) {
        try {
          const list = await fetchLeopardsCities(settings);
          setCities(list);
          setCitySearch('');
          setCityModalOrder(order);
        } catch (cityErr: any) {
          showAlert('City Lookup Failed', cityErr?.message || err.message);
        }
      } else {
        showAlert('Booking Failed', err?.message || 'Could not book with Leopards');
      }
    } finally {
      setBusyOrderId(null);
    }
  }

  function handleShareWhatsApp(order: WooOrder) {
    const slip = orderToSlipData(order);
    const tracking = bookedMap[String(order.id)] || `LOCAL-${slip.orderRef}`;
    const text = [
      `*LEOPARDS COURIER - OVERNIGHT*`,
      `*Tracking #:* ${tracking}`,
      `*Order ID:* #${slip.orderRef}`,
      `*COD Amount:* PKR ${Math.round(slip.codAmount).toLocaleString()}`,
      `*Consignee:* ${slip.consigneeName}`,
      `*Contact:* ${slip.consigneePhone}`,
      `*Destination:* ${slip.destinationCity}`,
      `*Address:* ${slip.consigneeAddress}`,
      slip.itemsSummary ? `*Items:* ${slip.itemsSummary}` : '',
      `*Shipper:* ${slip.shipperName} (${slip.shipperPhone || '-'})`,
    ]
      .filter(Boolean)
      .join('\n');

    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    if (Platform.OS === 'web') {
      window.open(url, '_blank');
    } else {
      Linking.openURL(url);
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.filterRow}>
        {STATUS_FILTERS.map((s) => (
          <TouchableOpacity
            key={s}
            style={[styles.filterChip, status === s && styles.filterChipActive]}
            onPress={() => setStatus(s)}
          >
            <Text
              style={[
                styles.filterText,
                status === s && styles.filterTextActive,
              ]}
            >
              {s.toUpperCase()}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {error ? (
        <View style={styles.emptyBox}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.primaryBtn} onPress={onOpenSettings}>
            <Text style={styles.primaryBtnText}>Open Settings</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(item) => String(item.id)}
          refreshControl={
            <RefreshControl refreshing={loading} onRefresh={loadOrders} />
          }
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            !loading ? (
              <Text style={styles.emptyText}>No {status} orders found.</Text>
            ) : undefined
          }
          renderItem={({ item }) => {
            const name = `${
              item.shipping?.first_name || item.billing?.first_name || ''
            } ${item.shipping?.last_name || item.billing?.last_name || ''}`.trim();
            const city = item.shipping?.city || item.billing?.city || '-';
            const phone = item.shipping?.phone || item.billing?.phone || '-';
            const isBusy = busyOrderId === item.id;

            function handleShareWhatsApp(order: WooOrder) {
    const slip = orderToSlipData(order);
    const tracking = bookedMap[String(order.id)] || `LOCAL-${slip.orderRef}`;
    const text = [
      `*LEOPARDS COURIER - OVERNIGHT*`,
      `*Tracking #:* ${tracking}`,
      `*Order ID:* #${slip.orderRef}`,
      `*COD Amount:* PKR ${Math.round(slip.codAmount).toLocaleString()}`,
      `*Consignee:* ${slip.consigneeName}`,
      `*Contact:* ${slip.consigneePhone}`,
      `*Destination:* ${slip.destinationCity}`,
      `*Address:* ${slip.consigneeAddress}`,
      slip.itemsSummary ? `*Items:* ${slip.itemsSummary}` : '',
      `*Shipper:* ${slip.shipperName} (${slip.shipperPhone || '-'})`,
    ]
      .filter(Boolean)
      .join('\n');

    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    if (Platform.OS === 'web') {
      window.open(url, '_blank');
    } else {
      Linking.openURL(url);
    }
  }

  return (
              <View style={styles.card}>
                <View style={styles.cardHeader}>
                  <Text style={styles.orderNum}>Order #{item.number}</Text>
                  <Text style={styles.amount}>PKR {item.total}</Text>
                </View>
                <Text style={styles.customer}>{name || 'Customer'}</Text>
                <Text style={styles.meta}>
                  {city} • {phone}
                </Text>
                <Text style={styles.items} numberOfLines={2}>
                  {item.line_items.map((l) => `${l.quantity}x ${l.name}`).join(', ')}
                </Text>
                {bookedMap[String(item.id)] ? (
                  <Text style={styles.cnBadge}>
                    CN: {bookedMap[String(item.id)]}
                  </Text>
                ) : null}

                <View style={styles.actions}>
                  <TouchableOpacity
                    style={[styles.btn, styles.secondaryBtn]}
                    disabled={isBusy}
                    onPress={() => handleQuickPdf(item)}
                  >
                    <Text style={styles.secondaryBtnText}>Quick PDF</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.btn, styles.whatsappBtn]}
                    disabled={isBusy}
                    onPress={() => handleShareWhatsApp(item)}
                  >
                    <Text style={styles.whatsappBtnText}>WhatsApp</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.btn, styles.primaryBtn]}
                    disabled={isBusy}
                    onPress={() => handleBookAndPdf(item)}
                  >
                    {isBusy ? (
                      <ActivityIndicator color="#fff" size="small" />
                    ) : (
                      <Text style={styles.primaryBtnText}>
                        {bookedMap[String(item.id)] ? 'Reprint PDF' : 'Book & PDF'}
                      </Text>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            );
          }}
        />
      )}

      <Modal
        visible={!!cityModalOrder}
        transparent
        animationType="fade"
        onRequestClose={() => setCityModalOrder(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Select Leopards City</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Search city..."
              placeholderTextColor="#8b949e"
              value={citySearch}
              onChangeText={setCitySearch}
              autoFocus
            />
            <FlatList
              data={cities.filter((c) =>
                String(c.name || '')
                  .toLowerCase()
                  .includes(citySearch.trim().toLowerCase())
              )}
              keyExtractor={(c) => String(c.id)}
              style={styles.modalList}
              renderItem={({ item: c }) => (
                <TouchableOpacity
                  style={styles.cityRow}
                  onPress={() => {
                    const target = cityModalOrder;
                    setCityModalOrder(null);
                    if (target) {
                      handleBookAndPdf(target, c.name);
                    }
                  }}
                >
                  <Text style={styles.cityText}>{c.name}</Text>
                </TouchableOpacity>
              )}
            />
            <TouchableOpacity
              style={[styles.btn, styles.secondaryBtn, { flex: 0, marginTop: 10 }]}
              onPress={() => setCityModalOrder(null)}
            >
              <Text style={styles.secondaryBtnText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0d1117' },
  filterRow: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
    backgroundColor: '#161b22',
    borderBottomWidth: 1,
    borderBottomColor: '#30363d',
  },
  filterChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#21262d',
  },
  filterChipActive: { backgroundColor: '#f59e0b' },
  filterText: { fontSize: 11, fontWeight: '700', color: '#8b949e' },
  filterTextActive: { color: '#111' },
  listContent: { padding: 12, gap: 12 },
  card: {
    backgroundColor: '#161b22',
    borderRadius: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: '#30363d',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  orderNum: { fontSize: 15, fontWeight: '800', color: '#f0f6fc' },
  amount: { fontSize: 15, fontWeight: '800', color: '#3fb950' },
  customer: { fontSize: 14, fontWeight: '600', color: '#e6edf3' },
  meta: { fontSize: 12, color: '#8b949e', marginTop: 2 },
  items: { fontSize: 12, color: '#c9d1d9', marginTop: 6 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 12 },
  btn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtn: { backgroundColor: '#f59e0b', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 8 },
  primaryBtnText: { color: '#111', fontWeight: '800', fontSize: 13 },
  secondaryBtn: { backgroundColor: '#21262d', borderWidth: 1, borderColor: '#30363d' },
  secondaryBtnText: { color: '#f0f6fc', fontWeight: '700', fontSize: 13 },
  whatsappBtn: { backgroundColor: '#25D366' },
  whatsappBtnText: { color: '#111', fontWeight: '800', fontSize: 13 },
  emptyBox: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 14 },
  errorText: { textAlign: 'center', color: '#f85149', fontSize: 14 },
  emptyText: { textAlign: 'center', color: '#8b949e', marginTop: 40, fontSize: 14 },
  cnBadge: { fontSize: 12, fontWeight: '700', color: '#3fb950', marginTop: 6 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    maxHeight: '80%',
    backgroundColor: '#161b22',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#30363d',
  },
  modalTitle: { fontSize: 16, fontWeight: '800', color: '#f0f6fc', marginBottom: 10 },
  modalInput: {
    backgroundColor: '#0d1117',
    borderWidth: 1,
    borderColor: '#30363d',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#f0f6fc',
    marginBottom: 10,
  },
  modalList: { maxHeight: 320 },
  cityRow: {
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#21262d',
  },
  cityText: { color: '#e6edf3', fontSize: 14 },
});
