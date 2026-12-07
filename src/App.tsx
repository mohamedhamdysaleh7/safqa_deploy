import { useCallback, useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { AlertCircle, Check, Copy } from 'lucide-react';
import { AuthView } from './components/AuthView';
import { BulkIngestionView } from './components/BulkIngestionView';
import { BuyerRequestsView } from './components/BuyerRequestsView';
import { CardGeneratorView } from './components/CardGeneratorView';
import { Navbar } from './components/Navbar';
import { supabase } from './lib/supabase';
import {
  createUserBuyer,
  deleteUserBuyer,
  deleteUserListing,
  fetchUserBuyers,
  fetchUserListings,
  fetchUserProfile,
  replaceUserListings,
  updateUserBuyer,
  updateUserListing,
  upsertUserProfile,
} from './services/supabaseData';
import { AppTab, BrokerProfile, BuyerRequest, Language, PropertyListing } from './types/safqa';
import { getTranslations } from './utils/i18n';
import { recomputeDuplicates } from './utils/whatsappParser';

const LANG_STORAGE_KEY = 'safqa_lang_v1';

const EMPTY_PROFILE: BrokerProfile = {
  displayName: '',
  phone: '',
  brandTitle: '',
};

const SUPABASE_GRANT_SQL = `GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.listings TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.buyer_requests TO authenticated;`;

function isPermissionDeniedError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { code?: string; message?: string };
  return (
    e.code === '42501' ||
    Boolean(e.message && e.message.toLowerCase().includes('permission denied'))
  );
}

function readStoredLang(): Language {
  try {
    const raw = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (!raw) return 'en';
    const parsed = JSON.parse(raw);
    return parsed === 'ar' ? 'ar' : 'en';
  } catch {
    return 'en';
  }
}

export default function App() {
  const [lang, setLang] = useState<Language>(readStoredLang);
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [dataLoading, setDataLoading] = useState<boolean>(false);
  const [isLoggingOut, setIsLoggingOut] = useState<boolean>(false);
  const [syncError, setSyncError] = useState<string>('');
  const [permissionError, setPermissionError] = useState<boolean>(false);
  const [sqlCopied, setSqlCopied] = useState<boolean>(false);

  const [activeTab, setActiveTab] = useState<AppTab>('ingestion');
  const [listings, setListings] = useState<PropertyListing[]>([]);
  const [buyers, setBuyers] = useState<BuyerRequest[]>([]);
  const [profile, setProfile] = useState<BrokerProfile>(EMPTY_PROFILE);
  const [selectedListingId, setSelectedListingId] = useState<string>('');

  const t = getTranslations(lang);

  useEffect(() => {
    const dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.dir = dir;
    document.documentElement.lang = lang;
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, JSON.stringify(lang));
    } catch {
      // Ignore storage quota errors
    }
  }, [lang]);

  useEffect(() => {
    let mounted = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!mounted) return;
        setSession(data.session ?? null);
        setAuthLoading(false);
      })
      .catch(() => {
        if (!mounted) return;
        setSession(null);
        setAuthLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession ?? null);
      setAuthLoading(false);
      if (!nextSession) {
        setListings([]);
        setBuyers([]);
        setProfile(EMPTY_PROFILE);
        setSelectedListingId('');
        setSyncError('');
        setPermissionError(false);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const handleSupabaseError = useCallback(
    (err: unknown, logContext: string) => {
      console.error(logContext, err);
      if (isPermissionDeniedError(err)) {
        setPermissionError(true);
        setSyncError('');
      } else {
        setSyncError(getTranslations(lang).auth.syncError);
      }
    },
    [lang]
  );

  const loadWorkspaceData = useCallback(
    async (activeSession: Session) => {
      const userId = activeSession.user.id;
      const emailPrefix = activeSession.user.email?.split('@')[0] ?? '';
      const fallbackName = emailPrefix || (lang === 'ar' ? 'وسيط عقاري' : 'Broker');

      setDataLoading(true);
      setSyncError('');
      setPermissionError(false);

      const results = await Promise.allSettled([
        fetchUserProfile(userId, fallbackName),
        fetchUserListings(userId),
        fetchUserBuyers(userId),
      ]);

      const [profileRes, listingsRes, buyersRes] = results;

      if (profileRes.status === 'fulfilled') {
        setProfile(profileRes.value);
      } else {
        setProfile({ displayName: fallbackName, phone: '', brandTitle: '' });
      }

      if (listingsRes.status === 'fulfilled') {
        setListings(listingsRes.value);
        setSelectedListingId(listingsRes.value[0]?.id ?? '');
      }

      if (buyersRes.status === 'fulfilled') {
        setBuyers(buyersRes.value);
      }

      const rejected = results.filter(
        (r): r is PromiseRejectedResult => r.status === 'rejected'
      );
      if (rejected.length > 0) {
        const permDenied = rejected.some((r) => isPermissionDeniedError(r.reason));
        console.error('Supabase workspace load failed:', rejected[0].reason);
        if (permDenied) {
          setPermissionError(true);
        } else {
          setSyncError(getTranslations(lang).auth.syncError);
        }
      }

      setDataLoading(false);
    },
    [lang]
  );

  useEffect(() => {
    if (!session?.user?.id) return;
    void loadWorkspaceData(session);
  }, [session?.user?.id, loadWorkspaceData]);

  async function handleCopySqlFix() {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(SUPABASE_GRANT_SQL);
      }
      setSqlCopied(true);
      setTimeout(() => setSqlCopied(false), 2500);
    } catch {
      setSqlCopied(false);
    }
  }

  async function handleLogout() {
    setIsLoggingOut(true);
    try {
      await supabase.auth.signOut();
      setActiveTab('ingestion');
    } finally {
      setIsLoggingOut(false);
    }
  }

  async function handleReplaceListings(nextListings: PropertyListing[]) {
    if (!session?.user?.id) return;
    setSyncError('');
    setPermissionError(false);
    try {
      const saved = await replaceUserListings(session.user.id, nextListings);
      setListings(saved);
      setSelectedListingId(saved[0]?.id ?? '');
    } catch (err) {
      handleSupabaseError(err, 'Supabase replace listings failed:');
      throw err;
    }
  }

  async function handleUpdateListing(id: string, updates: Partial<PropertyListing>) {
    if (!session?.user?.id) return;
    setSyncError('');
    setPermissionError(false);

    const previous = listings;
    const recomputed = recomputeDuplicates(
      previous.map((item) => (item.id === id ? { ...item, ...updates } : item))
    );

    setListings(recomputed);

    try {
      await updateUserListing(session.user.id, id, updates);
    } catch (err) {
      setListings(previous);
      handleSupabaseError(err, 'Supabase update listing failed:');
    }
  }

  async function handleDismissListing(id: string) {
    if (!session?.user?.id) return;
    setSyncError('');
    setPermissionError(false);

    const previous = listings;
    const remaining = recomputeDuplicates(previous.filter((item) => item.id !== id));
    setListings(remaining);
    if (selectedListingId === id) {
      setSelectedListingId(remaining[0]?.id ?? '');
    }

    try {
      await deleteUserListing(session.user.id, id);
    } catch (err) {
      setListings(previous);
      handleSupabaseError(err, 'Supabase delete listing failed:');
    }
  }

  function handleGenerateCard(listingId: string) {
    setSelectedListingId(listingId);
    setActiveTab('generator');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleAddBuyer(buyerInput: Omit<BuyerRequest, 'id'>) {
    if (!session?.user?.id) return;
    setSyncError('');
    setPermissionError(false);
    try {
      const created = await createUserBuyer(session.user.id, buyerInput);
      setBuyers((prev) => [created, ...prev]);
    } catch (err) {
      handleSupabaseError(err, 'Supabase create buyer failed:');
    }
  }

  async function handleUpdateBuyer(id: string, buyerInput: Omit<BuyerRequest, 'id'>) {
    if (!session?.user?.id) return;
    setSyncError('');
    setPermissionError(false);
    const previous = buyers;
    setBuyers((prev) => prev.map((b) => (b.id === id ? { ...buyerInput, id } : b)));
    try {
      const updated = await updateUserBuyer(session.user.id, id, buyerInput);
      setBuyers((prev) => prev.map((b) => (b.id === id ? updated : b)));
    } catch (err) {
      setBuyers(previous);
      handleSupabaseError(err, 'Supabase update buyer failed:');
    }
  }

  async function handleDeleteBuyer(id: string) {
    if (!session?.user?.id) return;
    setSyncError('');
    setPermissionError(false);
    const previous = buyers;
    setBuyers((prev) => prev.filter((b) => b.id !== id));
    try {
      await deleteUserBuyer(session.user.id, id);
    } catch (err) {
      setBuyers(previous);
      handleSupabaseError(err, 'Supabase delete buyer failed:');
    }
  }

  async function handleSaveProfile(nextProfile: BrokerProfile) {
    if (!session?.user?.id) return;
    setSyncError('');
    setPermissionError(false);
    try {
      const saved = await upsertUserProfile(session.user.id, nextProfile);
      setProfile(saved);
    } catch (err) {
      handleSupabaseError(err, 'Supabase save profile failed:');
      throw err;
    }
  }

  if (authLoading) {
    return (
      <div
        dir={lang === 'ar' ? 'rtl' : 'ltr'}
        className="min-h-screen flex items-center justify-center bg-surface-subtle text-primary p-6"
      >
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 rounded-full border-2 border-jade-green border-t-transparent animate-spin" />
          <p className="font-label text-[14px] text-slate-muted">{t.auth.loadingWorkspace}</p>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <AuthView
        lang={lang}
        onToggleLang={() => setLang((prev) => (prev === 'en' ? 'ar' : 'en'))}
      />
    );
  }

  return (
    <div
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
      className={`min-h-screen flex flex-col bg-surface-subtle text-on-surface ${
        lang === 'ar' ? 'font-body' : ''
      }`}
    >
      <Navbar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        profile={profile}
        userEmail={session.user.email}
        lang={lang}
        onToggleLang={() => setLang((prev) => (prev === 'en' ? 'ar' : 'en'))}
        onLogout={handleLogout}
        isLoggingOut={isLoggingOut}
      />

      {permissionError && (
        <div className="max-w-[1280px] w-full mx-auto px-6 pt-4">
          <div
            role="alert"
            className="rounded-[12px] bg-warn-tint border border-warn-text/30 p-4 flex flex-col gap-3 text-warn-text"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 font-label text-[14px] font-semibold">
                <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{t.auth.permissionErrorTitle}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopySqlFix}
                  className="px-3 py-1.5 rounded-[8px] bg-surface border border-warn-text/30 font-label text-[12px] font-medium text-primary hover:bg-surface-subtle inline-flex items-center gap-1.5"
                >
                  {sqlCopied ? (
                    <Check className="w-3.5 h-3.5 text-jade-text" aria-hidden="true" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>{sqlCopied ? t.auth.sqlCopied : t.auth.copySqlFix}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void loadWorkspaceData(session)}
                  className="px-3 py-1.5 rounded-[8px] bg-primary text-on-primary font-label text-[12px] font-medium hover:opacity-90"
                >
                  {t.auth.retry}
                </button>
                <button
                  type="button"
                  onClick={() => setPermissionError(false)}
                  className="px-2 py-1 font-label text-[12px] text-slate-muted hover:text-primary"
                >
                  {t.auth.dismissError}
                </button>
              </div>
            </div>
            <p className="font-label text-[13px] leading-[20px]">{t.auth.permissionErrorBody}</p>
            <pre
              dir="ltr"
              className="rounded-[8px] bg-primary text-slate-100 p-3 text-[12px] leading-[18px] font-mono overflow-x-auto"
            >
              {SUPABASE_GRANT_SQL}
            </pre>
          </div>
        </div>
      )}

      {syncError && !permissionError && (
        <div className="max-w-[1280px] w-full mx-auto px-6 pt-4">
          <div
            role="alert"
            className="rounded-[8px] bg-red-50 border border-status-error/40 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-status-error"
          >
            <div className="flex items-center gap-2 font-label text-[13px] font-medium">
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{syncError}</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void loadWorkspaceData(session)}
                className="px-3 py-1 rounded bg-white border border-status-error/30 font-label text-[12px] font-medium text-status-error hover:bg-red-100"
              >
                {t.auth.retry}
              </button>
              <button
                type="button"
                onClick={() => setSyncError('')}
                className="px-2 py-1 font-label text-[12px] text-slate-muted hover:text-primary"
              >
                {t.auth.dismissError}
              </button>
            </div>
          </div>
        </div>
      )}

      {dataLoading ? (
        <main className="flex-1 max-w-[1280px] w-full mx-auto p-6" aria-busy="true">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-4 h-80 rounded-[12px] bg-surface border border-silver-gray animate-pulse" />
            <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="h-56 rounded-[12px] bg-surface border border-silver-gray animate-pulse" />
              <div className="h-56 rounded-[12px] bg-surface border border-silver-gray animate-pulse" />
              <div className="h-56 rounded-[12px] bg-surface border border-silver-gray animate-pulse" />
              <div className="h-56 rounded-[12px] bg-surface border border-silver-gray animate-pulse" />
            </div>
          </div>
        </main>
      ) : (
        <>
          {activeTab === 'ingestion' && (
            <BulkIngestionView
              listings={listings}
              buyers={buyers}
              lang={lang}
              onReplaceListings={handleReplaceListings}
              onUpdateListing={handleUpdateListing}
              onDismissListing={handleDismissListing}
              onGenerateCard={handleGenerateCard}
            />
          )}

          {activeTab === 'generator' && (
            <CardGeneratorView
              listings={listings}
              buyers={buyers}
              profile={profile}
              lang={lang}
              selectedListingId={selectedListingId}
              onSelectListing={setSelectedListingId}
              onUpdateListing={handleUpdateListing}
            />
          )}

          {activeTab === 'buyers' && (
            <BuyerRequestsView
              buyers={buyers}
              listings={listings}
              profile={profile}
              lang={lang}
              onAddBuyer={handleAddBuyer}
              onUpdateBuyer={handleUpdateBuyer}
              onDeleteBuyer={handleDeleteBuyer}
              onSaveProfile={handleSaveProfile}
            />
          )}
        </>
      )}
    </div>
  );
}
