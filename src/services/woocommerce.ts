import { Platform } from 'react-native';
import { AppSettings, WooOrder } from '../types';

function normalizeBaseUrl(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

export async function fetchWooOrders(
  settings: AppSettings,
  status: string = 'processing',
  perPage: number = 25
): Promise<WooOrder[]> {
  const baseUrl = normalizeBaseUrl(settings.wooUrl);
  if (!baseUrl || !settings.wooConsumerKey || !settings.wooConsumerSecret) {
    throw new Error(
      'WooCommerce credentials are missing. Please configure them in Settings.'
    );
  }

  const endpoint = `${baseUrl}/wp-json/wc/v3/orders?status=${encodeURIComponent(
    status
  )}&per_page=${perPage}&consumer_key=${encodeURIComponent(
    settings.wooConsumerKey.trim()
  )}&consumer_secret=${encodeURIComponent(settings.wooConsumerSecret.trim())}`;

  const response =
    Platform.OS === 'web'
      ? await fetch('/api/proxy', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            url: endpoint,
            method: 'GET',
            headers: { Accept: 'application/json' },
          }),
        })
      : await fetch(endpoint, {
          method: 'GET',
          headers: {
            Accept: 'application/json',
          },
        });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`WooCommerce API error (${response.status}): ${text.slice(0, 200)}`);
  }

  const data = await response.json();
  return Array.isArray(data) ? data : [];
}
