import { useEffect, useState } from 'react';
import {
  Bell,
  Bookmark,
  Building2,
  Check,
  ChevronRight,
  CreditCard,
  FileCode2,
  FileSpreadsheet,
  LayoutDashboard,
  LogOut,
  Monitor,
  Moon,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { api } from '../../lib/api';
import { useApp } from '../../context/AppContext';
import { formatInr } from '../../shared/logic';
import type {
  AppNotification,
  IndustryPublic,
  Product,
  SubscriptionPlan,
  ThemePreference,
} from '../../shared/types';
import { MediaVisual } from '../ui/MediaVisual';

export function ProfileSettingsView() {
  const {
    user,
    theme,
    setTheme,
    navigate,
    openAuthSheet,
    handleLogout,
    unreadNotifications,
  } = useApp();

  const themeOptions: { id: ThemePreference; label: string; icon: typeof Sun }[] = [
    { id: 'light', label: 'Light', icon: Sun },
    { id: 'dark', label: 'Dark', icon: Moon },
    { id: 'system', label: 'System', icon: Monitor },
  ];

  const menuItems = [
    { label: 'Buyer Dashboard', view: 'buyer_dashboard' as const, icon: LayoutDashboard, show: Boolean(user) },
    { label: 'Manufacturer Studio', view: 'manufacturer_dashboard' as const, icon: Building2, show: user?.role === 'manufacturer' || user?.role === 'admin' },
    { label: 'Admin Verification Workspace', view: 'admin' as const, icon: ShieldCheck, show: user?.role === 'admin' },
    { label: 'Enquiries & RFQs', view: 'enquiries' as const, icon: FileSpreadsheet, show: true },
    { label: 'Saved Products & Industries', view: 'saved' as const, icon: Bookmark, show: true },
    { label: `Notifications${unreadNotifications ? ` (${unreadNotifications})` : ''}`, view: 'notifications' as const, icon: Bell, show: Boolean(user) },
    { label: 'Register Industry Stall', view: 'register_industry' as const, icon: Building2, show: true },
    { label: 'Membership Plans', view: 'subscriptions' as const, icon: CreditCard, show: true },
    { label: 'Flutter & Django Blueprint', view: 'blueprint' as const, icon: FileCode2, show: true },
  ].filter((m) => m.show);

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 pt-5 space-y-6">
      {/* Identity Card */}
      <section className="rounded-3xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E] p-6">
        {user ? (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#2563EB] to-[#06B6D4] font-display text-lg font-bold text-white">
                {user.fullName
                  .split(' ')
                  .slice(0, 2)
                  .map((w) => w[0])
                  .join('')}
              </div>
              <div className="min-w-0">
                <h1 className="font-display text-xl font-bold truncate">{user.fullName}</h1>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8] truncate">
                  {user.email} · {user.role.charAt(0).toUpperCase() + user.role.slice(1)} account
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="flex h-10 items-center justify-center gap-2 rounded-xl border border-[#E2E8F0] dark:border-[#334155] px-4 text-xs font-semibold text-[#DC2626] hover:bg-[#FEF2F2] dark:hover:bg-[#450A0A]/40 cursor-pointer whitespace-nowrap"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <h1 className="font-display text-xl font-bold">Guest Visitor</h1>
            <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
              Explore LudhianaExpo freely, or sign in for free to unlock manufacturer phone numbers, WhatsApp links, RFQs, and saved lists.
            </p>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => openAuthSheet({ mode: 'login' })}
                className="h-10 rounded-xl bg-[#2563EB] px-5 text-sm font-semibold text-white cursor-pointer"
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => openAuthSheet({ mode: 'register' })}
                className="h-10 rounded-xl border border-[#2563EB] px-5 text-sm font-semibold text-[#2563EB] dark:text-[#60A5FA] cursor-pointer"
              >
                Register Buyer (Free)
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Theme Switcher */}
      <section className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E] p-5 space-y-3">
        <div>
          <h2 className="font-display text-base font-semibold">Appearance</h2>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
            Arctic White &amp; Electric Blue theme switcher
          </p>
        </div>
        <div className="grid grid-cols-3 gap-2 rounded-xl bg-[#F1F5F9] dark:bg-[#1E293B] p-1">
          {themeOptions.map((opt) => {
            const Icon = opt.icon;
            const active = theme === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTheme(opt.id)}
                className={`flex h-10 items-center justify-center gap-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-[#0F172A] text-[#2563EB] dark:text-[#60A5FA] shadow-xs'
                    : 'text-[#64748B] dark:text-[#94A3B8]'
                }`}
              >
                <Icon className="h-4 w-4" />
                {opt.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Workspace Navigation */}
      <section className="overflow-hidden rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E] divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
        {menuItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => navigate({ view: item.view })}
              className="flex w-full items-center justify-between px-5 py-4 text-left hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]/60 transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-3 text-sm font-medium">
                <Icon className="h-4.5 w-4.5 text-[#2563EB] dark:text-[#60A5FA]" />
                {item.label}
              </span>
              <ChevronRight className="h-4 w-4 text-[#94A3B8]" />
            </button>
          );
        })}
      </section>
    </div>
  );
}

export function SavedItemsView() {
  const { user, favorites, toggleFavorite, navigate, openAuthSheet } = useApp();
  const [tab, setTab] = useState<'products' | 'industries'>('products');
  const [products, setProducts] = useState<Product[]>([]);
  const [industries, setIndustries] = useState<IndustryPublic[]>([]);

  useEffect(() => {
    Promise.all([api.products(), api.industries()])
      .then(([p, i]) => {
        setProducts(p);
        setIndustries(i);
      })
      .catch(() => undefined);
  }, []);

  if (!user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center space-y-4">
        <Bookmark className="mx-auto h-10 w-10 text-[#2563EB]" />
        <h1 className="font-display text-2xl font-bold">Saved Shortlist</h1>
        <p className="text-sm text-[#64748B]">Sign in to synchronize saved products and favorite manufacturers.</p>
        <button
          type="button"
          onClick={() => openAuthSheet({ mode: 'login' })}
          className="h-11 rounded-xl bg-[#2563EB] px-6 text-sm font-semibold text-white cursor-pointer"
        >
          Sign In
        </button>
      </div>
    );
  }

  const savedProds = products.filter((p) => favorites.products.includes(p.id));
  const savedInds = industries.filter((i) => favorites.industries.includes(i.id));

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 pt-5 space-y-5">
      <h1 className="font-display text-2xl font-bold">Saved Items</h1>
      <div className="grid w-full sm:w-72 grid-cols-2 gap-1 rounded-xl bg-[#F1F5F9] dark:bg-[#1E293B] p-1">
        <button
          type="button"
          onClick={() => setTab('products')}
          className={`h-9 rounded-lg text-xs font-semibold cursor-pointer ${
            tab === 'products' ? 'bg-white dark:bg-[#0F172A] text-[#2563EB] shadow-xs' : 'text-[#64748B]'
          }`}
        >
          Products ({savedProds.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('industries')}
          className={`h-9 rounded-lg text-xs font-semibold cursor-pointer ${
            tab === 'industries' ? 'bg-white dark:bg-[#0F172A] text-[#2563EB] shadow-xs' : 'text-[#64748B]'
          }`}
        >
          Companies ({savedInds.length})
        </button>
      </div>

      {tab === 'products' ? (
        savedProds.length === 0 ? (
          <p className="text-sm text-[#64748B]">No saved products yet.</p>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {savedProds.map((p) => (
              <div key={p.id} className="flex items-center gap-3 rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E] p-3">
                <MediaVisual imageKey={p.imageKey} alt={p.name} className="h-16 w-20 shrink-0 rounded-xl" />
                <div className="min-w-0 flex-1">
                  <button type="button" onClick={() => navigate({ view: 'product', entityId: p.id })} className="text-sm font-semibold truncate block hover:text-[#2563EB] cursor-pointer">
                    {p.name}
                  </button>
                  <p className="text-xs text-[#64748B] truncate">{p.industryName}</p>
                </div>
                <button type="button" onClick={() => void toggleFavorite('product', p.id)} className="text-xs text-[#DC2626] font-medium cursor-pointer px-2">
                  Remove
                </button>
              </div>
            ))}
          </div>
        )
      ) : savedInds.length === 0 ? (
        <p className="text-sm text-[#64748B]">No saved companies yet.</p>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {savedInds.map((i) => (
            <div key={i.id} className="flex items-center gap-3 rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E] p-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-white" style={{ backgroundColor: i.logoAccent }}>
                {i.logoInitials}
              </div>
              <div className="min-w-0 flex-1">
                <button type="button" onClick={() => navigate({ view: 'stall', entityId: i.id })} className="text-sm font-semibold truncate block hover:text-[#2563EB] cursor-pointer">
                  {i.companyName}
                </button>
                <p className="text-xs text-[#64748B] truncate">{i.industrialArea}</p>
              </div>
              <button type="button" onClick={() => void toggleFavorite('industry', i.id)} className="text-xs text-[#DC2626] font-medium cursor-pointer px-2">
                Remove
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function NotificationsView() {
  const { user, refreshBadges, navigate, toast } = useApp();
  const [items, setItems] = useState<AppNotification[]>([]);

  const reload = () => {
    if (!user) return;
    api.notifications().then(setItems).catch(() => undefined);
  };

  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const markAll = async () => {
    await api.markAllNotificationsRead();
    toast('All notifications marked as read.', 'success');
    reload();
    void refreshBadges();
  };

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 pt-5 space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold">Notifications</h1>
        {items.some((n) => !n.read) && (
          <button type="button" onClick={() => void markAll()} className="text-xs font-semibold text-[#2563EB] cursor-pointer">
            Mark all read
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E] p-10 text-center text-sm text-[#64748B]">
          No notifications yet.
        </div>
      ) : (
        <div className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B] rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E] overflow-hidden">
          {items.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => n.linkView && navigate({ view: n.linkView })}
              className={`w-full p-4 text-left hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]/60 cursor-pointer ${
                !n.read ? 'bg-[#EFF6FF]/60 dark:bg-[#13233D]/60' : ''
              }`}
            >
              <p className="text-xs font-medium text-[#2563EB] dark:text-[#60A5FA]">
                {n.category} · {new Date(n.createdAt).toLocaleDateString('en-IN')}
              </p>
              <p className="mt-1 text-sm font-semibold">{n.title}</p>
              <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">{n.body}</p>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function SubscriptionsView() {
  const { navigate, toast } = useApp();
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);

  useEffect(() => {
    api.plans().then(setPlans).catch(() => undefined);
  }, []);

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 pt-5 space-y-6">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA]">Configurable Membership Plans</p>
        <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight">
          Exhibition Stall Memberships
        </h1>
        <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">
          Pricing is fetched dynamically from the backend. Online payment checkout is intentionally deferred for Version 1.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {plans.map((plan) => (
          <article
            key={plan.id}
            className={`rounded-3xl border p-6 flex flex-col ${
              plan.highlighted
                ? 'border-[#2563EB] bg-gradient-to-b from-[#EFF6FF] to-white dark:from-[#13233D] dark:to-[#111C2E] shadow-md'
                : 'border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E]'
            }`}
          >
            <p className="text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA]">
              {plan.highlighted ? 'Recommended Tier' : plan.sponsoredLabel ?? 'Standard Tier'}
            </p>
            <h2 className="mt-1.5 font-display text-xl font-bold">{plan.name}</h2>
            <p className="mt-3 font-display text-3xl font-bold tabular-nums">
              {plan.monthlyPriceInr === 0 ? 'Free' : `${formatInr(plan.monthlyPriceInr)}`}
              {plan.monthlyPriceInr > 0 && (
                <span className="text-xs font-normal text-[#64748B] dark:text-[#94A3B8]"> / month</span>
              )}
            </p>
            <p className="mt-2 text-xs text-[#64748B] dark:text-[#94A3B8]">
              {plan.description} · Up to {plan.productLimit} products
            </p>
            <ul className="mt-5 space-y-2.5 flex-1">
              {plan.features.map((feat) => (
                <li key={feat} className="flex items-start gap-2 text-sm">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#16A34A]" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => {
                toast(`Selected ${plan.name} inquiry. Complete registration to request onboarding.`, 'info');
                navigate({ view: 'register_industry' });
              }}
              className={`mt-6 h-11 w-full rounded-xl text-sm font-semibold cursor-pointer ${
                plan.highlighted
                  ? 'bg-[#2563EB] text-white hover:bg-[#1D4ED8]'
                  : 'border border-[#E2E8F0] dark:border-[#334155] hover:border-[#2563EB]'
              }`}
            >
              Request {plan.name}
            </button>
          </article>
        ))}
      </div>
    </div>
  );
}
