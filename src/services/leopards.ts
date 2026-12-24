import { Platform } from 'react-native';
import { AppSettings, LeopardsBookResponse, SlipData } from '../types';

const PROD_BASE = 'https://merchantapi.leopardscourier.com/api';
const STAGING_BASE = 'https://merchantapistaging.leopardscourier.com/api';

export async function bookLeopardsPacket(
  settings: AppSettings,
  slip: SlipData
): Promise<LeopardsBookResponse> {
  if (!settings.leopardsApiKey || !settings.leopardsApiPassword) {
    throw new Error(
      'Leopards API Key & Password are missing. Please configure them in Settings.'
    );
  }

  const baseUrl = settings.useStaging ? STAGING_BASE : PROD_BASE;
  const endpoint = `${baseUrl}/bookPacket/format/json/`;

  const payload = {
    api_key: settings.leopardsApiKey.trim(),
    api_password: settings.leopardsApiPassword.trim(),
    booked_packet_weight: slip.weightGrams || 500,
    booked_packet_vol_weight_w: 0,
    booked_packet_vol_weight_h: 0,
    booked_packet_vol_weight_l: 0,
    booked_packet_no_piece: slip.pieces || 1,
    booked_packet_collect_amount: Math.round(slip.codAmount || 0),
    booked_packet_order_id: slip.orderRef,
    origin_city: slip.originCity || settings.originCity || 'Karachi',
    destination_city: slip.destinationCity,
    shipment_name_eng: slip.shipperName || settings.shipperName || 'Store',
    shipment_email: '',
    shipment_phone: slip.shipperPhone || settings.shipperPhone || '',
    shipment_address: slip.shipperAddress || settings.shipperAddress || '',
    consignment_name_eng: slip.consigneeName,
    consignment_email: '',
    consignment_phone: slip.consigneePhone,
    consignment_address: slip.consigneeAddress,
    special_instructions: slip.specialInstructions || 'Handle with care',
    shipment_type: 'overnight',
    custom_data: [],
  };

  const response =
    Platform.OS === 'web'
      ? await fetch('/api/proxy', {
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
      : await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify(payload),
        });

  const data = (await response.json()) as LeopardsBookResponse;

  if (!response.ok || data.status === 0) {
    throw new Error(data.error || `Leopards API error (${response.status})`);
  }

  return data;
}
