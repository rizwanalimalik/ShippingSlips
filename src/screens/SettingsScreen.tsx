import React, { useState } from 'react';
import {
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { updateAccountPassword } from '../services/storage';
import { AppSettings } from '../types';

interface Props {
  settings: AppSettings;
  onSave: (next: AppSettings) => Promise<void>;
}

export function SettingsScreen({ settings, onSave }: Props) {
  const [form, setForm] = useState<AppSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [pwAccount, setPwAccount] = useState<'admin' | 'user'>('admin');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  function notify(title: string, msg: string) {
    if (Platform.OS === 'web') {
      window.alert(`${title}\n\n${msg}`);
    } else {
      Alert.alert(title, msg);
    }
  }

  async function handlePasswordUpdate() {
    if (!newPassword.trim()) {
      notify('Error', 'Please enter a new password.');
      return;
    }
    if (newPassword !== confirmPassword) {
      notify('Error', 'Passwords do not match.');
      return;
    }
    await updateAccountPassword(pwAccount, newPassword);
    setNewPassword('');
    setConfirmPassword('');
    notify('Password Updated', `Password for "${pwAccount}" has been updated.`);
  }

  function update<K extends keyof AppSettings>(key: K, value: AppSettings[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSave() {
    setSaving(true);
    try {
      await onSave(form);
      Alert.alert('Saved', 'Your settings have been saved.');
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Could not save settings');
    } finally {
      setSaving(false);
    }
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.sectionTitle}>WooCommerce REST API</Text>
      <TextInput
        style={styles.input}
        placeholder="Store URL (e.g. https://yourstore.com)"
        autoCapitalize="none"
        value={form.wooUrl}
        onChangeText={(v) => update('wooUrl', v)}
      />
      <TextInput
        style={styles.input}
        placeholder="Consumer Key (ck_...)"
        autoCapitalize="none"
        value={form.wooConsumerKey}
        onChangeText={(v) => update('wooConsumerKey', v)}
      />
      <TextInput
        style={styles.input}
        placeholder="Consumer Secret (cs_...)"
        autoCapitalize="none"
        secureTextEntry
        value={form.wooConsumerSecret}
        onChangeText={(v) => update('wooConsumerSecret', v)}
      />

      <Text style={styles.sectionTitle}>Leopards Courier API</Text>
      <TextInput
        style={styles.input}
        placeholder="Leopards API Key"
        autoCapitalize="none"
        value={form.leopardsApiKey}
        onChangeText={(v) => update('leopardsApiKey', v)}
      />
      <TextInput
        style={styles.input}
        placeholder="Leopards API Password"
        autoCapitalize="none"
        secureTextEntry
        value={form.leopardsApiPassword}
        onChangeText={(v) => update('leopardsApiPassword', v)}
      />

      <View style={styles.switchRow}>
        <Text style={styles.switchLabel}>Use Leopards Staging / Test Mode</Text>
        <Switch
          value={form.useStaging}
          onValueChange={(v) => update('useStaging', v)}
        />
      </View>

      <Text style={styles.sectionTitle}>Shipper Details</Text>
      <TextInput
        style={styles.input}
        placeholder="Shipper / Store Name"
        value={form.shipperName}
        onChangeText={(v) => update('shipperName', v)}
      />
      <TextInput
        style={styles.input}
        placeholder="Shipper Phone"
        keyboardType="phone-pad"
        value={form.shipperPhone}
        onChangeText={(v) => update('shipperPhone', v)}
      />
      <TextInput
        style={styles.input}
        placeholder="Origin City (e.g. Karachi)"
        value={form.originCity}
        onChangeText={(v) => update('originCity', v)}
      />
      <TextInput
        style={styles.input}
        placeholder="Shipper Address"
        value={form.shipperAddress}
        onChangeText={(v) => update('shipperAddress', v)}
      />

      <TouchableOpacity
        style={styles.saveBtn}
        disabled={saving}
        onPress={handleSave}
      >
        <Text style={styles.saveBtnText}>
          {saving ? 'Saving...' : 'Save Settings'}
        </Text>
      </TouchableOpacity>

      <Text style={styles.sectionTitle}>Change App Password</Text>
      <View style={styles.switchRow}>
        <Text style={styles.label}>Account: {pwAccount.toUpperCase()}</Text>
        <TouchableOpacity
          style={styles.toggleBtn}
          onPress={() => setPwAccount(pwAccount === 'admin' ? 'user' : 'admin')}
        >
          <Text style={styles.toggleBtnText}>
            Switch to {pwAccount === 'admin' ? 'user' : 'admin'}
          </Text>
        </TouchableOpacity>
      </View>
      <Text style={styles.label}>New Password</Text>
      <TextInput
        style={styles.input}
        placeholder="Enter new password"
        placeholderTextColor="#6e7681"
        secureTextEntry
        value={newPassword}
        onChangeText={setNewPassword}
      />
      <Text style={styles.label}>Confirm Password</Text>
      <TextInput
        style={styles.input}
        placeholder="Confirm new password"
        placeholderTextColor="#6e7681"
        secureTextEntry
        value={confirmPassword}
        onChangeText={setConfirmPassword}
      />
      <TouchableOpacity
        style={[styles.saveBtn, { backgroundColor: '#238636', marginTop: 14 }]}
        onPress={handlePasswordUpdate}
      >
        <Text style={[styles.saveBtnText, { color: '#fff' }]}>Update Password</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0d1117' },
  content: { padding: 16, gap: 10 },
  sectionTitle: { fontSize: 14, fontWeight: '800', color: '#f0f6fc', marginTop: 8 },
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
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#161b22',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#30363d',
  },
  switchLabel: { fontSize: 14, fontWeight: '600', color: '#f0f6fc' },
  saveBtn: {
    backgroundColor: '#f59e0b',
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 12,
    marginBottom: 24,
  },
  saveBtnText: { color: '#111', fontWeight: '800', fontSize: 15 },
  label: { fontSize: 12, fontWeight: '700', color: '#8b949e', marginTop: 4 },
  toggleBtn: {
    backgroundColor: '#21262d',
    borderWidth: 1,
    borderColor: '#30363d',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
  },
  toggleBtnText: { color: '#f0f6fc', fontSize: 12, fontWeight: '600' },
});
