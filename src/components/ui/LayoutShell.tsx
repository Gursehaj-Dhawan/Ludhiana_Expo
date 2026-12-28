import React from 'react';
import {
  Building2,
  Home,
  MessageSquare,
  Package,
  User,
  WifiOff,
  ArrowLeft,
  Bell,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useApp } from '../../context/AppContext';
import type { AppView } from '../../shared/types';
import { AppLogo } from './AppLogo';

const DESKTOP_LINKS: { view: AppView; label: string }[] = [
  { view: 'home', label: 'Home' },
  { view: 'explore', label: 'Explore' },
  { view: 'products', label: 'Products' },
  { view: 'messages', label: 'Messages' },
  { view: 'blueprint', label: 'Blueprint' },
];

const MOBILE_TABS: { view: AppView; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { view: 'home', label: 'Home', icon: Home },
  { view: 'explore', label: 'Explore', icon: Building2 },
  { view: 'products', label: 'Products', icon: Package },
  { view: 'messages', label: 'Messages', icon: MessageSquare },
  { view: 'profile', label: 'Profile', icon: User },
];

const SUB_PAGE_TITLES: Partial<Record<AppView, string>> = {
  hall: 'Exhibition Hall',
  stall: 'Company Stall',
  product: 'Product Details',
  enquiries: 'Enquiries & RFQs',
  buyer_dashboard: 'Buyer Dashboard',
  manufacturer_dashboard: 'Manufacturer Studio',
  admin: 'Admin Workspace',
  register_industry: 'Register Industry',
  saved: 'Saved Shortlist',
  notifications: 'Notifications',
  subscriptions: 'Membership Plans',
  blueprint: 'Architecture & Blueprint',
};

export function LayoutShell({ children }: { children: React.ReactNode }) {
  const {
    route,
    navigate,
    goBack,
    user,
    unreadMessages,
    unreadNotifications,
    isOffline,
    openAuthSheet,
  } = useApp();

  const isTopTab =
    route.view === 'home' ||
    route.view === 'explore' ||
    route.view === 'products' ||
    route.view === 'messages' ||
    route.view === 'profile';

  const activeMobileTab: AppView =
    route.view === 'hall' || route.view === 'stall'
      ? 'explore'
      : route.view === 'product'
        ? 'products'
        : isTopTab
          ? route.view
          : 'profile';

  const showBottomBar = route.view !== 'stall' && route.view !== 'product';

  return (
    <div className="min-h-dvh bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F8FAFC] flex flex-col">
      {/* Desktop 3-Zone Top Bar Contract (single row, whitespace-nowrap, no badge clutter) */}
      <header className="hidden md:block sticky top-0 z-40 border-b border-[#E2E8F0] dark:border-[#1E293B] bg-white/90 dark:bg-[#0B1120]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-6">
          <button
            type="button"
            onClick={() => navigate({ view: 'home' })}
            className="flex items-center gap-2.5 text-lg font-display font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <AppLogo size={30} />
            LudhianaExpo
          </button>

          <nav className="flex items-center gap-6" aria-label="Primary navigation">
            {DESKTOP_LINKS.map((link) => {
              const active =
                route.view === link.view ||
                (link.view === 'explore' && (route.view === 'hall' || route.view === 'stall')) ||
                (link.view === 'products' && route.view === 'product');
              return (
                <button
                  key={link.view}
                  type="button"
                  onClick={() => navigate({ view: link.view })}
                  className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'text-[#2563EB] dark:text-[#60A5FA]'
                      : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
                  }`}
                >
                  {link.label}
                  {link.view === 'messages' && unreadMessages > 0 && (
                    <span className="ml-1.5 inline-block text-xs font-semibold tabular-nums text-[#2563EB] dark:text-[#60A5FA]">
                      ({unreadMessages})
                    </span>
                  )}
                  {active && (
                    <motion.span
                      layoutId="desktop-nav-underline"
                      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                      className="absolute inset-x-0 -bottom-5 h-0.5 bg-[#2563EB] dark:bg-[#3B82F6]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            {user ? (
              <button
                type="button"
                onClick={() => navigate({ view: 'profile' })}
                className="flex h-10 items-center gap-2 rounded-xl bg-[#2563EB] px-4 text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {user.fullName.split(' ')[0]}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => openAuthSheet({ mode: 'login' })}
                className="h-10 rounded-xl bg-[#2563EB] px-5 text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Compact App Bar (<= 52px to respect 15% aggregate sticky budget) */}
      <header className="md:hidden sticky top-0 z-40 flex h-[52px] items-center justify-between gap-3 border-b border-[#E2E8F0] dark:border-[#1E293B] bg-white/95 dark:bg-[#0B1120]/95 backdrop-blur-md px-4">
        {isTopTab ? (
          <button
            type="button"
            onClick={() => navigate({ view: 'home' })}
            className="flex items-center gap-2 font-display text-base font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <AppLogo size={26} />
            LudhianaExpo
          </button>
        ) : (
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={goBack}
              aria-label="Go back"
              className="flex h-11 w-11 -ml-2 shrink-0 items-center justify-center rounded-xl text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] cursor-pointer"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <h1 className="font-display text-base font-semibold truncate">
              {SUB_PAGE_TITLES[route.view] ?? 'LudhianaExpo'}
            </h1>
          </div>
        )}

        <div className="flex items-center gap-1 shrink-0">
          {user && (
            <button
              type="button"
              onClick={() => navigate({ view: 'notifications' })}
              aria-label={`Notifications${unreadNotifications ? `, ${unreadNotifications} unread` : ''}`}
              className="relative flex h-11 w-11 items-center justify-center rounded-xl text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] cursor-pointer"
            >
              <Bell className="h-5 w-5" />
              {unreadNotifications > 0 && (
                <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-[#2563EB]" />
              )}
            </button>
          )}
          {!user && isTopTab && (
            <button
              type="button"
              onClick={() => openAuthSheet({ mode: 'login' })}
              className="h-9 rounded-xl bg-[#2563EB] px-3.5 text-xs font-semibold text-white hover:bg-[#1D4ED8] whitespace-nowrap cursor-pointer"
            >
              Sign In
            </button>
          )}
        </div>
      </header>

      {/* Offline Banner */}
      {isOffline && (
        <div
          role="status"
          className="flex items-center justify-center gap-2 bg-[#FEF3C7] dark:bg-[#451A03] px-4 py-2 text-xs font-medium text-[#92400E] dark:text-[#FDE68A]"
        >
          <WifiOff className="h-3.5 w-3.5 shrink-0" />
          <span>Offline browsing mode — showing cached public profiles. Protected contacts require internet.</span>
        </div>
      )}

      {/* Main Content */}
      <main
        className={`flex-1 w-full ${showBottomBar ? 'pb-24 md:pb-10' : 'pb-24 md:pb-10'}`}
      >
        {children}
      </main>

      {/* Desktop Footer */}
      <footer className="hidden md:block border-t border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0B1120] py-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-display text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
              LudhianaExpo — Industry Without Boundaries
            </p>
            <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
              24×7 MSME Digital Industrial Exhibition · Focal Point, Ludhiana, Punjab · Seeded demo directory clearly marked for preview.
            </p>
          </div>
          <div className="flex items-center gap-5 text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
            <button
              type="button"
              onClick={() => navigate({ view: 'register_industry' })}
              className="hover:text-[#2563EB] dark:hover:text-[#60A5FA] whitespace-nowrap cursor-pointer"
            >
              Register Industry
            </button>
            <button
              type="button"
              onClick={() => navigate({ view: 'subscriptions' })}
              className="hover:text-[#2563EB] dark:hover:text-[#60A5FA] whitespace-nowrap cursor-pointer"
            >
              Plans
            </button>
            <button
              type="button"
              onClick={() => navigate({ view: 'blueprint' })}
              className="hover:text-[#2563EB] dark:hover:text-[#60A5FA] whitespace-nowrap cursor-pointer"
            >
              Flutter &amp; Django Spec
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Floating Bottom Navigation Bar (compact 60px + safe area) */}
      {showBottomBar && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-[#E2E8F0] dark:border-[#1E293B] bg-white/95 dark:bg-[#111C2E]/95 backdrop-blur-md pb-safe"
        >
          <div className="grid h-[60px] grid-cols-5 items-center px-1">
            {MOBILE_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeMobileTab === tab.view;
              return (
                <button
                  key={tab.view}
                  type="button"
                  onClick={() => navigate({ view: tab.view })}
                  className={`relative flex h-full flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                    active
                      ? 'text-[#2563EB] dark:text-[#60A5FA]'
                      : 'text-[#64748B] dark:text-[#94A3B8]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="mobile-tab-indicator"
                      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                      className="absolute top-0 h-0.5 w-8 rounded-b-full bg-[#2563EB] dark:bg-[#3B82F6]"
                    />
                  )}
                  <span className="relative">
                    <Icon className="h-5 w-5" />
                    {tab.view === 'messages' && unreadMessages > 0 && (
                      <span className="absolute -right-2 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#2563EB] px-1 text-[10px] font-bold text-white tabular-nums">
                        {unreadMessages}
                      </span>
                    )}
                  </span>
                  <span className="text-[10px] font-medium whitespace-nowrap">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}
