import { useEffect, useMemo, useState } from 'react';
import {
  BadgeCheck,
  Building2,
  Check,
  Copy,
  Download,
  EyeOff,
  Home,
  Maximize2,
  MessageCircle,
  Pencil,
  Phone,
  Share2,
  X,
} from 'lucide-react';
import { BrokerProfile, BuyerRequest, Language, PropertyListing } from '../types/safqa';
import { exportListingCardPng } from '../utils/cardCanvasExport';
import { getTranslations } from '../utils/i18n';
import {
  buildCoBrokerWhatsAppUrl,
  buildWhatsAppMessage,
  cleanPropertyHighlights,
  extractPropertySpecs,
  formatBudgetRange,
  formatBuyerShortName,
  formatPriceArabic,
  formatPriceEGP,
  formatSizeSqm,
  getBuyerMatchesForListing,
  PropertySpecItem,
  safeEncodeURIComponent,
} from '../utils/whatsappParser';

interface CardGeneratorViewProps {
  listings: PropertyListing[];
  buyers: BuyerRequest[];
  profile: BrokerProfile;
  lang: Language;
  selectedListingId: string;
  onSelectListing: (id: string) => void;
  onUpdateListing: (id: string, updates: Partial<PropertyListing>) => void;
}

export function CardGeneratorView({
  listings,
  buyers,
  profile,
  lang,
  selectedListingId,
  onSelectListing,
  onUpdateListing,
}: CardGeneratorViewProps) {
  const t = getTranslations(lang);
  const [toastMessage, setToastMessage] = useState<string>('');
  const [isExporting, setIsExporting] = useState<boolean>(false);

  const [isEditingCard, setIsEditingCard] = useState<boolean>(false);
  const [draftTitle, setDraftTitle] = useState<string>('');
  const [draftPrice, setDraftPrice] = useState<string>('');
  const [draftDescription, setDraftDescription] = useState<string>('');

  const selectableListings = useMemo(() => {
    const active = listings.filter((item) => !item.dismissed);
    const nonDuplicates = active.filter((item) => !item.isDuplicate);
    return nonDuplicates.length > 0 ? nonDuplicates : active;
  }, [listings]);

  const selectedListing = useMemo(() => {
    const found =
      listings.find((item) => item.id === selectedListingId && !item.dismissed) ??
      selectableListings[0];
    return found ?? null;
  }, [listings, selectableListings, selectedListingId]);

  useEffect(() => {
    setIsEditingCard(false);
    if (selectedListing) {
      setDraftTitle(selectedListing.title);
      setDraftPrice(selectedListing.price !== null ? String(selectedListing.price) : '');
      setDraftDescription(cleanPropertyHighlights(selectedListing.description));
    }
  }, [selectedListing?.id]);

  const matchedBuyers = useMemo(() => {
    if (!selectedListing) return [];
    return getBuyerMatchesForListing(selectedListing, buyers);
  }, [selectedListing, buyers]);

  const formattedWhatsAppText = useMemo(() => {
    if (!selectedListing) return '';
    return buildWhatsAppMessage(selectedListing, profile);
  }, [selectedListing, profile]);

  function startInlineCardEdit() {
    if (!selectedListing) return;
    setDraftTitle(selectedListing.title);
    setDraftPrice(selectedListing.price !== null ? String(selectedListing.price) : '');
    setDraftDescription(cleanPropertyHighlights(selectedListing.description));
    setIsEditingCard(true);
  }

  function saveInlineCardEdit() {
    if (!selectedListing) return;
    const trimmedTitle = draftTitle.trim();
    const trimmedDesc = draftDescription.trim();
    const parsedPrice = draftPrice.trim() === '' ? null : Number(draftPrice);

    onUpdateListing(selectedListing.id, {
      title: trimmedTitle || selectedListing.title,
      price:
        parsedPrice !== null && !Number.isNaN(parsedPrice) && parsedPrice > 0
          ? parsedPrice
          : null,
      description: trimmedDesc || selectedListing.description,
    });
    setIsEditingCard(false);
  }

  async function handleDownloadPng() {
    if (!selectedListing) return;
    setIsExporting(true);
    try {
      await exportListingCardPng(selectedListing, profile, lang);
      setToastMessage(t.generator.pngReadyToast);
    } finally {
      setIsExporting(false);
    }
  }

  async function handleCopyText() {
    if (!formattedWhatsAppText) return;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(formattedWhatsAppText);
      }
    } catch {
      // Clipboard fallback still notifies user if blocked by iframe policy
    }
    setToastMessage(t.generator.copiedToast);
  }

  if (!selectedListing) {
    return (
      <main className="flex-1 max-w-[1280px] w-full mx-auto p-6">
        <div className="bg-surface border border-silver-gray rounded-[12px] p-8 text-center">
          <h1 className="font-headline text-[20px] font-bold text-primary">
            {t.generator.noListingsTitle}
          </h1>
          <p className="font-label text-[14px] text-slate-muted mt-1">
            {t.generator.noListingsBody}
          </p>
        </div>
      </main>
    );
  }

  const matchedBuyerLabel =
    matchedBuyers.length > 0
      ? `${formatBuyerShortName(matchedBuyers[0].name)} (${formatBudgetRange(matchedBuyers[0].maxBudget)})`
      : t.generator.noActiveMatch;

  const whatsappShareUrl = `https://wa.me/?text=${safeEncodeURIComponent(formattedWhatsAppText)}`;
  const coBrokerWhatsappUrl = buildCoBrokerWhatsAppUrl(selectedListing);

  return (
    <main className="flex-1 max-w-[1280px] w-full mx-auto p-6">
      <div className="mb-6">
        <h1 className="font-headline text-[24px] leading-[32px] tracking-[-0.25px] font-bold text-primary">
          {t.generator.title}
        </h1>
        <p className="font-label text-[14px] leading-[21px] text-slate-muted">
          {t.generator.subtitle}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Listing Selector + Isolated Internal Co-Broker Reference */}
        <aside className="lg:col-span-4 flex flex-col gap-4">
          <div className="bg-surface border border-silver-gray rounded-[12px] p-5 flex flex-col gap-3">
            <h2 className="font-headline text-[18px] leading-[26px] font-semibold text-primary">
              {t.generator.selectListing}
            </h2>
            <div className="flex flex-col gap-2" role="radiogroup" aria-label={t.generator.selectListing}>
              {selectableListings.map((item) => {
                const isSelected = item.id === selectedListing.id;
                const itemMatches = getBuyerMatchesForListing(item, buyers);
                const hasMatch = !item.isDuplicate && itemMatches.length > 0;

                return (
                  <button
                    key={item.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => {
                      onSelectListing(item.id);
                      setToastMessage('');
                    }}
                    className={
                      isSelected
                        ? 'w-full text-start p-3 rounded-[8px] border-2 border-jade-green bg-jade-tint flex flex-col gap-1 transition-colors duration-150'
                        : 'w-full text-start p-3 rounded-[8px] border border-silver-gray bg-surface hover:bg-surface-subtle flex flex-col gap-1 transition-colors duration-150'
                    }
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="font-title text-[14px] leading-[22px] font-bold text-primary"
                        dir="auto"
                      >
                        {item.title}
                      </span>
                      {hasMatch ? (
                        <span className="rounded-full bg-jade-tint text-jade-text border border-jade-green px-2 py-0.5 font-label text-[12px] leading-[16px] font-medium shrink-0">
                          {t.generator.matchTag}
                        </span>
                      ) : item.price === null ? (
                        <span className="rounded-full bg-warn-tint text-warn-text px-2 py-0.5 font-label text-[12px] leading-[16px] font-medium shrink-0">
                          {t.ingestion.priceOnRequest}
                        </span>
                      ) : null}
                    </div>
                    <span
                      className={
                        isSelected && hasMatch
                          ? 'font-label text-[12px] leading-[16px] font-medium text-jade-text tabular-nums'
                          : 'font-label text-[12px] leading-[16px] font-medium text-slate-muted tabular-nums'
                      }
                    >
                      {formatPriceEGP(item.price, lang)} · {formatSizeSqm(item.size, lang)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Visually Isolated Internal Co-Broker & Matched Buyer Box */}
          <div className="bg-surface border border-dashed border-silver-gray rounded-[12px] p-5 flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <EyeOff className="w-4 h-4 text-slate-muted shrink-0" aria-hidden="true" />
              <h3 className="font-label text-[14px] leading-[20px] font-medium text-primary">
                {t.generator.internalCoBroker}
              </h3>
            </div>

            <div className="bg-surface-subtle rounded-[8px] p-3 flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-[12px] leading-[16px] font-medium text-slate-muted">
                  {t.generator.originalBroker}
                </span>
                <span
                  className="font-body text-[14px] leading-[22px] font-medium text-primary"
                  dir="auto"
                >
                  {selectedListing.brokerName}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-[12px] leading-[16px] font-medium text-slate-muted">
                  {t.generator.privatePhone}
                </span>
                <span
                  className="font-label text-[12px] leading-[16px] font-medium text-primary tabular-nums"
                  dir="ltr"
                >
                  {selectedListing.brokerPhone}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-[12px] leading-[16px] font-medium text-slate-muted">
                  {t.generator.matchedBuyer}
                </span>
                <span
                  className={
                    matchedBuyers.length > 0
                      ? 'font-body text-[14px] leading-[22px] font-medium text-jade-text'
                      : 'font-body text-[14px] leading-[22px] font-medium text-slate-muted'
                  }
                  dir="auto"
                >
                  {matchedBuyerLabel}
                </span>
              </div>
            </div>

            <a
              href={coBrokerWhatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="h-10 px-3 rounded-[8px] border border-jade-green bg-jade-tint hover:bg-jade-green text-jade-text hover:text-primary font-label text-[12px] leading-[16px] font-medium inline-flex items-center justify-center gap-1.5 transition-colors duration-150"
            >
              <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{t.generator.whatsappCoBrokerBtn}</span>
            </a>
          </div>
        </aside>

        {/* Right Column: White-Labeled Client Card Preview (PNG Export) + Inline Edit + WhatsApp Text */}
        <section className="lg:col-span-8 flex flex-col gap-6" aria-label={t.generator.title}>
          {/* Quick Edit Bar above Card Preview */}
          <div className="max-w-xl w-full mx-auto flex items-center justify-end gap-2">
            {isEditingCard ? (
              <>
                <button
                  type="button"
                  onClick={() => setIsEditingCard(false)}
                  className="h-9 px-3 rounded-[8px] bg-surface border border-silver-gray text-primary hover:bg-surface-subtle font-label text-[12px] font-medium inline-flex items-center gap-1.5"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.generator.cancelEdit}</span>
                </button>
                <button
                  type="button"
                  onClick={saveInlineCardEdit}
                  className="h-9 px-3 rounded-[8px] bg-jade-green hover:bg-jade-hover text-primary font-label text-[12px] font-medium inline-flex items-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.generator.doneEditing}</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={startInlineCardEdit}
                className="h-9 px-3 rounded-[8px] bg-surface border border-silver-gray text-primary hover:bg-surface-subtle font-label text-[12px] font-medium inline-flex items-center gap-1.5 transition-colors duration-150"
              >
                <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.generator.editCard}</span>
              </button>
            )}
          </div>

          {/* Luxury Arabic RTL Brochure Preview (Matches PNG Export) */}
          <div
            dir="rtl"
            className="bg-surface border border-silver-gray rounded-[12px] overflow-hidden max-w-xl w-full mx-auto font-body"
          >
            {/* 1. Rich Dark-Navy Hero Header (#0F172A) with Subtle Architectural Geometry */}
            <div className="relative bg-primary text-on-primary px-6 py-5 border-b-[3px] border-jade-green overflow-hidden">
              <svg
                aria-hidden="true"
                viewBox="0 0 260 150"
                className="pointer-events-none absolute left-0 top-0 h-full w-48 opacity-20"
                fill="none"
              >
                <path
                  d="M-10 155L75 25L165 155M28 155L113 25L203 155M66 155L151 25L241 155"
                  stroke="#10B981"
                  strokeWidth="1.5"
                />
                <path
                  d="M20 0V150M60 0V150M100 0V150M140 0V150M0 40H180M0 80H180M0 120H180"
                  stroke="#FFFFFF"
                  strokeOpacity="0.25"
                  strokeWidth="1"
                />
              </svg>

              <div className="relative z-10 flex items-center justify-between gap-3">
                <span className="rounded-full bg-slate-800 border border-slate-700 text-slate-200 px-3 py-1 font-body text-[12px] font-semibold">
                  {getTranslations('ar').propertyTypes[selectedListing.type]} ·{' '}
                  {getTranslations('ar').transactionTypes[selectedListing.transactionType]}
                </span>
                <span className="rounded-full bg-jade-green text-primary px-3 py-1 font-body text-[12px] font-bold shrink-0">
                  متاح
                </span>
              </div>

              <div className="relative z-10 mt-3">
                {isEditingCard ? (
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-[11px] font-medium text-silver-gray">
                      {t.generator.editTitleLabel}
                    </span>
                    <input
                      type="text"
                      dir="auto"
                      value={draftTitle}
                      onChange={(e) => setDraftTitle(e.target.value)}
                      className="h-10 px-3 rounded-[8px] bg-slate-900 border border-jade-green text-white font-title text-[18px] font-bold focus:outline-none focus:ring-2 focus:ring-jade-green"
                    />
                  </label>
                ) : (
                  <h2
                    className="font-title text-[22px] leading-[32px] font-bold text-on-primary"
                    dir="rtl"
                  >
                    {selectedListing.title}
                  </h2>
                )}
              </div>
            </div>

            {/* Brochure Body */}
            <div className="p-5 flex flex-col gap-4">
              {/* 2. Highlighted Asking Price Box */}
              <div className="rounded-[12px] bg-jade-tint border border-jade-green px-4 py-3.5 flex items-center justify-between gap-3">
                <div className="flex flex-col gap-0.5 flex-1 min-w-0">
                  <span className="font-body text-[12px] font-semibold text-jade-text">
                    السعر المطلوب
                  </span>
                  {isEditingCard ? (
                    <input
                      type="number"
                      dir="ltr"
                      placeholder="3500000"
                      aria-label={t.generator.editPriceLabel}
                      value={draftPrice}
                      onChange={(e) => setDraftPrice(e.target.value)}
                      className="h-10 px-3 rounded-[8px] bg-surface border border-jade-green text-primary font-title text-[18px] font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-jade-green mt-1"
                    />
                  ) : (
                    <span className="font-title text-[22px] leading-[30px] font-bold text-primary tabular-nums">
                      {formatPriceArabic(selectedListing.price)}
                    </span>
                  )}
                </div>

                {selectedListing.size !== null && selectedListing.size > 0 && (
                  <div className="rounded-[10px] bg-surface border border-jade-green/40 px-3 py-2 text-center shrink-0">
                    <span className="font-title text-[15px] font-bold text-jade-text tabular-nums">
                      {selectedListing.size} م²
                    </span>
                  </div>
                )}
              </div>

              {/* 3. Clean 2x2 Key Spec Grid */}
              <div className="grid grid-cols-2 gap-2.5">
                {extractPropertySpecs(selectedListing).map((spec: PropertySpecItem) => (
                  <div
                    key={spec.id}
                    className="rounded-[10px] bg-surface-subtle border border-slate-200 p-3 flex items-center gap-2.5"
                  >
                    <div className="w-9 h-9 rounded-[8px] bg-jade-tint text-jade-text flex items-center justify-center shrink-0">
                      {spec.id === 'area' && <Maximize2 className="w-4 h-4" aria-hidden="true" />}
                      {spec.id === 'rooms' && <Home className="w-4 h-4" aria-hidden="true" />}
                      {spec.id === 'finishing' && (
                        <BadgeCheck className="w-4 h-4" aria-hidden="true" />
                      )}
                      {spec.id === 'floor' && <Building2 className="w-4 h-4" aria-hidden="true" />}
                    </div>
                    <div className="flex flex-col min-w-0">
                      <span className="font-body text-[11px] font-medium text-slate-muted leading-tight">
                        {spec.label}
                      </span>
                      <span className="font-body text-[13px] font-bold text-primary truncate">
                        {spec.value}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* 4. Highlights ("أبرز المميزات") */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <h3 className="font-body text-[13px] font-bold text-primary shrink-0">
                    أبرز المميزات
                  </h3>
                  <div className="h-px flex-1 bg-slate-200" aria-hidden="true" />
                </div>

                {isEditingCard ? (
                  <textarea
                    rows={3}
                    dir="auto"
                    aria-label={t.generator.editHighlightsLabel}
                    value={draftDescription}
                    onChange={(e) => setDraftDescription(e.target.value)}
                    className="w-full p-3 rounded-[8px] bg-surface border border-jade-green text-on-surface font-body text-[15px] leading-[24px] font-medium focus:outline-none focus:ring-2 focus:ring-jade-green"
                  />
                ) : (
                  <div className="rounded-[10px] bg-surface-subtle border border-slate-200 px-3.5 py-3">
                    <p
                      className="font-body text-[15px] leading-[25px] font-semibold text-on-surface"
                      dir="rtl"
                    >
                      {cleanPropertyHighlights(selectedListing.description)}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* 5. Dark-Navy White-Label Broker Footer */}
            <footer className="bg-primary text-on-primary px-6 py-4 border-t-[3px] border-jade-green flex items-center justify-between gap-4">
              <div className="flex flex-col">
                <span
                  className="font-body text-[15px] leading-[22px] font-bold text-on-primary"
                  dir="auto"
                >
                  {profile.displayName}
                </span>
                {profile.brandTitle && (
                  <span className="font-label text-[12px] leading-[16px] font-medium text-silver-gray">
                    {profile.brandTitle}
                  </span>
                )}
              </div>
              {profile.phone.trim() && (
                <div
                  className="flex items-center gap-2 bg-jade-green text-primary px-3.5 py-2 rounded-[8px] font-label text-[14px] leading-[20px] font-bold tabular-nums shrink-0"
                  dir="ltr"
                >
                  <Phone className="w-4 h-4" aria-hidden="true" />
                  <span>{profile.phone}</span>
                </div>
              )}
            </footer>
          </div>

          {/* Export & 1-Click Share Actions */}
          <div className="max-w-xl w-full mx-auto flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              disabled={isExporting}
              onClick={handleDownloadPng}
              className="h-10 px-4 rounded-[8px] bg-surface border border-primary text-primary hover:bg-surface-subtle font-label text-[14px] leading-[20px] font-medium inline-flex items-center justify-center gap-2 transition-colors duration-150 disabled:opacity-60 whitespace-nowrap"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>{isExporting ? t.generator.renderingPng : t.generator.downloadPng}</span>
            </button>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleCopyText}
                className="h-10 px-4 rounded-[8px] bg-surface border border-silver-gray text-primary hover:bg-surface-subtle font-label text-[14px] leading-[20px] font-medium inline-flex items-center justify-center gap-2 transition-colors duration-150 whitespace-nowrap"
              >
                <Copy className="w-4 h-4" aria-hidden="true" />
                <span>{t.generator.copyText}</span>
              </button>

              <a
                href={whatsappShareUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="h-10 px-4 rounded-[8px] bg-jade-green hover:bg-jade-hover text-primary font-label text-[14px] leading-[20px] font-medium inline-flex items-center justify-center gap-2 transition-colors duration-150 whitespace-nowrap"
              >
                <Share2 className="w-4 h-4" aria-hidden="true" />
                <span>{t.generator.shareWhatsapp}</span>
              </a>
            </div>
          </div>

          {/* Formatted WhatsApp Text Preview */}
          <div className="bg-surface border border-silver-gray rounded-[12px] p-5 max-w-xl w-full mx-auto flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-label text-[12px] leading-[16px] font-medium text-slate-muted uppercase">
                {t.generator.formattedPreview}
              </span>
              <span className="font-label text-[12px] leading-[16px] font-medium text-jade-text">
                {t.generator.zeroCompetitorNumbers}
              </span>
            </div>
            <pre
              dir="auto"
              className="whitespace-pre-wrap font-body text-[14px] leading-[22px] font-medium text-on-surface bg-surface-subtle p-4 rounded-[8px] border border-silver-gray"
            >
              {formattedWhatsAppText}
            </pre>
          </div>

          {toastMessage && (
            <div
              role="status"
              className="max-w-xl w-full mx-auto rounded-[8px] bg-jade-tint border border-jade-green px-4 py-2.5 font-label text-[12px] leading-[16px] font-medium text-jade-text"
            >
              {toastMessage}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
