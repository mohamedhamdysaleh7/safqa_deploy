export type Language = 'en' | 'ar';

export type PropertyType = 'Apartment' | 'Duplex' | 'Villa' | 'Commercial';

export type TransactionType = 'Sale' | 'Rent';

export type AppTab = 'ingestion' | 'generator' | 'buyers';

export interface PropertyListing {
  id: string;
  type: PropertyType;
  transactionType: TransactionType;
  title: string;
  area: string;
  price: number | null; // null = Price on Request
  size: number | null; // sqm
  description: string; // scrubbed of all competitor contact info
  brokerName: string;
  brokerPhone: string;
  isDuplicate: boolean;
  dismissed?: boolean;
  rawText?: string;
}

export interface BuyerRequest {
  id: string;
  name: string;
  area: string;
  type: PropertyType;
  transactionType: TransactionType;
  maxBudget: number;
  minArea?: number | null;
}

export interface BrokerProfile {
  displayName: string;
  phone: string;
  brandTitle: string;
}
