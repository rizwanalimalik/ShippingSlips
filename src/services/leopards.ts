import { Platform } from 'react-native';
import { AppSettings, LeopardsBookResponse, SlipData } from '../types';

const PROD_BASE = 'https://merchantapi.leopardscourier.com/api';
const STAGING_BASE = 'https://merchantapistaging.leopardscourier.com/api';

export interface LeopardsCity {
  id: string | number;
  name: string;
}

export class CityNotFoundError extends Error {
  cityName: string;
  constructor(cityName: string) {
    super(`City "${cityName}" was not found in Leopards city list.`);
    this.name = 'CityNotFoundError';
    this.cityName = cityName;
  }
}

const cityCache: Record<string, LeopardsCity[]> = {};

async function postLeopards(endpoint: string, payload: Record<string, unknown>) {
  return Platform.OS === 'web'
    ? fetch('/api/proxy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: endpoint,
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: payload,
        }),
      })
    : fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(payload),
      });
}

async function resolveCityId(
  baseUrl: string,
  apiKey: string,
  apiPassword: string,
  cityInput: string
): Promise<string> {
  const trimmed = (cityInput || '').trim();
  if (!trimmed) {
    throw new Error('City name is required for Leopards booking.');
  }
  if (/^\d+$/.test(trimmed)) {
    return trimmed;
  }

  if (!cityCache[baseUrl]) {
    const res = await postLeopards(`${baseUrl}/getAllCities/format/json/`, {
      api_key: apiKey,
      api_password: apiPassword,
    });
    const json = (await res.json()) as {
      status?: number;
      city_list?: LeopardsCity[];
      error?: string;
    };
    if (!res.ok || json.status === 0 || !Array.isArray(json.city_list)) {
      throw new Error(json.error || 'Could not fetch Leopards city list.');
    }
    cityCache[baseUrl] = json.city_list;
  }

  const lower = trimmed.toLowerCase();
  const exact = cityCache[baseUrl].find(
    (c) => String(c.name || '').trim().toLowerCase() === lower
  );
  const partial =
    exact ||
    cityCache[baseUrl].find((c) =>
      String(c.name || '').trim().toLowerCase().includes(lower)
    );

  if (!partial) {
    throw new CityNotFoundError(trimmed);
  }
  return String(partial.id);
}

export async function fetchLeopardsCities(
  settings: AppSettings
): Promise<LeopardsCity[]> {
  const apiKey = settings.leopardsApiKey.trim();
  const apiPassword = settings.leopardsApiPassword.trim();
  const baseUrl = settings.useStaging ? STAGING_BASE : PROD_BASE;
  if (!cityCache[baseUrl]) {
    const res = await postLeopards(`${baseUrl}/getAllCities/format/json/`, {
      api_key: apiKey,
      api_password: apiPassword,
    });
    const json = (await res.json()) as {
      status?: number;
      city_list?: LeopardsCity[];
      error?: string;
    };
    if (!res.ok || json.status === 0 || !Array.isArray(json.city_list)) {
      throw new Error(json.error || 'Could not fetch Leopards city list.');
    }
    cityCache[baseUrl] = json.city_list;
  }
  return cityCache[baseUrl];
}

export async function bookLeopardsPacket(
  settings: AppSettings,
  slip: SlipData
): Promise<LeopardsBookResponse> {
  if (!settings.leopardsApiKey || !settings.leopardsApiPassword) {
    throw new Error(
      'Leopards API Key & Password are missing. Please configure them in Settings.'
    );
  }

  const shipperPhone = (slip.shipperPhone || settings.shipperPhone || '').trim();
  const shipperAddress = (slip.shipperAddress || settings.shipperAddress || '').trim();
  if (!shipperPhone || !shipperAddress) {
    throw new Error(
      'Shipper Phone & Shipper Address are required. Please configure them in Settings.'
    );
  }

  const apiKey = settings.leopardsApiKey.trim();
  const apiPassword = settings.leopardsApiPassword.trim();
  const baseUrl = settings.useStaging ? STAGING_BASE : PROD_BASE;
  const endpoint = `${baseUrl}/bookPacket/format/json/`;

  const [originCityId, destinationCityId] = await Promise.all([
    resolveCityId(
      baseUrl,
      apiKey,
      apiPassword,
      slip.originCity || settings.originCity || 'Karachi'
    ),
    resolveCityId(baseUrl, apiKey, apiPassword, slip.destinationCity),
  ]);

  const payload = {
    api_key: apiKey,
    api_password: apiPassword,
    booked_packet_weight: slip.weightGrams || 500,
    booked_packet_vol_weight_w: 0,
    booked_packet_vol_weight_h: 0,
    booked_packet_vol_weight_l: 0,
    booked_packet_no_piece: slip.pieces || 1,
    booked_packet_collect_amount: Math.round(slip.codAmount || 0),
    booked_packet_order_id: slip.orderRef,
    origin_city: originCityId,
    destination_city: destinationCityId,
    shipment_name_eng: slip.shipperName || settings.shipperName || 'Store',
    shipment_email: '',
    shipment_phone: shipperPhone,
    shipment_address: shipperAddress,
    consignment_name_eng: slip.consigneeName,
    consignment_email: '',
    consignment_phone: slip.consigneePhone,
    consignment_address: slip.consigneeAddress,
    special_instructions: slip.specialInstructions || 'Handle with care',
    shipment_type: 'overnight',
    custom_data: [],
  };

  const response = await postLeopards(endpoint, payload);

  const data = (await response.json()) as LeopardsBookResponse;

  if (!response.ok || data.status === 0) {
    throw new Error(data.error || `Leopards API error (${response.status})`);
  }

  return data;
}
