import React, { useEffect, useState } from 'react';
import { Pencil, Plus, Save, Trash2, X } from 'lucide-react';
import {
  BrokerProfile,
  BuyerRequest,
  Language,
  PropertyListing,
  PropertyType,
  TransactionType,
} from '../types/safqa';
import { getTranslations } from '../utils/i18n';
import { formatSizeSqm, getMatchCountForBuyer } from '../utils/whatsappParser';

interface BuyerRequestsViewProps {
  buyers: BuyerRequest[];
  listings: PropertyListing[];
  profile: BrokerProfile;
  lang: Language;
  onAddBuyer: (buyer: Omit<BuyerRequest, 'id'>) => void | Promise<void>;
  onUpdateBuyer: (id: string, buyer: Omit<BuyerRequest, 'id'>) => void | Promise<void>;
  onDeleteBuyer: (id: string) => void | Promise<void>;
  onSaveProfile: (profile: BrokerProfile) => void | Promise<void>;
}

export function BuyerRequestsView({
  buyers,
  listings,
  profile,
  lang,
  onAddBuyer,
  onUpdateBuyer,
  onDeleteBuyer,
  onSaveProfile,
}: BuyerRequestsViewProps) {
  const t = getTranslations(lang);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingBuyerId, setEditingBuyerId] = useState<string | null>(null);
  const [buyerName, setBuyerName] = useState<string>('');
  const [buyerArea, setBuyerArea] = useState<string>('');
  const [buyerType, setBuyerType] = useState<PropertyType>('Apartment');
  const [buyerTransactionType, setBuyerTransactionType] = useState<TransactionType>('Sale');
  const [buyerMinArea, setBuyerMinArea] = useState<string>('');
  const [buyerBudget, setBuyerBudget] = useState<string>('');

  const [displayName, setDisplayName] = useState<string>(profile.displayName);
  const [phone, setPhone] = useState<string>(profile.phone);
  const [brandTitle, setBrandTitle] = useState<string>(profile.brandTitle);
  const [phoneError, setPhoneError] = useState<string>('');
  const [profileToast, setProfileToast] = useState<boolean>(false);

  useEffect(() => {
    setDisplayName(profile.displayName);
    setPhone(profile.phone);
    setBrandTitle(profile.brandTitle);
  }, [profile.displayName, profile.phone, profile.brandTitle]);

  useEffect(() => {
    if (!isModalOpen) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        closeModal();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isModalOpen]);

  function closeModal() {
    setIsModalOpen(false);
    setEditingBuyerId(null);
    setBuyerName('');
    setBuyerArea('');
    setBuyerType('Apartment');
    setBuyerTransactionType('Sale');
    setBuyerMinArea('');
    setBuyerBudget('');
  }

  function openAddModal() {
    setEditingBuyerId(null);
    setBuyerName('');
    setBuyerArea('');
    setBuyerType('Apartment');
    setBuyerTransactionType('Sale');
    setBuyerMinArea('');
    setBuyerBudget('');
    setIsModalOpen(true);
  }

  function openEditModal(buyer: BuyerRequest) {
    setEditingBuyerId(buyer.id);
    setBuyerName(buyer.name);
    setBuyerArea(buyer.area);
    setBuyerType(buyer.type);
    setBuyerTransactionType(buyer.transactionType);
    setBuyerMinArea(buyer.minArea != null && buyer.minArea > 0 ? String(buyer.minArea) : '');
    setBuyerBudget(String(buyer.maxBudget));
    setIsModalOpen(true);
  }

  function handleBuyerSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmedName = buyerName.trim();
    const trimmedArea = buyerArea.trim();
    const numericBudget = Number(buyerBudget);
    const trimmedMinArea = buyerMinArea.trim();
    const parsedMinArea = trimmedMinArea ? Number(trimmedMinArea) : null;

    if (!trimmedName || !trimmedArea || Number.isNaN(numericBudget) || numericBudget < 1000) {
      return;
    }
    if (parsedMinArea !== null && (Number.isNaN(parsedMinArea) || parsedMinArea < 0)) {
      return;
    }

    const payload: Omit<BuyerRequest, 'id'> = {
      name: trimmedName,
      area: trimmedArea,
      type: buyerType,
      transactionType: buyerTransactionType,
      maxBudget: numericBudget,
      minArea: parsedMinArea && parsedMinArea > 0 ? Math.round(parsedMinArea) : null,
    };

    if (editingBuyerId) {
      onUpdateBuyer(editingBuyerId, payload);
    } else {
      onAddBuyer(payload);
    }

    closeModal();
  }

  async function handleSaveProfileSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmedName = displayName.trim();
    const trimmedPhone = phone.trim();
    const trimmedBrand = brandTitle.trim();

    if (!/^\+?\d{10,15}$/.test(trimmedPhone)) {
      setPhoneError(t.buyers.phoneError);
      setProfileToast(false);
      return;
    }

    setPhoneError('');
    try {
      await onSaveProfile({
        displayName: trimmedName || profile.displayName,
        phone: trimmedPhone,
        brandTitle: trimmedBrand,
      });
      setProfileToast(true);
    } catch {
      setProfileToast(false);
    }
  }

  return (
    <main className="flex-1 max-w-[1280px] w-full mx-auto p-6">
      <div className="mb-6">
        <h1 className="font-headline text-[24px] leading-[32px] tracking-[-0.25px] font-bold text-primary">
          {t.buyers.title}
        </h1>
        <p className="font-label text-[14px] leading-[21px] text-slate-muted">
          {t.buyers.subtitle}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (8 cols): Saved Buyer Requests CRUD & Table */}
        <section className="lg:col-span-8 flex flex-col gap-4" aria-label={t.buyers.savedTitle}>
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-headline text-[18px] leading-[26px] font-semibold text-primary">
              {t.buyers.savedTitle}
            </h2>
            <button
              type="button"
              onClick={openAddModal}
              className="h-10 px-4 rounded-[8px] bg-jade-green hover:bg-jade-hover text-primary font-label text-[14px] leading-[20px] font-medium inline-flex items-center gap-2 transition-colors duration-150 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{t.buyers.addButton}</span>
            </button>
          </div>

          <div className="bg-surface border border-silver-gray rounded-[12px] overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead className="bg-surface-subtle border-b border-silver-gray">
                <tr>
                  <th
                    scope="col"
                    className="px-4 py-3 font-label text-[12px] leading-[16px] font-medium uppercase text-primary text-start whitespace-nowrap"
                  >
                    {t.buyers.colBuyerName}
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 font-label text-[12px] leading-[16px] font-medium uppercase text-primary text-start whitespace-nowrap"
                  >
                    {t.buyers.colArea}
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 font-label text-[12px] leading-[16px] font-medium uppercase text-primary text-start whitespace-nowrap"
                  >
                    {t.buyers.colType}
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 font-label text-[12px] leading-[16px] font-medium uppercase text-primary text-start whitespace-nowrap"
                  >
                    {t.buyers.colTransaction}
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 font-label text-[12px] leading-[16px] font-medium uppercase text-primary text-start whitespace-nowrap"
                  >
                    {t.buyers.colMinArea}
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 font-label text-[12px] leading-[16px] font-medium uppercase text-primary text-start whitespace-nowrap"
                  >
                    {t.buyers.colMaxBudget}
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 font-label text-[12px] leading-[16px] font-medium uppercase text-primary text-start whitespace-nowrap"
                  >
                    {t.buyers.colMatches}
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 font-label text-[12px] leading-[16px] font-medium uppercase text-primary text-end whitespace-nowrap"
                  >
                    {t.buyers.colActions}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-silver-gray">
                {buyers.length === 0 ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="px-4 py-8 text-center font-label text-[14px] text-slate-muted"
                    >
                      {t.buyers.emptyBuyers}
                    </td>
                  </tr>
                ) : (
                  buyers.map((buyer) => {
                    const matchCount = getMatchCountForBuyer(buyer, listings);
                    return (
                      <tr
                        key={buyer.id}
                        className="h-12 hover:bg-surface-subtle transition-colors duration-150"
                      >
                        <td
                          className="px-4 py-3 font-body text-[14px] leading-[22px] font-medium text-on-surface"
                          dir="auto"
                        >
                          {buyer.name}
                        </td>
                        <td
                          className="px-4 py-3 font-body text-[14px] leading-[22px] font-medium text-on-surface"
                          dir="auto"
                        >
                          {buyer.area}
                        </td>
                        <td className="px-4 py-3 font-label text-[14px] leading-[21px] text-on-surface whitespace-nowrap">
                          {t.propertyTypes[buyer.type]}
                        </td>
                        <td className="px-4 py-3 font-label text-[14px] leading-[21px] text-on-surface whitespace-nowrap">
                          {t.transactionTypes[buyer.transactionType]}
                        </td>
                        <td className="px-4 py-3 font-label text-[14px] leading-[21px] text-on-surface tabular-nums whitespace-nowrap">
                          {formatSizeSqm(buyer.minArea ?? null, lang)}
                        </td>
                        <td className="px-4 py-3 font-label text-[14px] leading-[21px] text-on-surface tabular-nums whitespace-nowrap">
                          {buyer.maxBudget.toLocaleString('en-US')} {t.ingestion.egpUnit}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          {matchCount > 0 ? (
                            <span className="inline-flex items-center rounded-full bg-jade-tint text-jade-text border border-jade-green px-2.5 py-0.5 font-label text-[12px] leading-[16px] font-medium tabular-nums">
                              {matchCount}{' '}
                              {matchCount === 1 ? t.buyers.matchSingular : t.buyers.matchPlural}
                            </span>
                          ) : (
                            <span className="inline-flex items-center rounded-full bg-neutral-pill text-on-surface px-2.5 py-0.5 font-label text-[12px] leading-[16px] font-medium tabular-nums">
                              0 {t.buyers.matchPlural}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-end whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditModal(buyer)}
                              aria-label={`${t.buyers.editBuyerAria} ${buyer.name}`}
                              title={t.buyers.editBuyerAria}
                              className="text-slate-muted hover:text-primary p-1 transition-colors duration-150 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jade-green"
                            >
                              <Pencil className="w-4 h-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteBuyer(buyer.id)}
                              aria-label={`${t.buyers.deleteBuyerAria} ${buyer.name}`}
                              title={t.buyers.deleteBuyerAria}
                              className="text-slate-muted hover:text-status-error p-1 transition-colors duration-150 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-status-error"
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Right Column (4 cols): White-Label Broker Profile Setup */}
        <aside
          className="lg:col-span-4 bg-surface border border-silver-gray rounded-[12px] p-5 flex flex-col gap-4"
          aria-label={t.buyers.profileTitle}
        >
          <div>
            <h2 className="font-headline text-[18px] leading-[26px] font-semibold text-primary">
              {t.buyers.profileTitle}
            </h2>
            <p className="font-label text-[14px] leading-[21px] text-slate-muted mt-1">
              {t.buyers.profileSubtitle}
            </p>
          </div>

          <form onSubmit={handleSaveProfileSubmit} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-[12px] leading-[16px] font-medium text-on-surface">
                {t.buyers.displayNameLabel}
              </span>
              <input
                type="text"
                dir="auto"
                required
                value={displayName}
                onChange={(e) => {
                  setDisplayName(e.target.value);
                  setProfileToast(false);
                }}
                className="h-10 px-3 rounded-[8px] bg-surface border border-silver-gray text-on-surface font-body text-[14px] focus:outline-none focus:border-jade-green focus:ring-2 focus:ring-jade-green"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-[12px] leading-[16px] font-medium text-on-surface">
                {t.buyers.publicPhoneLabel}
              </span>
              <input
                type="tel"
                dir="ltr"
                required
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  setProfileToast(false);
                }}
                className="h-10 px-3 rounded-[8px] bg-surface border border-silver-gray text-on-surface font-label text-[14px] tabular-nums focus:outline-none focus:border-jade-green focus:ring-2 focus:ring-jade-green"
              />
              {phoneError && (
                <span
                  className="font-label text-[12px] leading-[16px] font-medium text-status-error"
                  role="alert"
                >
                  {phoneError}
                </span>
              )}
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-[12px] leading-[16px] font-medium text-on-surface">
                {t.buyers.brandTitleLabel}
              </span>
              <input
                type="text"
                value={brandTitle}
                onChange={(e) => {
                  setBrandTitle(e.target.value);
                  setProfileToast(false);
                }}
                className="h-10 px-3 rounded-[8px] bg-surface border border-silver-gray text-on-surface font-label text-[14px] focus:outline-none focus:border-jade-green focus:ring-2 focus:ring-jade-green"
              />
            </label>

            <button
              type="submit"
              className="h-10 px-4 w-full rounded-[8px] bg-jade-green hover:bg-jade-hover text-primary font-label text-[14px] leading-[20px] font-medium inline-flex items-center justify-center gap-2 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jade-green"
            >
              <Save className="w-4 h-4" aria-hidden="true" />
              <span>{t.buyers.saveProfile}</span>
            </button>
          </form>

          {profileToast && (
            <div
              role="status"
              className="rounded-[8px] bg-jade-tint border border-jade-green px-3 py-2 font-label text-[12px] leading-[16px] font-medium text-jade-text"
            >
              {t.buyers.profileSavedToast}
            </div>
          )}
        </aside>
      </div>

      {/* Add / Edit Buyer Request Modal */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-primary/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="buyer-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
        >
          <div className="w-full max-w-lg bg-surface border border-silver-gray rounded-[12px] p-6 flex flex-col gap-5 shadow-xl">
            <div className="flex items-center justify-between gap-4 border-b border-silver-gray pb-3">
              <h3
                id="buyer-modal-title"
                className="font-headline text-[18px] leading-[26px] font-semibold text-primary"
              >
                {editingBuyerId ? t.buyers.editModalTitle : t.buyers.modalTitle}
              </h3>
              <button
                type="button"
                onClick={closeModal}
                aria-label={t.buyers.cancel}
                className="p-1.5 rounded text-slate-muted hover:text-primary hover:bg-surface-subtle transition-colors"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleBuyerSubmit} className="flex flex-col gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1.5 sm:col-span-2">
                  <span className="font-label text-[12px] leading-[16px] font-medium text-on-surface">
                    {t.buyers.buyerNameLabel}
                  </span>
                  <input
                    type="text"
                    required
                    autoFocus
                    dir="auto"
                    value={buyerName}
                    onChange={(e) => setBuyerName(e.target.value)}
                    placeholder={t.buyers.buyerNamePlaceholder}
                    className="h-10 px-3 rounded-[8px] bg-surface border border-silver-gray text-on-surface font-body text-[14px] focus:outline-none focus:border-jade-green focus:ring-2 focus:ring-jade-green"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-[12px] leading-[16px] font-medium text-on-surface">
                    {t.buyers.targetAreaLabel}
                  </span>
                  <input
                    type="text"
                    required
                    dir="auto"
                    value={buyerArea}
                    onChange={(e) => setBuyerArea(e.target.value)}
                    placeholder={t.buyers.targetAreaPlaceholder}
                    className="h-10 px-3 rounded-[8px] bg-surface border border-silver-gray text-on-surface font-body text-[14px] focus:outline-none focus:border-jade-green focus:ring-2 focus:ring-jade-green"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-[12px] leading-[16px] font-medium text-on-surface">
                    {t.buyers.propertyTypeLabel}
                  </span>
                  <select
                    value={buyerType}
                    onChange={(e) => setBuyerType(e.target.value as PropertyType)}
                    className="h-10 px-3 rounded-[8px] bg-surface border border-silver-gray text-on-surface font-label text-[14px] focus:outline-none focus:border-jade-green focus:ring-2 focus:ring-jade-green"
                  >
                    <option value="Apartment">{t.propertyTypes.Apartment}</option>
                    <option value="Duplex">{t.propertyTypes.Duplex}</option>
                    <option value="Villa">{t.propertyTypes.Villa}</option>
                    <option value="Commercial">{t.propertyTypes.Commercial}</option>
                  </select>
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-[12px] leading-[16px] font-medium text-on-surface">
                    {t.buyers.transactionTypeLabel}
                  </span>
                  <select
                    value={buyerTransactionType}
                    onChange={(e) => setBuyerTransactionType(e.target.value as TransactionType)}
                    className="h-10 px-3 rounded-[8px] bg-surface border border-silver-gray text-on-surface font-label text-[14px] focus:outline-none focus:border-jade-green focus:ring-2 focus:ring-jade-green"
                  >
                    <option value="Sale">{t.transactionTypes.Sale}</option>
                    <option value="Rent">{t.transactionTypes.Rent}</option>
                  </select>
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-[12px] leading-[16px] font-medium text-on-surface">
                    {t.buyers.minAreaLabel}
                  </span>
                  <input
                    type="number"
                    min={10}
                    dir="ltr"
                    value={buyerMinArea}
                    onChange={(e) => setBuyerMinArea(e.target.value)}
                    placeholder={t.buyers.minAreaPlaceholder}
                    className="h-10 px-3 rounded-[8px] bg-surface border border-silver-gray text-on-surface font-label text-[14px] tabular-nums focus:outline-none focus:border-jade-green focus:ring-2 focus:ring-jade-green"
                  />
                </label>

                <label className="flex flex-col gap-1.5 sm:col-span-2">
                  <span className="font-label text-[12px] leading-[16px] font-medium text-on-surface">
                    {t.buyers.maxBudgetLabel}
                  </span>
                  <input
                    type="number"
                    required
                    min={1000}
                    dir="ltr"
                    value={buyerBudget}
                    onChange={(e) => setBuyerBudget(e.target.value)}
                    placeholder="4000000"
                    className="h-10 px-3 rounded-[8px] bg-surface border border-silver-gray text-on-surface font-label text-[14px] tabular-nums focus:outline-none focus:border-jade-green focus:ring-2 focus:ring-jade-green"
                  />
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-silver-gray">
                <button
                  type="button"
                  onClick={closeModal}
                  className="h-10 px-4 rounded-[8px] bg-surface border border-silver-gray text-primary font-label text-[14px] leading-[20px] font-medium hover:bg-surface-subtle"
                >
                  {t.buyers.cancel}
                </button>
                <button
                  type="submit"
                  className="h-10 px-4 rounded-[8px] bg-jade-green hover:bg-jade-hover text-primary font-label text-[14px] leading-[20px] font-medium"
                >
                  {editingBuyerId ? t.buyers.saveChanges : t.buyers.saveBuyer}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
