import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppSettings, DEFAULT_SETTINGS } from '../types';

const SETTINGS_KEY = '@leopards_slip_app_settings_v1';

export async function loadSettings(): Promise<AppSettings> {
  try {
    const raw = await AsyncStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

const BOOKED_TRACKING_KEY = '@leopards_booked_tracking_v1';

export async function loadBookedTrackingMap(): Promise<Record<string, string>> {
  try {
    const raw = await AsyncStorage.getItem(BOOKED_TRACKING_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

export async function saveBookedTracking(
  orderId: number | string,
  trackingNumber: string
): Promise<Record<string, string>> {
  const map = await loadBookedTrackingMap();
  map[String(orderId)] = trackingNumber;
  await AsyncStorage.setItem(BOOKED_TRACKING_KEY, JSON.stringify(map));
  return map;
}

const PASSWORDS_KEY = '@leopards_account_passwords_v1';
const DEFAULT_PASSWORDS: Record<string, string> = {
  admin: 'admin123',
  user: 'user123',
};

export async function loadAccountPasswords(): Promise<Record<string, string>> {
  try {
    const raw = await AsyncStorage.getItem(PASSWORDS_KEY);
    return raw ? { ...DEFAULT_PASSWORDS, ...JSON.parse(raw) } : { ...DEFAULT_PASSWORDS };
  } catch {
    return { ...DEFAULT_PASSWORDS };
  }
}

export async function updateAccountPassword(
  username: string,
  newPassword: string
): Promise<void> {
  const current = await loadAccountPasswords();
  current[username.trim().toLowerCase()] = newPassword;
  await AsyncStorage.setItem(PASSWORDS_KEY, JSON.stringify(current));
}
