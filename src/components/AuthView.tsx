import React, { useState } from 'react';
import { Check, Eye, EyeOff, Languages, Lock, Mail } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Language } from '../types/safqa';
import { getTranslations } from '../utils/i18n';

interface AuthViewProps {
  lang: Language;
  onToggleLang: () => void;
}

function mapSupabaseAuthError(message: string, lang: Language): string {
  const t = getTranslations(lang).auth;
  const lower = message.toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return t.errInvalidCreds;
  }
  if (lower.includes('already registered') || lower.includes('user already exists')) {
    return t.errEmailExists;
  }
  if (lower.includes('email not confirmed')) {
    return t.errEmailNotConfirmed;
  }
  if (lower.includes('password') && (lower.includes('6') || lower.includes('short'))) {
    return t.errShortPassword;
  }
  if (lower.includes('invalid email')) {
    return t.errInvalidEmail;
  }
  return message || t.errGeneric;
}

export function AuthView({ lang, onToggleLang }: AuthViewProps) {
  const t = getTranslations(lang);
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [noticeMsg, setNoticeMsg] = useState<string>('');

  function switchMode(nextMode: 'signin' | 'signup') {
    setMode(nextMode);
    setErrorMsg('');
    setNoticeMsg('');
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMsg(t.auth.errInvalidEmail);
      return;
    }
    if (password.length < 6) {
      setErrorMsg(t.auth.errShortPassword);
      return;
    }

    setSubmitting(true);
    setErrorMsg('');
    setNoticeMsg('');

    try {
      if (mode === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });
        if (error) {
          setErrorMsg(mapSupabaseAuthError(error.message, lang));
        }
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: trimmedEmail,
          password,
        });
        if (error) {
          setErrorMsg(mapSupabaseAuthError(error.message, lang));
        } else if (data.user && !data.session) {
          setNoticeMsg(t.auth.checkEmailNotice);
          setPassword('');
        }
      }
    } catch {
      setErrorMsg(t.auth.errGeneric);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
      className="min-h-screen flex flex-col bg-surface-subtle text-on-surface"
    >
      {/* Top Bar matching app header contract */}
      <header className="h-16 bg-primary text-on-primary border-b border-primary">
        <div className="max-w-[1280px] mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="inline-flex items-center gap-2.5 shrink-0">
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
          </div>

          <button
            type="button"
            onClick={onToggleLang}
            aria-label={t.langToggleAria}
            className="h-9 px-3 rounded border border-slate-600 hover:border-jade-green text-on-primary hover:text-jade-green font-body text-[13px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jade-green"
          >
            <Languages className="w-4 h-4" aria-hidden="true" />
            <span>{t.langToggle}</span>
          </button>
        </div>
      </header>

      {/* Main Split Auth Layout */}
      <main className="flex-1 flex items-center justify-center px-4 py-8 sm:px-6">
        <div className="max-w-[1024px] w-full grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left Panel: Brand & Workflow Value Proposition */}
          <section className="lg:col-span-6 bg-primary text-on-primary rounded-[12px] p-8 flex flex-col justify-between gap-8">
            <div className="flex flex-col gap-4">
              <div className="inline-flex items-center gap-2.5">
                <svg
                  width="36"
                  height="36"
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
                <span className="font-headline text-[24px] font-bold text-on-primary">
                  {t.brand}
                </span>
              </div>

              <h1 className="font-headline text-[26px] leading-[36px] font-bold text-on-primary [text-wrap:balance]">
                {t.auth.tagline}
              </h1>
              <p className="font-body text-[15px] leading-[24px] text-silver-gray">
                {t.auth.subtitle}
              </p>
            </div>

            <ul className="flex flex-col gap-3.5 border-t border-slate-800 pt-6">
              {[t.auth.feature1, t.auth.feature2, t.auth.feature3].map((feature, idx) => (
                <li key={idx} className="flex items-start gap-3">
                  <span className="mt-0.5 w-5 h-5 rounded-full bg-jade-green/20 text-jade-green flex items-center justify-center shrink-0">
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                  <span className="font-body text-[14px] leading-[22px] text-slate-200">
                    {feature}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          {/* Right Panel: Sign In / Create Account Form */}
          <section
            className="lg:col-span-6 bg-surface border border-silver-gray rounded-[12px] p-6 sm:p-8 flex flex-col justify-center gap-6"
            aria-label={mode === 'signin' ? t.auth.signInTab : t.auth.signUpTab}
          >
            {/* Segmented Mode Switch */}
            <div
              className="grid grid-cols-2 gap-1.5 p-1 bg-surface-subtle border border-silver-gray rounded-[8px]"
              role="tablist"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signin'}
                onClick={() => switchMode('signin')}
                className={
                  mode === 'signin'
                    ? 'h-10 rounded bg-primary text-on-primary font-label text-[14px] font-medium transition-colors duration-150 whitespace-nowrap'
                    : 'h-10 rounded bg-transparent text-slate-muted hover:text-primary font-label text-[14px] font-medium transition-colors duration-150 whitespace-nowrap'
                }
              >
                {t.auth.signInTab}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signup'}
                onClick={() => switchMode('signup')}
                className={
                  mode === 'signup'
                    ? 'h-10 rounded bg-primary text-on-primary font-label text-[14px] font-medium transition-colors duration-150 whitespace-nowrap'
                    : 'h-10 rounded bg-transparent text-slate-muted hover:text-primary font-label text-[14px] font-medium transition-colors duration-150 whitespace-nowrap'
                }
              >
                {t.auth.signUpTab}
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-[12px] leading-[16px] font-medium text-on-surface">
                  {t.auth.emailLabel}
                </span>
                <div className="relative">
                  <Mail
                    className="w-4 h-4 text-slate-muted absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="email"
                    dir="ltr"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={t.auth.emailPlaceholder}
                    className="h-11 w-full ps-10 pe-3 rounded-[8px] bg-surface border border-silver-gray text-on-surface font-label text-[14px] focus:outline-none focus:border-jade-green focus:ring-2 focus:ring-jade-green"
                  />
                </div>
              </label>

              <label className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-label text-[12px] leading-[16px] font-medium text-on-surface">
                    {t.auth.passwordLabel}
                  </span>
                  {mode === 'signup' && (
                    <span className="font-label text-[11px] text-slate-muted">
                      {t.auth.passwordHint}
                    </span>
                  )}
                </div>
                <div className="relative">
                  <Lock
                    className="w-4 h-4 text-slate-muted absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    dir="ltr"
                    required
                    minLength={6}
                    autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={t.auth.passwordPlaceholder}
                    className="h-11 w-full ps-10 pe-10 rounded-[8px] bg-surface border border-silver-gray text-on-surface font-label text-[14px] focus:outline-none focus:border-jade-green focus:ring-2 focus:ring-jade-green"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? t.auth.hidePassword : t.auth.showPassword}
                    className="absolute end-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-muted hover:text-primary rounded"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </label>

              {errorMsg && (
                <div
                  role="alert"
                  className="rounded-[8px] bg-red-50 border border-status-error/30 px-3.5 py-2.5 font-label text-[13px] leading-[18px] font-medium text-status-error"
                >
                  {errorMsg}
                </div>
              )}

              {noticeMsg && (
                <div
                  role="status"
                  className="rounded-[8px] bg-jade-tint border border-jade-green px-3.5 py-2.5 font-label text-[13px] leading-[18px] font-medium text-jade-text"
                >
                  {noticeMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="h-11 px-4 mt-1 w-full rounded-[8px] bg-jade-green hover:bg-jade-hover text-primary font-label text-[14px] leading-[20px] font-semibold inline-flex items-center justify-center transition-colors duration-150 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jade-green"
              >
                {submitting
                  ? mode === 'signin'
                    ? t.auth.signingIn
                    : t.auth.signingUp
                  : mode === 'signin'
                    ? t.auth.signInBtn
                    : t.auth.signUpBtn}
              </button>
            </form>

            <div className="text-center border-t border-silver-gray pt-4">
              <button
                type="button"
                onClick={() => switchMode(mode === 'signin' ? 'signup' : 'signin')}
                className="font-label text-[13px] font-medium text-primary hover:text-jade-text underline-offset-4 hover:underline"
              >
                {mode === 'signin' ? t.auth.switchToSignUp : t.auth.switchToSignIn}
              </button>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
