import { Languages, LogOut } from 'lucide-react';
import { AppTab, BrokerProfile, Language } from '../types/safqa';
import { getTranslations } from '../utils/i18n';

interface NavbarProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  profile: BrokerProfile;
  userEmail?: string;
  lang: Language;
  onToggleLang: () => void;
  onLogout: () => void;
  isLoggingOut?: boolean;
}

export function Navbar({
  activeTab,
  onSelectTab,
  profile,
  userEmail,
  lang,
  onToggleLang,
  onLogout,
  isLoggingOut = false,
}: NavbarProps) {
  const t = getTranslations(lang);

  const navItems: Array<{ id: AppTab; label: string }> = [
    { id: 'ingestion', label: t.nav.ingestion },
    { id: 'generator', label: t.nav.generator },
    { id: 'buyers', label: t.nav.buyers },
  ];

  const brokerNameLabel = profile.displayName.trim() || userEmail || '';
  const brokerPhoneLabel = profile.phone.trim();

  return (
    <header className="sticky top-0 z-30 h-16 bg-primary text-on-primary border-b border-primary">
      <div className="max-w-[1280px] mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4 sm:gap-6">
        <button
          type="button"
          onClick={() => onSelectTab('ingestion')}
          className="min-w-[108px] px-2 py-1 inline-flex items-center gap-2.5 shrink-0 text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jade-green rounded"
          aria-label="Safqa Home"
        >
          <svg
            width="32"
            height="32"
            viewBox="0 0 36 36"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <path
              d="M18 5L30 14.5V29H22.5V20.5H13.5V29H6V14.5L18 5Z"
              stroke="#10B981"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <path
              d="M12.5 18.5L16.5 22.5L25 14"
              stroke="#10B981"
              strokeWidth="2.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span className="font-headline text-[18px] leading-[26px] font-semibold text-on-primary tracking-tight whitespace-nowrap">
            {t.brand}
          </span>
        </button>

        <nav aria-label="Primary" className="flex items-center gap-1 sm:gap-2 overflow-x-auto">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={
                  isActive
                    ? 'px-3 py-1.5 rounded bg-jade-green text-primary font-label text-[14px] leading-[20px] font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white'
                    : 'px-3 py-1.5 rounded text-silver-gray hover:text-on-primary font-label text-[14px] leading-[20px] font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jade-green'
                }
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          {brokerNameLabel && (
            <div className="hidden lg:flex items-center gap-2.5">
              <span
                className="font-body text-[14px] leading-[22px] font-medium text-on-primary whitespace-nowrap max-w-[160px] truncate"
                dir="auto"
              >
                {brokerNameLabel}
              </span>
              {brokerPhoneLabel && (
                <span
                  className="text-silver-gray font-label text-[12px] leading-[16px] font-medium tabular-nums whitespace-nowrap"
                  dir="ltr"
                >
                  {brokerPhoneLabel}
                </span>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={onToggleLang}
            aria-label={t.langToggleAria}
            className="h-9 px-3 rounded border border-slate-600 hover:border-jade-green text-on-primary hover:text-jade-green font-body text-[13px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jade-green"
          >
            <Languages className="w-4 h-4" aria-hidden="true" />
            <span>{t.langToggle}</span>
          </button>

          <button
            type="button"
            disabled={isLoggingOut}
            onClick={onLogout}
            aria-label={t.nav.logout}
            className="h-9 px-3 rounded border border-slate-600 hover:border-status-error text-silver-gray hover:text-white font-label text-[13px] font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors duration-150 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-status-error"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">{t.nav.logout}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
