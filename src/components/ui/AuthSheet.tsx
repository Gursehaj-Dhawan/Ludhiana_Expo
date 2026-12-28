import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { BottomSheet } from './MotionPrimitives';
import { AppLogo } from './AppLogo';

const DEMO_ACCOUNTS = [
  { label: 'Buyer Demo', email: 'buyer@demo.ludhianaexpo.in', pass: 'Buyer@2026', role: 'Arjun Mehta' },
  { label: 'Manufacturer Demo', email: 'owner@demo.satlujsteel.in', pass: 'Industry@2026', role: 'Satluj Steels' },
  { label: 'Admin Demo', email: 'admin@demo.ludhianaexpo.in', pass: 'Admin@2026', role: 'Operations' },
];

export function AuthSheet() {
  const {
    authSheetOpen,
    authSheetMode,
    authSheetReason,
    closeAuthSheet,
    handleLogin,
    handleRegisterBuyer,
    navigate,
  } = useApp();

  const [mode, setMode] = useState<'login' | 'register'>(authSheetMode);
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // Login form
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Buyer registration form
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [businessType, setBusinessType] = useState('OEM Buyer');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('Punjab');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [accepted, setAccepted] = useState(false);

  useEffect(() => {
    setMode(authSheetMode);
    setError('');
  }, [authSheetMode, authSheetOpen]);

  const submitLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await handleLogin(email, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed.');
    } finally {
      setBusy(false);
    }
  };

  const submitRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!accepted) {
      setError('Please accept the Terms and Privacy Policy to continue.');
      return;
    }
    setBusy(true);
    try {
      await handleRegisterBuyer({
        fullName,
        email: regEmail,
        phone,
        companyName: companyName || undefined,
        businessType,
        city,
        state: stateName,
        country: 'India',
        password: regPassword,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <BottomSheet
      open={authSheetOpen}
      onClose={closeAuthSheet}
      title={mode === 'login' ? 'Sign in to LudhianaExpo' : 'Create Free Buyer Account'}
      subtitle={
        authSheetReason ??
        (mode === 'login'
          ? 'Access protected manufacturer contacts, RFQs, and messaging.'
          : 'Standard buyer access and contact reveals are free.')
      }
    >
      <div className="mb-5 flex items-center gap-3">
        <AppLogo size={36} />
        <div className="grid flex-1 grid-cols-2 gap-1 rounded-xl bg-[#F1F5F9] dark:bg-[#1E293B] p-1">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`h-9 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
              mode === 'login'
                ? 'bg-white dark:bg-[#0F172A] text-[#0F172A] dark:text-[#F8FAFC] shadow-xs'
                : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
            }}
            className={`h-9 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
              mode === 'register'
                ? 'bg-white dark:bg-[#0F172A] text-[#0F172A] dark:text-[#F8FAFC] shadow-xs'
                : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
            }`}
          >
            Register Free
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-[#DC2626]/30 bg-[#FEF2F2] dark:bg-[#450A0A]/40 px-4 py-2.5 text-sm text-[#DC2626] dark:text-[#FCA5A5]"
        >
          {error}
        </div>
      )}

      {mode === 'login' ? (
        <form onSubmit={submitLogin} className="space-y-4">
          <div>
            <label htmlFor="auth-email" className="block text-xs font-medium text-[#475569] dark:text-[#CBD5E1] mb-1.5">
              Email address
            </label>
            <input
              id="auth-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@company.com"
              className="h-11 w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3.5 text-sm text-[#0F172A] dark:text-[#F8FAFC] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
            />
          </div>
          <div>
            <label htmlFor="auth-password" className="block text-xs font-medium text-[#475569] dark:text-[#CBD5E1] mb-1.5">
              Password
            </label>
            <div className="relative">
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="h-11 w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3.5 pr-11 text-sm text-[#0F172A] dark:text-[#F8FAFC] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
              />
              <button
                type="button"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((s) => !s)}
                className="absolute right-1 top-1 flex h-9 w-9 items-center justify-center rounded-lg text-[#64748B] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-[#F8FAFC] cursor-pointer"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#2563EB] text-sm font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-60 transition-colors cursor-pointer"
          >
            <Lock className="h-4 w-4" />
            {busy ? 'Signing in...' : 'Sign In Securely'}
          </button>

          <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#334155] bg-[#EFF6FF]/60 dark:bg-[#1E293B]/60 p-3.5">
            <p className="text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] mb-2">
              Development seed accounts (verified via scrypt backend auth)
            </p>
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword(acc.pass);
                    setError('');
                  }}
                  className="rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#0F172A] px-2.5 py-2 text-left hover:border-[#2563EB] transition-colors cursor-pointer"
                >
                  <p className="text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA]">{acc.label}</p>
                  <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate">{acc.role}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between pt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
            <span>Own a manufacturing unit?</span>
            <button
              type="button"
              onClick={() => {
                closeAuthSheet();
                navigate({ view: 'register_industry' });
              }}
              className="font-semibold text-[#2563EB] dark:text-[#60A5FA] hover:underline cursor-pointer"
            >
              Register Industry Stall
            </button>
          </div>
        </form>
      ) : (
        <form onSubmit={submitRegister} className="space-y-3.5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="reg-name" className="block text-xs font-medium text-[#475569] dark:text-[#CBD5E1] mb-1">
                Full name
              </label>
              <input
                id="reg-name"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Rohan Sharma"
                className="h-10 w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3 text-sm text-[#0F172A] dark:text-[#F8FAFC] focus:border-[#2563EB] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="reg-phone" className="block text-xs font-medium text-[#475569] dark:text-[#CBD5E1] mb-1">
                Mobile number
              </label>
              <input
                id="reg-phone"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98XXX XXXXX"
                className="h-10 w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3 text-sm text-[#0F172A] dark:text-[#F8FAFC] focus:border-[#2563EB] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="reg-email" className="block text-xs font-medium text-[#475569] dark:text-[#CBD5E1] mb-1">
              Business email
            </label>
            <input
              id="reg-email"
              type="email"
              required
              value={regEmail}
              onChange={(e) => setRegEmail(e.target.value)}
              placeholder="sourcing@company.in"
              className="h-10 w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3 text-sm text-[#0F172A] dark:text-[#F8FAFC] focus:border-[#2563EB] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="reg-company" className="block text-xs font-medium text-[#475569] dark:text-[#CBD5E1] mb-1">
                Company (optional)
              </label>
              <input
                id="reg-company"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Company name"
                className="h-10 w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3 text-sm text-[#0F172A] dark:text-[#F8FAFC] focus:border-[#2563EB] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="reg-type" className="block text-xs font-medium text-[#475569] dark:text-[#CBD5E1] mb-1">
                Business type
              </label>
              <select
                id="reg-type"
                value={businessType}
                onChange={(e) => setBusinessType(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3 text-sm text-[#0F172A] dark:text-[#F8FAFC] focus:border-[#2563EB] focus:outline-none"
              >
                <option>OEM Buyer</option>
                <option>Distributor / Wholesaler</option>
                <option>Export House</option>
                <option>Procurement Consultant</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="reg-city" className="block text-xs font-medium text-[#475569] dark:text-[#CBD5E1] mb-1">
                City
              </label>
              <input
                id="reg-city"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Delhi"
                className="h-10 w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3 text-sm text-[#0F172A] dark:text-[#F8FAFC] focus:border-[#2563EB] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="reg-state" className="block text-xs font-medium text-[#475569] dark:text-[#CBD5E1] mb-1">
                State
              </label>
              <input
                id="reg-state"
                required
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3 text-sm text-[#0F172A] dark:text-[#F8FAFC] focus:border-[#2563EB] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="reg-password" className="block text-xs font-medium text-[#475569] dark:text-[#CBD5E1] mb-1">
              Password (min 8 chars, letters + numbers)
            </label>
            <input
              id="reg-password"
              type="password"
              required
              value={regPassword}
              onChange={(e) => setRegPassword(e.target.value)}
              placeholder="Create strong password"
              className="h-10 w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3 text-sm text-[#0F172A] dark:text-[#F8FAFC] focus:border-[#2563EB] focus:outline-none"
            />
          </div>

          <label className="flex items-start gap-2.5 text-xs text-[#64748B] dark:text-[#94A3B8] cursor-pointer">
            <input
              type="checkbox"
              checked={accepted}
              onChange={(e) => setAccepted(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-[#CBD5E1] accent-[#2563EB]"
            />
            <span>I agree to the LudhianaExpo Terms of Use and Privacy Policy for direct B2B sourcing.</span>
          </label>

          <button
            type="submit"
            disabled={busy}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#2563EB] text-sm font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-60 transition-colors cursor-pointer"
          >
            <ShieldCheck className="h-4 w-4" />
            {busy ? 'Creating account...' : 'Create Free Buyer Account'}
          </button>
        </form>
      )}
    </BottomSheet>
  );
}
