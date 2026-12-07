import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  CheckCircle2,
  ClipboardPaste,
  FileText,
  FilterX,
  Layers,
  Pencil,
  Search,
  Upload,
  UploadCloud,
  Zap,
} from 'lucide-react';
import { BuyerRequest, Language, PropertyListing, PropertyType } from '../types/safqa';
import { getTranslations } from '../utils/i18n';
import {
  DEFAULT_RAW_BATCH,
  formatBuyerShortName,
  formatPriceEGP,
  formatSizeSqm,
  getBuyerMatchesForListing,
  parseWhatsAppBatch,
} from '../utils/whatsappParser';

interface BulkIngestionViewProps {
  listings: PropertyListing[];
  buyers: BuyerRequest[];
  lang: Language;
  onReplaceListings: (nextListings: PropertyListing[]) => void | Promise<void>;
  onUpdateListing: (id: string, updates: Partial<PropertyListing>) => void | Promise<void>;
  onDismissListing: (id: string) => void | Promise<void>;
  onGenerateCard: (listingId: string) => void;
}

export function BulkIngestionView({
  listings,
  buyers,
  lang,
  onReplaceListings,
  onUpdateListing,
  onDismissListing,
  onGenerateCard,
}: BulkIngestionViewProps) {
  const t = getTranslations(lang);
  const [ingestTab, setIngestTab] = useState<'paste' | 'upload'>('paste');
  const [pasteText, setPasteText] = useState<string>('');
  const [uploadedFileName, setUploadedFileName] = useState<string>('');
  const [uploadedFileContent, setUploadedFileContent] = useState<string>('');
  const [ingestError, setIngestError] = useState<string>('');
  const [toastMessage, setToastMessage] = useState<string>('');

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [typeFilter, setTypeFilter] = useState<'all' | PropertyType>('all');
  const [matchedOnly, setMatchedOnly] = useState<boolean>(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editPrice, setEditPrice] = useState<string>('');
  const [editSize, setEditSize] = useState<string>('');
  const [isProcessingBatch, setIsProcessingBatch] = useState<boolean>(false);

  const activeListings = useMemo(
    () => listings.filter((item) => !item.dismissed),
    [listings]
  );

  const listingMatchesMap = useMemo(() => {
    const map = new Map<string, BuyerRequest[]>();
    for (const listing of activeListings) {
      map.set(listing.id, getBuyerMatchesForListing(listing, buyers));
    }
    return map;
  }, [activeListings, buyers]);

  const totalMatchedCount = useMemo(() => {
    return activeListings.filter((item) => {
      if (item.isDuplicate) return false;
      return (listingMatchesMap.get(item.id)?.length ?? 0) > 0;
    }).length;
  }, [activeListings, listingMatchesMap]);

  const filteredListings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeListings.filter((item) => {
      const matches = listingMatchesMap.get(item.id) ?? [];
      const isMatchedCard = !item.isDuplicate && matches.length > 0;

      const queryOk =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.area.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.brokerName.toLowerCase().includes(q);
      const typeOk = typeFilter === 'all' || item.type === typeFilter;
      const matchedOk = !matchedOnly || isMatchedCard;
      return queryOk && typeOk && matchedOk;
    });
  }, [activeListings, listingMatchesMap, searchQuery, typeFilter, matchedOnly]);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadedFileName(file.name);
    setIngestError('');
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      setUploadedFileContent(content);
    };
    reader.readAsText(file);
  }

  async function handleProcessBatch() {
    if (isProcessingBatch) return;
    const source = ingestTab === 'paste' ? pasteText.trim() : uploadedFileContent.trim();
    if (!source) {
      setIngestError(
        ingestTab === 'paste' ? t.ingestion.errEmptyPaste : t.ingestion.errEmptyFile
      );
      setToastMessage('');
      return;
    }

    const parsed = parseWhatsAppBatch(source);
    if (parsed.length === 0) {
      setIngestError(t.ingestion.errNoValid);
      setToastMessage('');
      return;
    }

    setIngestError('');
    setIsProcessingBatch(true);
    try {
      await onReplaceListings(parsed);
      const matched = parsed.filter(
        (item) => !item.isDuplicate && getBuyerMatchesForListing(item, buyers).length > 0
      ).length;
      setToastMessage(
        lang === 'ar'
          ? `تمت معالجة الدفعة: استخراج ${parsed.length} وحدة، ومطابقة ${matched} مع طلبات المشترين.`
          : `Batch processed: ${parsed.length} listing${parsed.length === 1 ? '' : 's'} extracted, ${matched} matched to saved buyers.`
      );
    } catch {
      setToastMessage('');
    } finally {
      setIsProcessingBatch(false);
    }
  }

  function startEdit(listing: PropertyListing) {
    setEditingId(listing.id);
    setEditPrice(listing.price !== null ? String(listing.price) : '');
    setEditSize(listing.size !== null ? String(listing.size) : '');
  }

  function saveEdit(listingId: string) {
    const parsedPrice = editPrice.trim() === '' ? null : Number(editPrice);
    const parsedSize = editSize.trim() === '' ? null : Number(editSize);
    onUpdateListing(listingId, {
      price: parsedPrice !== null && !Number.isNaN(parsedPrice) && parsedPrice > 0 ? parsedPrice : null,
      size: parsedSize !== null && !Number.isNaN(parsedSize) && parsedSize > 0 ? parsedSize : null,
    });
    setEditingId(null);
  }

  function resetFilters() {
    setSearchQuery('');
    setTypeFilter('all');
    setMatchedOnly(false);
  }

  return (
    <main className="flex-1 max-w-[1280px] w-full mx-auto p-6">
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-headline text-[24px] leading-[32px] tracking-[-0.25px] font-bold text-primary">
            {t.ingestion.title}
          </h1>
          <p className="font-label text-[14px] leading-[21px] text-slate-muted">
            {t.ingestion.subtitle}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-jade-tint text-jade-text border border-jade-green px-2.5 py-1 font-label text-[12px] leading-[16px] font-medium whitespace-nowrap tabular-nums">
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              {totalMatchedCount}{' '}
              {totalMatchedCount === 1
                ? t.ingestion.buyerMatchSingular
                : t.ingestion.buyerMatchPlural}
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-neutral-pill text-on-surface px-2.5 py-1 font-label text-[12px] leading-[16px] font-medium whitespace-nowrap tabular-nums">
            <span>
              {activeListings.length}{' '}
              {activeListings.length === 1
                ? t.ingestion.parsedListingSingular
                : t.ingestion.parsedListingPlural}
            </span>
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (35% / 4 cols, sticky on desktop) */}
        <aside className="lg:col-span-4 lg:sticky lg:top-20 bg-surface border border-silver-gray rounded-[12px] p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-headline text-[18px] leading-[26px] font-semibold text-primary">
              {t.ingestion.batchInputTitle}
            </h2>
            <span className="font-label text-[12px] leading-[16px] font-medium text-slate-muted tabular-nums">
              {t.ingestion.maxMsgs}
            </span>
          </div>

          <div
            className="grid grid-cols-2 gap-2 p-1 bg-surface-subtle border border-silver-gray rounded-[8px]"
            role="tablist"
            aria-label={t.ingestion.batchInputTitle}
          >
            <button
              type="button"
              role="tab"
              aria-selected={ingestTab === 'paste'}
              onClick={() => {
                setIngestTab('paste');
                setIngestError('');
              }}
              className={
                ingestTab === 'paste'
                  ? 'h-9 rounded bg-primary text-on-primary font-label text-[12px] leading-[16px] font-medium inline-flex items-center justify-center gap-1.5 transition-colors duration-150 whitespace-nowrap'
                  : 'h-9 rounded bg-transparent text-on-surface hover:bg-surface font-label text-[12px] leading-[16px] font-medium inline-flex items-center justify-center gap-1.5 transition-colors duration-150 whitespace-nowrap'
              }
            >
              <ClipboardPaste className="w-4 h-4" aria-hidden="true" />
              <span>{t.ingestion.tabPaste}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={ingestTab === 'upload'}
              onClick={() => {
                setIngestTab('upload');
                setIngestError('');
              }}
              className={
                ingestTab === 'upload'
                  ? 'h-9 rounded bg-primary text-on-primary font-label text-[12px] leading-[16px] font-medium inline-flex items-center justify-center gap-1.5 transition-colors duration-150 whitespace-nowrap'
                  : 'h-9 rounded bg-transparent text-on-surface hover:bg-surface font-label text-[12px] leading-[16px] font-medium inline-flex items-center justify-center gap-1.5 transition-colors duration-150 whitespace-nowrap'
              }
            >
              <UploadCloud className="w-4 h-4" aria-hidden="true" />
              <span>{t.ingestion.tabUpload}</span>
            </button>
          </div>

          {ingestTab === 'paste' ? (
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="whatsapp-paste-input"
                  className="font-label text-[12px] leading-[16px] font-medium text-on-surface"
                >
                  {t.ingestion.rawLabel}
                </label>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setPasteText(DEFAULT_RAW_BATCH);
                      setIngestError('');
                    }}
                    className="font-label text-[12px] font-medium text-jade-text hover:text-primary underline-offset-2 hover:underline"
                  >
                    {t.ingestion.loadSample}
                  </button>
                  {pasteText.trim() !== '' && (
                    <button
                      type="button"
                      onClick={() => setPasteText('')}
                      className="font-label text-[12px] text-slate-muted hover:text-primary underline-offset-2 hover:underline"
                    >
                      {t.ingestion.clear}
                    </button>
                  )}
                </div>
              </div>
              <textarea
                id="whatsapp-paste-input"
                dir="auto"
                rows={8}
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                placeholder={t.ingestion.pastePlaceholder}
                className="min-h-[180px] w-full p-3 rounded-[8px] bg-surface border border-silver-gray text-on-surface font-body text-[14px] leading-[22px] font-medium focus:outline-none focus:border-jade-green focus:ring-2 focus:ring-jade-green"
              />
              {ingestError && (
                <p className="font-label text-[12px] leading-[16px] font-medium text-status-error" role="alert">
                  {ingestError}
                </p>
              )}
              <button
                type="button"
                disabled={isProcessingBatch}
                onClick={handleProcessBatch}
                className="h-10 px-4 w-full rounded-[8px] bg-jade-green hover:bg-jade-hover text-primary font-label text-[14px] leading-[20px] font-medium inline-flex items-center justify-center gap-2 transition-colors duration-150 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jade-green"
              >
                <Zap className="w-4 h-4" aria-hidden="true" />
                <span>{t.ingestion.processMessages}</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              <label className="border-2 border-dashed border-silver-gray hover:border-jade-green rounded-[12px] p-6 bg-surface-subtle flex flex-col items-center justify-center text-center gap-2 cursor-pointer transition-colors duration-150">
                <FileText className="w-8 h-8 text-primary" aria-hidden="true" />
                <span className="font-label text-[14px] leading-[20px] font-medium text-primary">
                  {t.ingestion.dropLabel}
                </span>
                <span className="font-label text-[12px] leading-[16px] text-slate-muted">
                  {t.ingestion.dropHint}
                </span>
                <input
                  type="file"
                  accept=".txt"
                  className="sr-only"
                  onChange={handleFileChange}
                />
              </label>
              {uploadedFileName && (
                <p className="font-label text-[12px] leading-[16px] font-medium text-slate-muted">
                  {t.ingestion.selectedFile} {uploadedFileName}
                </p>
              )}
              {ingestError && (
                <p className="font-label text-[12px] leading-[16px] font-medium text-status-error" role="alert">
                  {ingestError}
                </p>
              )}
              <button
                type="button"
                disabled={isProcessingBatch}
                onClick={handleProcessBatch}
                className="h-10 px-4 w-full rounded-[8px] bg-jade-green hover:bg-jade-hover text-primary font-label text-[14px] leading-[20px] font-medium inline-flex items-center justify-center gap-2 transition-colors duration-150 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jade-green"
              >
                <Upload className="w-4 h-4" aria-hidden="true" />
                <span>{t.ingestion.processFile}</span>
              </button>
            </div>
          )}

          {toastMessage && (
            <div
              role="status"
              className="rounded-[8px] bg-jade-tint border border-jade-green px-3 py-2 font-label text-[12px] leading-[16px] font-medium text-jade-text"
            >
              {toastMessage}
            </div>
          )}
        </aside>

        {/* Right Column (65% / 8 cols): Search, Filter & Property Card Grid */}
        <section className="lg:col-span-8 flex flex-col gap-4" aria-label={t.ingestion.title}>
          <div className="bg-surface border border-silver-gray rounded-[12px] p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3 flex-1">
              <label className="relative flex-1 min-w-[200px]">
                <span className="sr-only">{t.ingestion.searchPlaceholder}</span>
                <Search
                  className="w-4 h-4 text-slate-muted absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t.ingestion.searchPlaceholder}
                  className="h-10 w-full ps-9 pe-3 rounded-[8px] bg-surface border border-silver-gray text-on-surface font-label text-[14px] leading-[21px] focus:outline-none focus:border-jade-green focus:ring-2 focus:ring-jade-green"
                />
              </label>

              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as 'all' | PropertyType)}
                aria-label={t.ingestion.allTypes}
                className="h-10 px-3 rounded-[8px] bg-surface border border-silver-gray text-on-surface font-label text-[14px] leading-[21px] focus:outline-none focus:border-jade-green focus:ring-2 focus:ring-jade-green"
              >
                <option value="all">{t.ingestion.allTypes}</option>
                <option value="Apartment">{t.propertyTypes.Apartment}</option>
                <option value="Duplex">{t.propertyTypes.Duplex}</option>
                <option value="Villa">{t.propertyTypes.Villa}</option>
                <option value="Commercial">{t.propertyTypes.Commercial}</option>
              </select>
            </div>

            <label className="inline-flex items-center gap-2 cursor-pointer select-none px-3 h-10 rounded-[8px] border border-silver-gray bg-surface-subtle">
              <input
                type="checkbox"
                checked={matchedOnly}
                onChange={(e) => setMatchedOnly(e.target.checked)}
                className="rounded border-silver-gray text-jade-green focus:ring-jade-green"
              />
              <span className="font-label text-[12px] leading-[16px] font-medium text-on-surface whitespace-nowrap">
                {t.ingestion.matchedOnly}
              </span>
            </label>
          </div>

          {filteredListings.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
              {filteredListings.map((listing) => {
                const matches = listingMatchesMap.get(listing.id) ?? [];
                const isMatchedCard = !listing.isDuplicate && matches.length > 0;
                const isEditing = editingId === listing.id;

                return (
                  <article
                    key={listing.id}
                    className={
                      isMatchedCard
                        ? 'bg-jade-tint border-2 border-jade-green rounded-[12px] p-5 flex flex-col justify-between gap-4 h-full'
                        : 'bg-surface border border-silver-gray rounded-[12px] p-5 flex flex-col justify-between gap-4 h-full'
                    }
                  >
                    <div className="flex flex-col gap-3">
                      <header className="flex items-start justify-between gap-2">
                        <div className="flex flex-col gap-1">
                          {isMatchedCard && (
                            <span
                              role="status"
                              className="w-fit inline-flex items-center gap-1 rounded-full bg-jade-tint text-jade-text border border-jade-green px-2.5 py-1 font-label text-[12px] leading-[16px] font-medium"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>
                                {t.ingestion.matchesPrefix}{' '}
                                {formatBuyerShortName(matches[0].name)}
                                {matches.length > 1 ? ` +${matches.length - 1}` : ''}
                              </span>
                            </span>
                          )}

                          {listing.isDuplicate && (
                            <div className="flex items-center gap-2">
                              <span
                                role="status"
                                className="w-fit inline-flex items-center gap-1 rounded-full bg-warn-tint text-warn-text px-2.5 py-1 font-label text-[12px] leading-[16px] font-medium"
                              >
                                <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>{t.ingestion.possibleDuplicate}</span>
                              </span>
                              <button
                                type="button"
                                onClick={() => onDismissListing(listing.id)}
                                className="font-label text-[12px] leading-[16px] font-medium text-slate-muted hover:text-status-error transition-colors"
                              >
                                {t.ingestion.dismiss}
                              </button>
                            </div>
                          )}

                          {!isMatchedCard && !listing.isDuplicate && listing.price === null && (
                            <span
                              role="status"
                              className="w-fit inline-flex items-center gap-1 rounded-full bg-warn-tint text-warn-text px-2.5 py-1 font-label text-[12px] leading-[16px] font-medium"
                            >
                              <Banknote className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{t.ingestion.priceOnRequest}</span>
                            </span>
                          )}

                          <h3
                            className="font-title text-[18px] leading-[28px] font-bold text-primary mt-1"
                            dir="auto"
                          >
                            {listing.title}
                          </h3>
                        </div>

                        <div className="flex flex-col items-end gap-1 shrink-0">
                          <span className="rounded-full bg-neutral-pill text-on-surface px-2.5 py-1 font-label text-[12px] leading-[16px] font-medium">
                            {t.propertyTypes[listing.type]} · {t.transactionTypes[listing.transactionType]}
                          </span>
                        </div>
                      </header>

                      <div className="flex items-center gap-4 font-label text-[14px] leading-[20px] font-medium text-primary tabular-nums">
                        <span>{formatPriceEGP(listing.price, lang)}</span>
                        <span className="text-slate-muted" aria-hidden="true">
                          ·
                        </span>
                        <span>{formatSizeSqm(listing.size, lang)}</span>
                      </div>

                      <p
                        className="font-body text-[14px] leading-[22px] font-medium text-on-surface"
                        dir="auto"
                      >
                        {listing.description}
                      </p>

                      {isEditing && (
                        <div className="flex flex-col gap-2 bg-surface border border-silver-gray rounded-[8px] p-3">
                          <div className="grid grid-cols-2 gap-2">
                            <label className="flex flex-col gap-1">
                              <span className="font-label text-[12px] leading-[16px] font-medium text-slate-muted">
                                {t.ingestion.priceLabel}
                              </span>
                              <input
                                type="number"
                                dir="ltr"
                                placeholder="9500000"
                                value={editPrice}
                                onChange={(e) => setEditPrice(e.target.value)}
                                className="h-9 px-2 rounded border border-silver-gray font-label text-[14px] tabular-nums focus:outline-none focus:border-jade-green focus:ring-2 focus:ring-jade-green"
                              />
                            </label>
                            <label className="flex flex-col gap-1">
                              <span className="font-label text-[12px] leading-[16px] font-medium text-slate-muted">
                                {t.ingestion.sizeLabel}
                              </span>
                              <input
                                type="number"
                                dir="ltr"
                                placeholder="165"
                                value={editSize}
                                onChange={(e) => setEditSize(e.target.value)}
                                className="h-9 px-2 rounded border border-silver-gray font-label text-[14px] tabular-nums focus:outline-none focus:border-jade-green focus:ring-2 focus:ring-jade-green"
                              />
                            </label>
                          </div>
                          <div className="flex justify-end gap-2 mt-1">
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="h-8 px-3 rounded border border-silver-gray font-label text-[12px] font-medium text-on-surface hover:bg-surface-subtle"
                            >
                              {t.ingestion.cancel}
                            </button>
                            <button
                              type="button"
                              onClick={() => saveEdit(listing.id)}
                              className="h-8 px-3 rounded bg-jade-green hover:bg-jade-hover text-primary font-label text-[12px] font-medium"
                            >
                              {t.ingestion.save}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col gap-3">
                      <div className="bg-surface-subtle border border-dashed border-silver-gray rounded-[8px] p-3 flex flex-col gap-1">
                        <span className="font-label text-[12px] leading-[16px] font-medium text-slate-muted">
                          {t.ingestion.internalCoBroker}
                        </span>
                        <div className="flex items-center gap-2 font-label text-[12px] leading-[16px] font-medium text-primary">
                          <span dir="auto">{listing.brokerName}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums" dir="ltr">
                            {listing.brokerPhone}
                          </span>
                        </div>
                      </div>

                      <footer className="flex items-center justify-between gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => (isEditing ? setEditingId(null) : startEdit(listing))}
                          className="h-9 px-3 rounded-[8px] bg-surface border border-silver-gray text-primary hover:bg-surface-subtle font-label text-[12px] leading-[16px] font-medium inline-flex items-center gap-1.5 transition-colors duration-150 whitespace-nowrap"
                        >
                          <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t.ingestion.edit}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onGenerateCard(listing.id)}
                          className={
                            isMatchedCard
                              ? 'h-9 px-3 rounded-[8px] bg-jade-green hover:bg-jade-hover text-primary font-label text-[12px] leading-[16px] font-medium inline-flex items-center gap-1.5 transition-colors duration-150 whitespace-nowrap'
                              : 'h-9 px-3 rounded-[8px] bg-surface border border-primary text-primary hover:bg-surface-subtle font-label text-[12px] leading-[16px] font-medium inline-flex items-center gap-1.5 transition-colors duration-150 whitespace-nowrap'
                          }
                        >
                          <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t.ingestion.generateCard}</span>
                        </button>
                      </footer>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="bg-surface border border-silver-gray rounded-[12px] p-8 text-center flex flex-col items-center gap-3">
              <FilterX className="w-8 h-8 text-slate-muted" aria-hidden="true" />
              <p className="font-label text-[14px] leading-[20px] font-medium text-primary">
                {activeListings.length === 0
                  ? t.ingestion.emptyInventory
                  : t.ingestion.emptyFiltered}
              </p>
              {activeListings.length > 0 ? (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="h-9 px-4 rounded-[8px] bg-primary text-on-primary font-label text-[12px] leading-[16px] font-medium"
                >
                  {t.ingestion.resetFilters}
                </button>
              ) : (
                <p className="font-label text-[13px] leading-[20px] text-slate-muted max-w-md">
                  {t.ingestion.emptyInventoryHint}
                </p>
              )}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
