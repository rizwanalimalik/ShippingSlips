export interface AppSettings {
  wooUrl: string;
  wooConsumerKey: string;
  wooConsumerSecret: string;
  leopardsApiKey: string;
  leopardsApiPassword: string;
  shipperName: string;
  shipperPhone: string;
  shipperAddress: string;
  originCity: string;
  useStaging: boolean;
}

export const DEFAULT_SETTINGS: AppSettings = {
  wooUrl: '',
  wooConsumerKey: '',
  wooConsumerSecret: '',
  leopardsApiKey: '',
  leopardsApiPassword: '',
  shipperName: 'My Store',
  shipperPhone: '',
  shipperAddress: '',
  originCity: 'Karachi',
  useStaging: false,
};

export interface WooOrderLineItem {
  id: number;
  name: string;
  quantity: number;
  total: string;
}

export interface WooOrder {
  id: number;
  number: string;
  status: string;
  date_created: string;
  total: string;
  payment_method: string;
  payment_method_title: string;
  customer_note: string;
  billing: {
    first_name: string;
    last_name: string;
    address_1: string;
    address_2: string;
    city: string;
    phone: string;
    email: string;
  };
  shipping: {
    first_name: string;
    last_name: string;
    address_1: string;
    address_2: string;
    city: string;
    phone?: string;
  };
  line_items: WooOrderLineItem[];
}

export interface SlipData {
  orderRef: string;
  trackingNumber?: string;
  consigneeName: string;
  consigneePhone: string;
  consigneeAddress: string;
  destinationCity: string;
  codAmount: number;
  weightGrams: number;
  pieces: number;
  shipperName: string;
  shipperPhone: string;
  shipperAddress: string;
  originCity: string;
  specialInstructions?: string;
  itemsSummary?: string;
}

export interface LeopardsBookResponse {
  status: number;
  error?: string;
  track_number?: string;
  slip_link?: string;
}
