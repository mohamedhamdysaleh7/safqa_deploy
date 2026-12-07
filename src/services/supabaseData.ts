import { supabase } from '../lib/supabase';
import {
  BrokerProfile,
  BuyerRequest,
  PropertyListing,
  PropertyType,
  TransactionType,
} from '../types/safqa';
import {
  cleanBrokenUnicode,
  cleanPropertyHighlights,
  generateUuid,
  recomputeDuplicates,
} from '../utils/whatsappParser';

const VALID_PROPERTY_TYPES: PropertyType[] = ['Apartment', 'Duplex', 'Villa', 'Commercial'];
const VALID_TRANSACTION_TYPES: TransactionType[] = ['Sale', 'Rent'];

function normalizePropertyType(val: unknown): PropertyType {
  return typeof val === 'string' && VALID_PROPERTY_TYPES.includes(val as PropertyType)
    ? (val as PropertyType)
    : 'Apartment';
}

function normalizeTransactionType(val: unknown): TransactionType {
  return typeof val === 'string' && VALID_TRANSACTION_TYPES.includes(val as TransactionType)
    ? (val as TransactionType)
    : 'Sale';
}

function toNullableNumber(val: unknown): number | null {
  if (val === null || val === undefined || val === '') return null;
  const num = Number(val);
  return Number.isFinite(num) && num > 0 ? num : null;
}

interface ProfileRow {
  id: string;
  display_name: string | null;
  whatsapp_phone: string | null;
  brand_title: string | null;
}

interface ListingRow {
  id: string;
  user_id: string;
  title: string | null;
  property_type: string | null;
  transaction_type: string | null;
  area: string | null;
  price: number | string | null;
  size: number | string | null;
  highlights: string | null;
  co_broker_name: string | null;
  co_broker_phone: string | null;
}

interface BuyerRow {
  id: string;
  user_id: string;
  buyer_name: string | null;
  area: string | null;
  property_type: string | null;
  transaction_type: string | null;
  min_area: number | string | null;
  max_budget: number | string;
}

function mapRowToListing(row: ListingRow): PropertyListing {
  return {
    id: row.id,
    type: normalizePropertyType(row.property_type),
    transactionType: normalizeTransactionType(row.transaction_type),
    title: cleanBrokenUnicode(row.title ?? ''),
    area: cleanBrokenUnicode(row.area ?? ''),
    price: toNullableNumber(row.price),
    size: toNullableNumber(row.size),
    description: cleanPropertyHighlights(row.highlights ?? ''),
    brokerName: cleanBrokenUnicode(row.co_broker_name ?? ''),
    brokerPhone: cleanBrokenUnicode(row.co_broker_phone ?? ''),
    isDuplicate: false,
    dismissed: false,
  };
}

function mapRowToBuyer(row: BuyerRow): BuyerRequest {
  const numericBudget = Number(row.max_budget);
  return {
    id: row.id,
    name: cleanBrokenUnicode(row.buyer_name ?? ''),
    area: cleanBrokenUnicode(row.area ?? ''),
    type: normalizePropertyType(row.property_type),
    transactionType: normalizeTransactionType(row.transaction_type),
    maxBudget: Number.isFinite(numericBudget) ? numericBudget : 0,
    minArea: toNullableNumber(row.min_area),
  };
}

const PROFILE_SELECT = 'id, display_name, whatsapp_phone, brand_title';
const LISTING_SELECT =
  'id, user_id, title, property_type, transaction_type, area, price, size, highlights, co_broker_name, co_broker_phone';
const BUYER_SELECT =
  'id, user_id, buyer_name, area, property_type, transaction_type, min_area, max_budget';

export async function fetchUserProfile(
  userId: string,
  fallbackDisplayName: string
): Promise<BrokerProfile> {
  const { data, error } = await supabase
    .from('profiles')
    .select(PROFILE_SELECT)
    .eq('id', userId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  if (data) {
    const row = data as ProfileRow;
    return {
      displayName: cleanBrokenUnicode(row.display_name ?? '') || fallbackDisplayName,
      phone: cleanBrokenUnicode(row.whatsapp_phone ?? ''),
      brandTitle: cleanBrokenUnicode(row.brand_title ?? ''),
    };
  }

  const initialProfile: BrokerProfile = {
    displayName: fallbackDisplayName,
    phone: '',
    brandTitle: '',
  };

  const { error: upsertError } = await supabase.from('profiles').upsert(
    {
      id: userId,
      display_name: initialProfile.displayName,
      whatsapp_phone: initialProfile.phone,
      brand_title: initialProfile.brandTitle,
    },
    { onConflict: 'id' }
  );

  if (upsertError) {
    throw upsertError;
  }

  return initialProfile;
}

export async function upsertUserProfile(
  userId: string,
  profile: BrokerProfile
): Promise<BrokerProfile> {
  const cleaned: BrokerProfile = {
    displayName: cleanBrokenUnicode(profile.displayName.trim()),
    phone: cleanBrokenUnicode(profile.phone.trim()),
    brandTitle: cleanBrokenUnicode(profile.brandTitle.trim()),
  };

  const { error } = await supabase.from('profiles').upsert(
    {
      id: userId,
      display_name: cleaned.displayName,
      whatsapp_phone: cleaned.phone,
      brand_title: cleaned.brandTitle,
    },
    { onConflict: 'id' }
  );

  if (error) {
    throw error;
  }

  return cleaned;
}

export async function fetchUserListings(userId: string): Promise<PropertyListing[]> {
  const { data, error } = await supabase
    .from('listings')
    .select(LISTING_SELECT)
    .eq('user_id', userId);

  if (error) {
    throw error;
  }

  const mapped = ((data ?? []) as ListingRow[]).map(mapRowToListing);
  return recomputeDuplicates(mapped);
}

export async function replaceUserListings(
  userId: string,
  nextListings: PropertyListing[]
): Promise<PropertyListing[]> {
  const { error: deleteError } = await supabase.from('listings').delete().eq('user_id', userId);
  if (deleteError) {
    throw deleteError;
  }

  if (nextListings.length === 0) {
    return [];
  }

  const normalizedListings = recomputeDuplicates(
    nextListings.map((item) => ({
      ...item,
      id: generateUuid(),
      title: cleanBrokenUnicode(item.title),
      area: cleanBrokenUnicode(item.area),
      description: cleanPropertyHighlights(item.description),
      brokerName: cleanBrokenUnicode(item.brokerName),
      brokerPhone: cleanBrokenUnicode(item.brokerPhone),
    }))
  );

  const rows = normalizedListings.map((item) => ({
    id: item.id,
    user_id: userId,
    title: item.title,
    property_type: item.type,
    transaction_type: item.transactionType,
    area: item.area,
    price: item.price !== null ? Math.round(item.price) : null,
    size: item.size !== null ? Math.round(item.size) : null,
    highlights: item.description,
    co_broker_name: item.brokerName,
    co_broker_phone: item.brokerPhone,
  }));

  const { data, error: insertError } = await supabase
    .from('listings')
    .insert(rows)
    .select(LISTING_SELECT);

  if (insertError) {
    throw insertError;
  }

  return recomputeDuplicates(((data ?? []) as ListingRow[]).map(mapRowToListing));
}

export async function updateUserListing(
  userId: string,
  listingId: string,
  updates: Partial<PropertyListing>
): Promise<void> {
  const dbUpdates: Record<string, unknown> = {};
  if (updates.title !== undefined) dbUpdates.title = cleanBrokenUnicode(updates.title);
  if (updates.type !== undefined) dbUpdates.property_type = updates.type;
  if (updates.transactionType !== undefined) dbUpdates.transaction_type = updates.transactionType;
  if (updates.area !== undefined) dbUpdates.area = cleanBrokenUnicode(updates.area);
  if (updates.price !== undefined) {
    dbUpdates.price = updates.price !== null ? Math.round(updates.price) : null;
  }
  if (updates.size !== undefined) {
    dbUpdates.size = updates.size !== null ? Math.round(updates.size) : null;
  }
  if (updates.description !== undefined) {
    dbUpdates.highlights = cleanPropertyHighlights(updates.description);
  }
  if (updates.brokerName !== undefined) {
    dbUpdates.co_broker_name = cleanBrokenUnicode(updates.brokerName);
  }
  if (updates.brokerPhone !== undefined) {
    dbUpdates.co_broker_phone = cleanBrokenUnicode(updates.brokerPhone);
  }

  if (Object.keys(dbUpdates).length === 0) {
    return;
  }

  const { error } = await supabase
    .from('listings')
    .update(dbUpdates)
    .eq('id', listingId)
    .eq('user_id', userId);

  if (error) {
    throw error;
  }
}

export async function deleteUserListing(userId: string, listingId: string): Promise<void> {
  const { error } = await supabase
    .from('listings')
    .delete()
    .eq('id', listingId)
    .eq('user_id', userId);

  if (error) {
    throw error;
  }
}

export async function fetchUserBuyers(userId: string): Promise<BuyerRequest[]> {
  const { data, error } = await supabase
    .from('buyer_requests')
    .select(BUYER_SELECT)
    .eq('user_id', userId);

  if (error) {
    throw error;
  }

  return ((data ?? []) as BuyerRow[]).map(mapRowToBuyer);
}

export async function createUserBuyer(
  userId: string,
  buyer: Omit<BuyerRequest, 'id'>
): Promise<BuyerRequest> {
  const newId = generateUuid();
  const payload = {
    id: newId,
    user_id: userId,
    buyer_name: cleanBrokenUnicode(buyer.name.trim()),
    area: cleanBrokenUnicode(buyer.area.trim()),
    property_type: buyer.type,
    transaction_type: buyer.transactionType,
    min_area: buyer.minArea != null && buyer.minArea > 0 ? Math.round(buyer.minArea) : null,
    max_budget: Math.round(buyer.maxBudget),
  };

  const { data, error } = await supabase
    .from('buyer_requests')
    .insert(payload)
    .select(BUYER_SELECT)
    .single();

  if (error) {
    throw error;
  }

  return mapRowToBuyer(data as BuyerRow);
}

export async function updateUserBuyer(
  userId: string,
  buyerId: string,
  buyer: Omit<BuyerRequest, 'id'>
): Promise<BuyerRequest> {
  const payload = {
    buyer_name: cleanBrokenUnicode(buyer.name.trim()),
    area: cleanBrokenUnicode(buyer.area.trim()),
    property_type: buyer.type,
    transaction_type: buyer.transactionType,
    min_area: buyer.minArea != null && buyer.minArea > 0 ? Math.round(buyer.minArea) : null,
    max_budget: Math.round(buyer.maxBudget),
  };

  const { data, error } = await supabase
    .from('buyer_requests')
    .update(payload)
    .eq('id', buyerId)
    .eq('user_id', userId)
    .select(BUYER_SELECT)
    .single();

  if (error) {
    throw error;
  }

  return mapRowToBuyer(data as BuyerRow);
}

export async function deleteUserBuyer(userId: string, buyerId: string): Promise<void> {
  const { error } = await supabase
    .from('buyer_requests')
    .delete()
    .eq('id', buyerId)
    .eq('user_id', userId);

  if (error) {
    throw error;
  }
}
