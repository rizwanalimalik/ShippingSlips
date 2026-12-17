import React, { useEffect, useState } from 'react';
import {
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { LoginScreen, UserRole } from './src/screens/LoginScreen';
import { ManualSlipScreen } from './src/screens/ManualSlipScreen';
import { OrdersScreen } from './src/screens/OrdersScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { loadSettings, saveSettings } from './src/services/storage';
import { AppSettings, DEFAULT_SETTINGS } from './src/types';

type Tab = 'orders' | 'manual' | 'settings';

export default function App() {
  const [tab, setTab] = useState<Tab>('orders');
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [loaded, setLoaded] = useState(false);
  const [role, setRole] = useState<UserRole | null>(null);
  const [username, setUsername] = useState('');

  useEffect(() => {
    loadSettings().then((s) => {
      setSettings(s);
      setLoaded(true);
    });
  }, []);

  async function handleSaveSettings(next: AppSettings) {
    await saveSettings(next);
    setSettings(next);
  }

  function handleLogin(nextRole: UserRole, nextUser: string) {
    setRole(nextRole);
    setUsername(nextUser);
    setTab('orders');
  }

  function handleLogout() {
    setRole(null);
    setUsername('');
    setTab('orders');
  }

  if (!role) {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="light-content" />
        <LoginScreen onLogin={handleLogin} />
      </SafeAreaView>
    );
  }

  const tabs: { key: Tab; label: string }[] = [
    { key: 'orders', label: 'Orders' },
    { key: 'manual', label: 'Manual Slip' },
    ...(role === 'admin' ? [{ key: 'settings' as const, label: 'Settings' }] : []),
  ];

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" />
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Leopards Slip Generator</Text>
          <Text style={styles.headerSub}>
            {settings.useStaging ? 'Staging Mode' : 'Production'} · {role.toUpperCase()} ({username})
          </Text>
        </View>
        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.body}>
        {loaded && tab === 'orders' && (
          <OrdersScreen
            settings={settings}
            onOpenSettings={() => {
              if (role === 'admin') setTab('settings');
            }}
          />
        )}
        {loaded && tab === 'manual' && (
          <ManualSlipScreen settings={settings} />
        )}
        {loaded && tab === 'settings' && role === 'admin' && (
          <SettingsScreen settings={settings} onSave={handleSaveSettings} />
        )}
      </View>

      <View style={styles.tabBar}>
        {tabs.map((item) => (
          <TouchableOpacity
            key={item.key}
            style={[styles.tabItem, tab === item.key && styles.tabItemActive]}
            onPress={() => setTab(item.key)}
          >
            <Text
              style={[
                styles.tabLabel,
                tab === item.key && styles.tabLabelActive,
              ]}
            >
              {item.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#0d1117' },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#161b22',
    borderBottomWidth: 1,
    borderBottomColor: '#30363d',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: { fontSize: 17, fontWeight: '800', color: '#f0f6fc' },
  headerSub: { fontSize: 11, fontWeight: '700', color: '#f59e0b', marginTop: 2 },
  logoutBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: '#21262d',
    borderWidth: 1,
    borderColor: '#30363d',
  },
  logoutText: { fontSize: 12, fontWeight: '700', color: '#f0f6fc' },
  body: { flex: 1 },
  tabBar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: '#30363d',
    backgroundColor: '#161b22',
  },
  tabItem: {
    flex: 1,
    paddingVertical: 14,
    alignItems: 'center',
  },
  tabItemActive: {
    borderTopWidth: 2,
    borderTopColor: '#f59e0b',
  },
  tabLabel: { fontSize: 13, fontWeight: '600', color: '#8b949e' },
  tabLabelActive: { color: '#f0f6fc', fontWeight: '800' },
});
