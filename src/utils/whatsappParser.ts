import {
  BrokerProfile,
  BuyerRequest,
  Language,
  PropertyListing,
  PropertyType,
  TransactionType,
} from '../types/safqa';

export const DEFAULT_RAW_BATCH = `🔥 لقطة شقة 165م في التجمع الخامس تشطيب الترا سوبر لوكس 3 غرف نوم و2 حمام فيو حديقة السعر 3 مليون و500 للتواصل أ/ أحمد 01012345678

دوبلكس 240م بحديقة خاصة 60م في الشيخ زايد كمبوند قريب من هايبر وان نص تشطيب مطلوب 6.2M للتواصل أ/ طارق 01123456789

شقة للبيع 165م التجمع الخامس الترا سوبر لوكس 3 غرف السعر 3 مليون و500 ألف م/ خالد 01234567890

فيلا مستقلة 320م للبيع في مدينتي تشطيب كامل جاهزة للمعاينة السعر خاص للتواصل أ/ هاني 01555667788`;

export const INITIAL_PROFILE: BrokerProfile = {
  displayName: 'كريم منصور',
  phone: '01001234567',
  brandTitle: 'Mansour Real Estate',
};

export const INITIAL_BUYERS: BuyerRequest[] = [
  {
    id: 'buyer-1',
    name: 'أحمد سامي - مشتري التجمع',
    area: 'التجمع الخامس',
    type: 'Apartment',
    transactionType: 'Sale',
    maxBudget: 4000000,
  },
  {
    id: 'buyer-2',
    name: 'سارة محمود',
    area: 'الشيخ زايد',
    type: 'Duplex',
    transactionType: 'Sale',
    maxBudget: 6500000,
  },
  {
    id: 'buyer-3',
    name: 'طارق حسن',
    area: 'المعادي',
    type: 'Apartment',
    transactionType: 'Sale',
    maxBudget: 3000000,
  },
  {
    id: 'buyer-4',
    name: 'نهى عبد الله',
    area: 'مدينتي',
    type: 'Villa',
    transactionType: 'Sale',
    maxBudget: 11000000,
  },
];

export const INITIAL_LISTINGS: PropertyListing[] = [
  {
    id: 'listing-1',
    type: 'Apartment',
    transactionType: 'Sale',
    title: 'شقة للبيع — التجمع الخامس',
    area: 'التجمع الخامس',
    price: 3500000,
    size: 165,
    description:
      'تشطيب الترا سوبر لوكس، 3 غرف نوم، 2 حمام، فيو مفتوح على حديقة، استلام فوري.',
    brokerName: 'أ/ أحمد',
    brokerPhone: '01012345678',
    isDuplicate: false,
  },
  {
    id: 'listing-2',
    type: 'Duplex',
    transactionType: 'Sale',
    title: 'دوبلكس بحديقة — الشيخ زايد',
    area: 'الشيخ زايد',
    price: 6200000,
    size: 240,
    description: 'كمبوند هادئ قريب من هايبر وان، حديقة خاصة 60م، نص تشطيب.',
    brokerName: 'أ/ طارق',
    brokerPhone: '01123456789',
    isDuplicate: false,
  },
  {
    id: 'listing-3',
    type: 'Apartment',
    transactionType: 'Sale',
    title: 'شقة للبيع — التجمع الخامس',
    area: 'التجمع الخامس',
    price: 3500000,
    size: 165,
    description: 'شقة 165م بالتجمع الخامس الترا سوبر لوكس 3 غرف.',
    brokerName: 'م/ خالد',
    brokerPhone: '01234567890',
    isDuplicate: true,
  },
  {
    id: 'listing-4',
    type: 'Villa',
    transactionType: 'Sale',
    title: 'فيلا مستقلة — مدينتي',
    area: 'مدينتي',
    price: null,
    size: 320,
    description: 'فيلا مستقلة موقع مميز في مدينتي، تشطيب كامل، جاهزة للمعاينة.',
    brokerName: 'أ/ هاني',
    brokerPhone: '01555667788',
    isDuplicate: false,
  },
];

export function generateUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function cleanBrokenUnicode(input: string): string {
  return stripLoneSurrogates(input)
    .replace(/\uFFFD/g, '')
    .replace(/[\u200E\u200F\u202A-\u202E\uFEFF]/g, '');
}

export function normalizeDigits(input: string): string {
  return input
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
}

const KNOWN_AREAS: Array<{ canonical: string; patterns: string[] }> = [
  { canonical: 'التجمع الخامس', patterns: ['التجمع الخامس', 'بالتجمع الخامس', 'التجمع', 'اللوتس', 'الأندلس', 'بيت الوطن', 'النرجس', 'new cairo', '5th settlement'] },
  { canonical: 'الشيخ زايد', patterns: ['الشيخ زايد', 'زايد', 'sheikh zayed', 'zayed'] },
  { canonical: 'مدينتي', patterns: ['مدينتي', 'madinaty'] },
  { canonical: 'دجلة المعادي', patterns: ['دجلة المعادي', 'دجله المعادي', 'دجلة'] },
  { canonical: 'زهراء المعادي', patterns: ['زهراء المعادي'] },
  { canonical: 'المعادي', patterns: ['المعادي', 'maadi'] },
  { canonical: 'الرحاب', patterns: ['الرحاب', 'rehab'] },
  { canonical: 'العاصمة الإدارية', patterns: ['العاصمة الإدارية', 'العاصمة الادارية', 'العاصمة', 'new capital'] },
  { canonical: '6 أكتوبر', patterns: ['6 أكتوبر', '6 اكتوبر', 'حدائق أكتوبر', 'حدائق اكتوبر', 'أكتوبر', 'اكتوبر', 'october'] },
  { canonical: 'مصر الجديدة', patterns: ['مصر الجديدة', 'heliopolis'] },
  { canonical: 'مدينة نصر', patterns: ['مدينة نصر', 'nasr city'] },
  { canonical: 'المهندسين', patterns: ['المهندسين', 'mohandessin'] },
  { canonical: 'الدقي', patterns: ['الدقي', 'dokki'] },
  { canonical: 'الزمالك', patterns: ['الزمالك', 'zamalek'] },
  { canonical: 'المقطم', patterns: ['المقطم', 'mokattam'] },
  { canonical: 'الشروق', patterns: ['الشروق', 'shorouk'] },
  { canonical: 'العبور', patterns: ['العبور', 'obour'] },
  { canonical: 'المستقبل سيتي', patterns: ['المستقبل سيتي', 'مدينة المستقبل', 'mostakbal'] },
  { canonical: 'الساحل الشمالي', patterns: ['الساحل الشمالي', 'الساحل', 'العلمين', 'north coast'] },
  { canonical: 'العين السخنة', patterns: ['العين السخنة', 'السخنة', 'sokhna'] },
  { canonical: 'حدائق الأهرام', patterns: ['حدائق الأهرام', 'حدائق الاهرام'] },
];

const PROPERTY_TYPE_KEYWORDS = [
  'شقة',
  'شقه',
  'شقق',
  'دوبلكس',
  'فيلا',
  'فيللا',
  'فيلات',
  'توين هاوس',
  'تاون هاوس',
  'بنتهاوس',
  'استوديو',
  'ستوديو',
  'روف',
  'محل',
  'مكتب',
  'اداري',
  'إداري',
  'تجاري',
  'عيادة',
  'عياده',
  'ارض',
  'أرض',
  'عمارة',
  'عماره',
  'شاليه',
  'وحدة',
  'وحده',
  'apartment',
  'flat',
  'duplex',
  'villa',
  'townhouse',
  'twin house',
  'penthouse',
  'studio',
  'commercial',
  'office',
  'chalet',
];

const BROKER_NAME_STOPWORDS = new Set(
  [
    'الخامس',
    'الأول',
    'الاول',
    'الثالث',
    'دجلة',
    'دجله',
    'المعادي',
    'التجمع',
    'زايد',
    'الشيخ',
    'مدينتي',
    'الرحاب',
    'العاصمة',
    'اكتوبر',
    'أكتوبر',
    'مصر',
    'حديقة',
    'حديقه',
    'فيو',
    'تشطيب',
    'لوكس',
    'سوبر',
    'الترا',
    'غرف',
    'حمام',
    'مطبخ',
    'ريسبشن',
    'مباشر',
    'مباشرة',
    'فوري',
    'استلام',
    'كاش',
    'تقسيط',
    'مقدم',
    'قسط',
    'جنيه',
    'مليون',
    'الف',
    'ألف',
    'متر',
    'السعر',
    'خاص',
    'عند',
    'الطلب',
    'المعاينة',
    'المعاينه',
    'للمعاينة',
    'للمعاينه',
    'للتواصل',
    'تواصل',
    'اتصل',
    'واتس',
    'واتساب',
    'فون',
    'تليفون',
    'هاتف',
    'رقم',
    'موبايل',
    'مع',
    'على',
    'علي',
    'من',
    'في',
    'عن',
    'المالك',
    'شقة',
    'شقه',
    'فيلا',
    'دوبلكس',
    'محل',
    'مكتب',
    'للبيع',
    'للايجار',
    'للإيجار',
    'المكتب',
    'الشركة',
    'الشركه',
  ].map((w) => normalizeArabic(w))
);

export function normalizeArabic(text: string): string {
  return cleanBrokenUnicode(text)
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[\u064B-\u065F]/g, '')
    .trim();
}

export function areasMatch(listingArea: string, buyerArea: string): boolean {
  const a = normalizeArabic(listingArea);
  const b = normalizeArabic(buyerArea);
  if (!a || !b) return false;
  return a === b || a.includes(b) || b.includes(a);
}

export function doesListingMatchBuyer(
  listing: PropertyListing,
  buyer: BuyerRequest
): boolean {
  if (listing.dismissed || listing.price === null) {
    return false;
  }
  if (
    buyer.type !== listing.type ||
    buyer.transactionType !== listing.transactionType ||
    !areasMatch(listing.area, buyer.area) ||
    listing.price > buyer.maxBudget
  ) {
    return false;
  }
  if (buyer.minArea != null && buyer.minArea > 0) {
    if (listing.size === null || listing.size < buyer.minArea) {
      return false;
    }
  }
  return true;
}

export function getBuyerMatchesForListing(
  listing: PropertyListing,
  buyers: BuyerRequest[]
): BuyerRequest[] {
  return buyers.filter((buyer) => doesListingMatchBuyer(listing, buyer));
}

export function getMatchCountForBuyer(
  buyer: BuyerRequest,
  listings: PropertyListing[]
): number {
  return listings.filter((listing) => doesListingMatchBuyer(listing, buyer)).length;
}

export function formatBuyerShortName(fullName: string): string {
  const dashIdx = fullName.indexOf(' - ');
  return dashIdx > -1 ? fullName.slice(0, dashIdx).trim() : fullName.trim();
}

export function formatBudgetRange(maxBudget: number): string {
  const millions = maxBudget / 1_000_000;
  if (millions >= 1) {
    const low = Math.max(0.5, Number((millions - 1).toFixed(1)));
    const high = Number(millions.toFixed(1));
    return `${low}M–${high}M`;
  }
  return `${maxBudget.toLocaleString('en-US')} EGP`;
}

export function formatPriceEGP(price: number | null, lang: Language = 'en'): string {
  if (price === null || price <= 0) {
    return lang === 'ar' ? 'السعر عند الطلب' : 'Price on Request';
  }
  return lang === 'ar'
    ? `${price.toLocaleString('en-US')} جنيه`
    : `${price.toLocaleString('en-US')} EGP`;
}

export function formatPriceArabic(price: number | null): string {
  if (price === null || price <= 0) {
    return 'السعر عند الطلب';
  }
  return `${price.toLocaleString('en-US')} جنيه`;
}

export function formatSizeSqm(size: number | null, lang: Language = 'en'): string {
  if (size === null || size <= 0) {
    return '—';
  }
  return lang === 'ar' ? `${size} م²` : `${size} sqm`;
}

export function formatSizeArabic(size: number | null): string {
  if (size === null || size <= 0) {
    return 'غير محددة';
  }
  return `${size} متر`;
}

export function formatEgyptianWaNumber(phone: string): string {
  const digits = normalizeDigits(phone).replace(/\D/g, '');
  if (digits.startsWith('20')) {
    return digits;
  }
  if (digits.startsWith('01')) {
    return `2${digits}`;
  }
  if (digits.startsWith('1') && digits.length === 10) {
    return `20${digits}`;
  }
  return digits.startsWith('0') ? `2${digits}` : digits;
}

export function cleanBrokerNameForGreeting(rawName: string): string {
  return (
    cleanBrokenUnicode(rawName)
      .replace(/^(?:أ\/|أ\.|م\/|م\.|استاذ|أستاذ|مهندس)\s*/i, '')
      .trim() || rawName
  );
}

export function stripLoneSurrogates(input: string): string {
  const maybeWellFormed = input as string & { toWellFormed?: () => string };
  if (typeof maybeWellFormed.toWellFormed === 'function') {
    return maybeWellFormed.toWellFormed();
  }
  return input.replace(
    /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?:[^\uD800-\uDBFF]|^)[\uDC00-\uDFFF]/g,
    (match) => (match.length === 2 ? match[0] : '')
  );
}

export function safeEncodeURIComponent(input: string): string {
  return encodeURIComponent(cleanBrokenUnicode(input));
}

export function buildCoBrokerWhatsAppUrl(listing: PropertyListing): string {
  const waPhone = formatEgyptianWaNumber(listing.brokerPhone);
  const cleanName = cleanBrokerNameForGreeting(listing.brokerName);
  const text = `أهلاً يا أستاذ ${cleanName}، بخصوص عرض ${listing.title} المتاح مع حضرتك، هل لسه متاح للمعاينة؟`;
  return `https://wa.me/${waPhone}?text=${safeEncodeURIComponent(text)}`;
}

export function buildWhatsAppMessage(
  listing: PropertyListing,
  profile: BrokerProfile
): string {
  const cleanSpecs = cleanPropertyHighlights(listing.description);
  const lines = [
    listing.title,
    `المساحة: ${formatSizeArabic(listing.size)}`,
    `السعر: ${formatPriceArabic(listing.price)}`,
    `التفاصيل: ${cleanSpecs}`,
    '',
    'للتواصل والمعاينة:',
    profile.brandTitle.trim()
      ? `${profile.displayName} — ${profile.brandTitle}`
      : profile.displayName,
    ...(profile.phone.trim() ? [profile.phone.trim()] : []),
  ];
  return lines.join('\n');
}

function hasPropertyTypeKeyword(text: string): boolean {
  const norm = normalizeArabic(text);
  return PROPERTY_TYPE_KEYWORDS.some((kw) => norm.includes(normalizeArabic(kw)));
}

function hasKnownArea(text: string): boolean {
  const norm = normalizeArabic(text);
  return KNOWN_AREAS.some((entry) =>
    entry.patterns.some((pattern) => norm.includes(normalizeArabic(pattern)))
  );
}

export function isWantedBuyerRequest(text: string): boolean {
  const cleaned = normalizeDigits(cleanBrokenUnicode(text))
    .replace(/^[\p{Emoji_Presentation}\p{Extended_Pictographic}\s🔥⚡✨🏠🏡📍📞📲☎️]+/gu, '')
    .trim();
  const norm = normalizeArabic(cleaned);
  if (!norm) return false;

  // "مطلوب 6.2M" or "مطلوب 3 مليون" means asking price, NOT a buyer request
  if (/^مطلوب\s*\d/.test(norm)) {
    return false;
  }

  // Starts with wanted / buyer-request framing
  if (
    /^(?:مطلوب|محتاج|محتاجين|عايز|عايزين|بدور علي|نبحث عن|ابحث عن|عميل جاد|مشتري جاد|wanted|looking for)\b/i.test(
      norm
    ) ||
    /^(?:مطلوب|محتاج|محتاجين|عايز|عايزين|بدور علي|نبحث عن|ابحث عن)(?:\s|$)/.test(norm)
  ) {
    return true;
  }

  // Contains explicit "مطلوب <propertyType>" or "محتاج <propertyType>" in opening sentence
  const head = norm.slice(0, 90);
  if (
    /(?:مطلوب|محتاج|عايز|بدور علي)\s+(?:بشكل عاجل\s+|فورا\s+)?(?:شقه|فيلا|دوبلكس|توين|تاون|محل|مكتب|روف|شاليه|ارض|عماره|وحده|بنتهاوس|استوديو|للايجار|للشراء|شراء)/.test(
      head
    )
  ) {
    return true;
  }

  return false;
}

export function isPropertyListingMessage(text: string): boolean {
  const cleaned = cleanBrokenUnicode(text)
    .replace(/[\p{Emoji_Presentation}\p{Extended_Pictographic}]/gu, '')
    .trim();
  if (cleaned.length < 12) return false;

  if (!hasPropertyTypeKeyword(cleaned)) {
    return false;
  }

  const norm = normalizeArabic(cleaned);
  const hasPriceSignal =
    detectPrice(cleaned) !== null ||
    norm.includes('السعر') ||
    norm.includes('سعر') ||
    norm.includes('مليون') ||
    norm.includes('الف') ||
    norm.includes('كاش') ||
    norm.includes('تقسيط') ||
    norm.includes('مقدم') ||
    norm.includes('عند الطلب');

  const hasAreaOrSizeSignal = detectSize(cleaned) !== null || hasKnownArea(cleaned);

  return hasPriceSignal || hasAreaOrSizeSignal;
}

function detectType(text: string): PropertyType {
  const norm = normalizeArabic(text);
  if (norm.includes('دوبلكس') || norm.includes('duplex')) return 'Duplex';
  if (
    norm.includes('فيلا') ||
    norm.includes('فيللا') ||
    norm.includes('فيلات') ||
    norm.includes('توين هاوس') ||
    norm.includes('تاون هاوس') ||
    norm.includes('villa') ||
    norm.includes('townhouse')
  ) {
    return 'Villa';
  }
  if (
    norm.includes('محل') ||
    norm.includes('مكتب') ||
    norm.includes('اداري') ||
    norm.includes('تجاري') ||
    norm.includes('عياده') ||
    norm.includes('commercial') ||
    norm.includes('office')
  ) {
    return 'Commercial';
  }
  return 'Apartment';
}

function detectTransactionType(text: string): TransactionType {
  const norm = normalizeArabic(text);
  if (
    norm.includes('للايجار') ||
    norm.includes('ايجار') ||
    norm.includes('for rent') ||
    /\brent\b/.test(norm)
  ) {
    return 'Rent';
  }
  return 'Sale';
}

function detectArea(text: string): string {
  const norm = normalizeArabic(text);
  for (const entry of KNOWN_AREAS) {
    for (const pattern of entry.patterns) {
      if (norm.includes(normalizeArabic(pattern))) {
        return entry.canonical;
      }
    }
  }
  const fiMatch = cleanBrokenUnicode(text).match(/(?:في|بـ)\s+([^\d،,\.\n]{3,28})/);
  if (fiMatch && fiMatch[1]) {
    return fiMatch[1].trim().split(/\s+/).slice(0, 3).join(' ');
  }
  return 'القاهرة الجديدة';
}

function detectSize(text: string): number | null {
  const normalized = normalizeDigits(cleanBrokenUnicode(text));
  // Matches 260م, 260 م, 260متر, 260 متر, 260م², 260 sqm, 260m2 without ASCII \b trap
  const sizeMatch = normalized.match(
    /(\d{2,4})\s*(?:متر|م²|م2|م(?![\u0600-\u06FFa-zA-Z0-9])|sqm|m2|m²)/i
  );
  if (sizeMatch) {
    const val = Number(sizeMatch[1]);
    if (val >= 25 && val <= 10000) return val;
  }
  return null;
}

function detectPrice(text: string): number | null {
  const normalized = normalizeDigits(cleanBrokenUnicode(text));
  const norm = normalizeArabic(normalized);
  if (
    norm.includes('السعر خاص') ||
    norm.includes('عند الطلب') ||
    norm.includes('price on request')
  ) {
    return null;
  }

  const millionAndThousand = normalized.match(
    /(\d+(?:[.,]\d+)?)\s*(?:مليون|million)\s*و\s*(\d{1,3})\s*(?:ألف|الف|k)?/i
  );
  if (millionAndThousand) {
    const millions = parseFloat(millionAndThousand[1].replace(',', '.'));
    const extra = parseFloat(millionAndThousand[2]);
    const addValue = extra < 1000 ? extra * 1000 : extra;
    return Math.round(millions * 1_000_000 + addValue);
  }

  const millionOnly = normalized.match(/(\d+(?:[.,]\d+)?)\s*(?:مليون|M(?![a-zA-Z])|million)/i);
  if (millionOnly) {
    const millions = parseFloat(millionOnly[1].replace(',', '.'));
    return Math.round(millions * 1_000_000);
  }

  const thousandOnly = normalized.match(/(\d+(?:[.,]\d+)?)\s*(?:ألف|الف|k(?![a-zA-Z]))/i);
  if (thousandOnly) {
    const k = parseFloat(thousandOnly[1].replace(',', '.'));
    return Math.round(k * 1_000);
  }

  const rawPrice = normalized.match(/\b(\d{1,3}(?:,\d{3}){1,2}|\d{5,8})\b/);
  if (rawPrice) {
    const cleaned = Number(rawPrice[1].replace(/,/g, ''));
    if (!rawPrice[1].startsWith('01') && cleaned >= 5_000 && cleaned <= 500_000_000) {
      return cleaned;
    }
  }

  return null;
}

function extractPhone(text: string, fallbackSender?: string): string {
  const normalized = normalizeDigits(cleanBrokenUnicode(text));
  const match = normalized.match(/(?:\+?20\s?|0)?(1[0125]\d[\s-]?\d{3}[\s-]?\d{4}|\d{10,13})/);
  if (match) {
    return match[0].replace(/[\s-]/g, '');
  }
  if (fallbackSender) {
    const senderNorm = normalizeDigits(cleanBrokenUnicode(fallbackSender));
    const senderMatch = senderNorm.match(/(?:\+?20\s?|0)?(1[0125]\d[\s-]?\d{3}[\s-]?\d{4}|\d{10,13})/);
    if (senderMatch) {
      return senderMatch[0].replace(/[\s-]/g, '');
    }
  }
  return '01000000000';
}

function isValidBrokerNameCandidate(candidate: string): boolean {
  const cleaned = cleanBrokenUnicode(candidate).replace(/\d+/g, '').trim();
  if (cleaned.length < 2) return false;
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length === 0) return false;
  // Strip prefix like أ/ or م/ to inspect actual name words
  const meaningfulWords = words.filter(
    (w) => !/^(?:أ\/|أ\.|م\/|م\.|ا\/)$/i.test(w)
  );
  if (meaningfulWords.length === 0) return false;
  return !meaningfulWords.every((w) => BROKER_NAME_STOPWORDS.has(normalizeArabic(w)));
}

function cleanSenderName(rawSender?: string): string | null {
  if (!rawSender) return null;
  const cleaned = cleanBrokenUnicode(rawSender)
    .replace(/^[\s~]+/, '')
    .trim();
  if (!cleaned) return null;
  // If sender is purely a phone number (e.g., +20 101 234 5678), don't treat it as a name
  const digitsOnly = normalizeDigits(cleaned).replace(/[\s+\-()]/g, '');
  if (/^\d{8,15}$/.test(digitsOnly)) {
    return null;
  }
  return cleaned;
}

function extractBrokerName(text: string, fallbackSender?: string): string {
  const cleanedText = cleanBrokenUnicode(text);

  // 1. Explicit broker title prefix in message body: أ/ أحمد, م/ خالد, أ. طارق, أستاذ ..., مهندس ...
  const prefixMatch = cleanedText.match(
    /((?:أ\/|أ\.|م\/|م\.|أستاذ|استاذ|مهندس|كابتن)\s*[\u0600-\u06FFa-zA-Z]{2,}(?:\s+[\u0600-\u06FFa-zA-Z]{2,})?)/
  );
  if (prefixMatch && prefixMatch[1]) {
    const candidate = prefixMatch[1].replace(/\d+/g, '').trim();
    if (isValidBrokerNameCandidate(candidate)) {
      return candidate;
    }
  }

  // 2. Explicit contact phrase (للتواصل / تواصل / الاتصال / كلمني) NOT bare "مع"
  const contactMatch = cleanedText.match(
    /(?:للتواصل|تواصل|الاتصال|كلمني)\s*(?:مع)?\s*[:\-]?\s*([\u0600-\u06FFa-zA-Z]{2,}(?:\s+[\u0600-\u06FFa-zA-Z]{2,})?)/
  );
  if (contactMatch && contactMatch[1]) {
    const candidate = contactMatch[1].replace(/\d+/g, '').trim();
    if (isValidBrokerNameCandidate(candidate)) {
      return candidate;
    }
  }

  // 3. WhatsApp sender header name (e.g. "] أ/ محمود عقارات:")
  const senderName = cleanSenderName(fallbackSender);
  if (senderName) {
    return senderName;
  }

  return 'وسيط مشارك';
}

export function cleanPropertyHighlights(text: string): string {
  const normalized = normalizeDigits(cleanBrokenUnicode(text));

  let cleaned = normalized
    // Strip explicit price phrases with labels (e.g., "السعر المطلوب 3 مليون و400 ألف", "السعر 3 مليون و500", "السعر خاص")
    .replace(
      /(?:السعر\s+(?:المطلوب|النهائي|الاجمالي|الإجمالي|كاش|خاص|عند\s+الطلب)|سعر\s+(?:البيع|المتر|الوحدة)|السعر|سعرها|سعره|asking\s+price|total\s+price)\s*[:\-]?\s*(?:خاص|عند\s+الطلب|كاش|نهائي|قابل\s+للتفاوض|\d+(?:[.,]\d+)?\s*(?:مليون|million|m(?![a-zA-Z])|ألف|الف|k(?![a-zA-Z]))?(?:\s*و\s*\d+(?:[.,]\d+)?\s*(?:ألف|الف|k(?![a-zA-Z]))?)?(?:\s*(?:جنيه|ج\.م|جم|egp))?|\d{1,3}(?:,\d{3})+|\d{5,8})?(?:\s*(?:جنيه|ج\.م|جم|egp|كاش|نهائي|قابل\s+للتفاوض))?/gi,
      ''
    )
    // Strip "مطلوب 6.2M" / "مطلوب 3 مليون و500" / "بسعر 4 مليون" / "بسعر لقطة"
    .replace(
      /(?:مطلوب\s+سعر|مطلوب|بسعر)\s*[:\-]?\s*(?:\d+(?:[.,]\d+)?\s*(?:مليون|million|m(?![a-zA-Z])|ألف|الف|k(?![a-zA-Z]))?(?:\s*و\s*\d+(?:[.,]\d+)?\s*(?:ألف|الف|k(?![a-zA-Z]))?)?(?:\s*(?:جنيه|ج\.م|جم|egp))?|\d{1,3}(?:,\d{3})+|\d{5,8}|لقطة|لقطه|مغري|خاص|ممتاز|مميز)(?:\s*(?:جنيه|ج\.م|جم|egp|كاش|نهائي|قابل\s+للتفاوض))?/gi,
      ''
    )
    // Strip standalone price numbers like "3 مليون و400 ألف جنيه", "6.2M", "3,500,000 جنيه"
    .replace(
      /\d+(?:[.,]\d+)?\s*(?:مليون|million)(?:\s*و\s*\d+(?:[.,]\d+)?\s*(?:ألف|الف|k(?![a-zA-Z]))?)?(?:\s*(?:جنيه|ج\.م|جم|egp|كاش|نهائي|قابل\s+للتفاوض))?/gi,
      ''
    )
    .replace(/\b\d+(?:[.,]\d+)?\s*M(?![a-zA-Z])/g, '')
    .replace(/\b\d{1,3}(?:,\d{3}){1,2}\s*(?:جنيه|ج\.م|جم|egp)\b/gi, '')
    // Strip promo fluff ("لقطة للبيع", "لقطة", "فرصة لا تعوض", "عرض حصري", "أقل من سعر السوق", "hot deal")
    .replace(/(?:لقطة|لقطه)\s*(?:للبيع|للايجار|للإيجار|حقيقية|حقيقيه|بجد)?/gi, '')
    .replace(/(?:فرصة|فرصه)\s*(?:لا\s+تعوض|حقيقية|حقيقيه|للبيع|ممتازة|ممتازه)?/gi, '')
    .replace(/عرض\s*(?:حصري|مميز|خاص|لقطة|لقطه)/gi, '')
    .replace(/(?:بأقل|باقل|أقل|اقل)\s+من\s+(?:سعر\s+)?السوق/gi, '')
    .replace(/(?:حصرياً|حصريا|للبيع\s+العاجل|عاجل)/gi, '')
    .replace(/\b(?:hot\s+deal|great\s+deal|special\s+offer|best\s+price)\b/gi, '')
    // Clean up redundant separators and spacing left behind
    .replace(/[🔥⚡✨🏠🏡📍📞📲☎️]+/gu, '')
    .replace(/\s*[،,]\s*[،,]+\s*/g, '، ')
    .replace(/^[\s،,.\-—:]+|[\s،,\-—:]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) {
    cleaned = 'وحدة مميزة متاحة للمعاينة، التفاصيل الكاملة متوفرة عند الطلب.';
  }
  if (!cleaned.endsWith('.') && !cleaned.endsWith('؟')) {
    cleaned += '.';
  }
  return cleaned;
}

function scrubDescription(text: string): string {
  const withoutHeaderAndContacts = cleanBrokenUnicode(text)
    .replace(
      /^\[?\d{1,2}\/\d{1,2}\/\d{2,4},?\s+\d{1,2}:\d{2}(?::\d{2})?(?:\s?(?:[AP]M|ص|م))?\]?\s*[-\]]?\s*[^:\n]{1,40}:\s*/i,
      ''
    )
    .replace(/(?:\+?20\s?|0)?1[0125]\d[\s-]?\d{3}[\s-]?\d{4}/g, '')
    .replace(/\b\d{10,14}\b/g, '')
    .replace(/(?:للتواصل|تواصل|كلمني|اتصل|واتساب|whatsapp|call)[\s:]*[^\n]*/gi, '')
    .replace(/(?:أ\/|م\/)\s*[\u0600-\u06FF]+\s*$/g, '');

  return cleanPropertyHighlights(withoutHeaderAndContacts);
}

function buildTitle(
  type: PropertyType,
  transactionType: TransactionType,
  area: string,
  text: string
): string {
  const norm = normalizeArabic(text);
  const txWord = transactionType === 'Rent' ? 'للإيجار' : 'للبيع';
  if (type === 'Duplex') {
    return norm.includes('حديقه') ? `دوبلكس بحديقة — ${area}` : `دوبلكس ${txWord} — ${area}`;
  }
  if (type === 'Villa') {
    return norm.includes('مستقله') ? `فيلا مستقلة — ${area}` : `فيلا ${txWord} — ${area}`;
  }
  if (type === 'Commercial') {
    return `وحدة تجارية ${txWord} — ${area}`;
  }
  return `شقة ${txWord} — ${area}`;
}

export function isDuplicateListing(
  candidate: Pick<PropertyListing, 'type' | 'transactionType' | 'area' | 'price' | 'size'>,
  existing: Pick<PropertyListing, 'type' | 'transactionType' | 'area' | 'price' | 'size'>
): boolean {
  if (candidate.type !== existing.type) return false;
  if (candidate.transactionType !== existing.transactionType) return false;
  if (!areasMatch(candidate.area, existing.area)) return false;

  if (
    candidate.price !== null &&
    candidate.price > 0 &&
    existing.price !== null &&
    existing.price > 0
  ) {
    const maxPrice = Math.max(candidate.price, existing.price);
    const diffRatio = Math.abs(candidate.price - existing.price) / maxPrice;
    return diffRatio <= 0.05;
  }

  // Fallback when both are Price on Request: check size within 5%
  if (
    candidate.price === null &&
    existing.price === null &&
    candidate.size !== null &&
    candidate.size > 0 &&
    existing.size !== null &&
    existing.size > 0
  ) {
    const maxSize = Math.max(candidate.size, existing.size);
    return Math.abs(candidate.size - existing.size) / maxSize <= 0.05;
  }

  return false;
}

export function recomputeDuplicates(listings: PropertyListing[]): PropertyListing[] {
  const seenActive: PropertyListing[] = [];
  return listings.map((item) => {
    if (item.dismissed) return item;
    const isDup = seenActive.some((prev) => isDuplicateListing(item, prev));
    if (!isDup) {
      seenActive.push(item);
    }
    return { ...item, isDuplicate: isDup };
  });
}

export function splitWhatsAppMessages(rawInput: string): Array<{ sender?: string; body: string }> {
  const trimmed = cleanBrokenUnicode(rawInput).trim();
  if (!trimmed) return [];

  const exportLineRegex =
    /^(\[?\d{1,2}\/\d{1,2}\/\d{2,4},?\s+\d{1,2}:\d{2}(?::\d{2})?(?:\s?(?:[AP]M|ص|م))?\]?\s*[-\]]?\s*)([^:\n]{1,50}):\s*(.*)$/i;
  const lines = trimmed.split(/\r?\n/);
  const hasExportTimestamps = lines.some((l) => exportLineRegex.test(l.trim()));

  if (hasExportTimestamps) {
    const messages: Array<{ sender?: string; body: string }> = [];
    let current: { sender?: string; body: string } | null = null;
    for (const line of lines) {
      const m = line.trim().match(exportLineRegex);
      if (m) {
        if (current && current.body.trim()) {
          messages.push(current);
        }
        const sender = m[2].trim();
        const body = m[3].trim();
        if (
          body &&
          !body.includes('omitted') &&
          !body.includes('Messages and calls are end-to-end encrypted')
        ) {
          current = { sender, body };
        } else {
          current = null;
        }
      } else if (current && line.trim()) {
        current.body += ' ' + line.trim();
      }
    }
    if (current && current.body.trim()) {
      messages.push(current);
    }
    return messages;
  }

  return trimmed
    .split(/\n\s*\n|^-{3,}$/m)
    .map((chunk) => chunk.trim())
    .filter((chunk) => chunk.length > 0)
    .map((body) => ({ body }));
}

export function parseWhatsAppBatch(
  rawInput: string,
  existingListings: PropertyListing[] = []
): PropertyListing[] {
  const chunks = splitWhatsAppMessages(rawInput).slice(0, 200);
  const parsed: PropertyListing[] = [];
  const activeReferencePool: PropertyListing[] = existingListings.filter(
    (item) => !item.dismissed
  );

  chunks.forEach((chunk, index) => {
    const body = cleanBrokenUnicode(chunk.body);

    // Filter 1: Ignore non-property casual chat noise
    if (!isPropertyListingMessage(body)) {
      return;
    }

    // Filter 2: Exclude "Wanted / مطلوب" buyer requests from seller inventory
    if (isWantedBuyerRequest(body)) {
      return;
    }

    const type = detectType(body);
    const transactionType = detectTransactionType(body);
    const area = detectArea(body);
    const size = detectSize(body);
    const price = detectPrice(body);
    const brokerPhone = extractPhone(body, chunk.sender);
    const brokerName = extractBrokerName(body, chunk.sender);
    const description = scrubDescription(body);
    const title = buildTitle(type, transactionType, area, body);

    const candidate: PropertyListing = {
      id: generateUuid(),
      type,
      transactionType,
      title,
      area,
      price,
      size,
      description,
      brokerName,
      brokerPhone,
      isDuplicate: false,
      dismissed: false,
      rawText: body,
    };

    const isDup = activeReferencePool.some((prev) => isDuplicateListing(candidate, prev));
    candidate.isDuplicate = isDup;
    activeReferencePool.push(candidate);

    parsed.push(candidate);
  });

  return parsed;
}

export interface PropertySpecItem {
  id: 'area' | 'rooms' | 'finishing' | 'floor';
  label: string;
  value: string;
}

export function extractPropertySpecs(listing: PropertyListing): PropertySpecItem[] {
  const source = normalizeDigits(cleanBrokenUnicode(`${listing.description} ${listing.rawText ?? ''}`));
  const norm = normalizeArabic(source);

  // 1. Total Area
  const areaValue =
    listing.size !== null && listing.size > 0 ? `${listing.size} م²` : 'غير محددة';

  // 2. Rooms & Bathrooms (or Private Garden)
  const roomsMatch = source.match(/(\d{1,2})\s*(?:غرف[ةه]?\s*(?:نوم)?|غرفة|rooms?|bedrooms?)/i);
  const bathsMatch = source.match(/(\d{1,2})\s*(?:حمام(?:ات)?|baths?|bathrooms?)/i);
  const gardenMatch = source.match(/حديق[ةه]\s*(?:خاص[ةه]\s*)?(\d{1,4})?\s*(?:م|متر)?/);

  let roomsValue = '';
  if (roomsMatch && bathsMatch) {
    roomsValue = `${roomsMatch[1]} غرف · ${bathsMatch[1]} حمام`;
  } else if (roomsMatch) {
    roomsValue = `${roomsMatch[1]} غرف نوم`;
  } else if (gardenMatch) {
    roomsValue = gardenMatch[1] ? `حديقة ${gardenMatch[1]} م²` : 'حديقة خاصة';
  } else if (listing.type === 'Villa' || listing.type === 'Duplex') {
    roomsValue = 'تقسيم عائلي واسع';
  } else {
    roomsValue = 'تصميم عملي مميز';
  }

  // 3. Finishing
  let finishingValue = 'تشطيب مميز';
  if (norm.includes('الترا سوبر لوكس') || norm.includes('الترا لوكس')) {
    finishingValue = 'الترا سوبر لوكس';
  } else if (norm.includes('سوبر لوكس')) {
    finishingValue = 'سوبر لوكس';
  } else if (norm.includes('نص تشطيب') || norm.includes('نصف تشطيب')) {
    finishingValue = 'نصف تشطيب';
  } else if (norm.includes('تشطيب كامل') || norm.includes('متشطب')) {
    finishingValue = 'تشطيب كامل';
  } else if (norm.includes('طوب احمر') || norm.includes('علي المحاره')) {
    finishingValue = 'طوب أحمر';
  } else if (norm.includes('مفروش')) {
    finishingValue = 'مفروش بالكامل';
  }

  // 4. Floor / Elevator / Status
  const floorTokens: string[] = [];
  const floorMatch = source.match(/(?:الدور|الطابق)\s+([^\s،,.]+)/);
  if (floorMatch && floorMatch[1]) {
    floorTokens.push(`الدور ${floorMatch[1]}`);
  } else if (norm.includes('ارضي')) {
    floorTokens.push('دور أرضي');
  }

  if (norm.includes('اسانسير') || norm.includes('مصعد')) {
    floorTokens.push('أسانسير');
  } else if (norm.includes('فيو مفتوح') || norm.includes('فيو حديقه')) {
    floorTokens.push('فيو مفتوح');
  } else if (norm.includes('استلام فوري')) {
    floorTokens.push('استلام فوري');
  } else if (norm.includes('كمبوند')) {
    floorTokens.push('داخل كمبوند');
  }

  const floorValue =
    floorTokens.length > 0 ? floorTokens.slice(0, 2).join(' · ') : 'جاهزة للمعاينة';

  return [
    { id: 'area', label: 'المساحة الكلية', value: areaValue },
    { id: 'rooms', label: gardenMatch && !roomsMatch ? 'الحديقة' : 'الغرف والتقسيم', value: roomsValue },
    { id: 'finishing', label: 'التشطيب', value: finishingValue },
    { id: 'floor', label: 'الدور والمزايا', value: floorValue },
  ];
}
