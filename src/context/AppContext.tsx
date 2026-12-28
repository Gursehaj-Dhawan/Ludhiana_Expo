import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type {
  AppView,
  AuthUser,
  RouteState,
  ThemePreference,
} from '../shared/types';
import { api, clearProtectedClientData, getStoredToken, setStoredToken } from '../lib/api';

interface ToastMessage {
  id: string;
  text: string;
  tone: 'info' | 'success' | 'error';
}

interface AppContextValue {
  user: AuthUser | null;
  authLoading: boolean;
  isOffline: boolean;
  theme: ThemePreference;
  setTheme: (pref: ThemePreference) => void;
  route: RouteState;
  navigate: (next: RouteState) => void;
  goBack: () => void;
  favorites: { products: string[]; industries: string[] };
  toggleFavorite: (type: 'product' | 'industry', id: string) => Promise<void>;
  recentlyViewedProducts: string[];
  recordProductView: (id: string) => void;
  unreadMessages: number;
  unreadNotifications: number;
  refreshBadges: () => Promise<void>;
  authSheetOpen: boolean;
  authSheetMode: 'login' | 'register';
  authSheetReason: string | null;
  openAuthSheet: (opts?: {
    mode?: 'login' | 'register';
    reason?: string;
    onSuccess?: (user: AuthUser) => void;
  }) => void;
  closeAuthSheet: () => void;
  handleLogin: (email: string, password: string) => Promise<AuthUser>;
  handleRegisterBuyer: (payload: {
    fullName: string;
    email: string;
    phone: string;
    companyName?: string;
    businessType: string;
    city: string;
    state: string;
    country: string;
    password: string;
  }) => Promise<AuthUser>;
  completeManufacturerAuth: (token: string, user: AuthUser) => void;
  handleLogout: () => Promise<void>;
  selectedLocation: string;
  setSelectedLocation: (loc: string) => void;
  toast: (text: string, tone?: ToastMessage['tone']) => void;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  markOnboardingComplete: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const THEME_KEY = 'ludhianaexpo_theme';
const ONBOARDING_KEY = 'ludhianaexpo_onboarding_done';
const RECENT_KEY = 'ludhianaexpo_recent_products';

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const [selectedLocation, setSelectedLocation] = useState('Ludhiana, Punjab');

  const [theme, setThemeState] = useState<ThemePreference>(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'light' || saved === 'dark' || saved === 'system') return saved;
    } catch {
      // ignore
    }
    return 'light';
  });

  const [history, setHistory] = useState<RouteState[]>(() => {
    const params = new URLSearchParams(window.location.search);
    const autostart = params.get('autostart') === '1';
    const done = (() => {
      try {
        return localStorage.getItem(ONBOARDING_KEY) === '1';
      } catch {
        return false;
      }
    })();
    const viewParam = params.get('view') as AppView | null;
    if (viewParam) return [{ view: viewParam }];
    return [{ view: autostart || done ? 'home' : 'onboarding' }];
  });

  const [favorites, setFavorites] = useState<{ products: string[]; industries: string[] }>({
    products: [],
    industries: [],
  });

  const [recentlyViewedProducts, setRecentlyViewedProducts] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(RECENT_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [unreadMessages, setUnreadMessages] = useState(0);
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  const [authSheetOpen, setAuthSheetOpen] = useState(false);
  const [authSheetMode, setAuthSheetMode] = useState<'login' | 'register'>('login');
  const [authSheetReason, setAuthSheetReason] = useState<string | null>(null);
  const [pendingAuthCb, setPendingAuthCb] = useState<((u: AuthUser) => void) | null>(null);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const toast = useCallback((text: string, tone: ToastMessage['tone'] = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Theme application (syncs .dark class for Tailwind v4 @custom-variant dark)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const useDark = theme === 'dark' || (theme === 'system' && mq.matches);
      document.documentElement.classList.toggle('dark', useDark);
    };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [theme]);

  const setTheme = useCallback((pref: ThemePreference) => {
    setThemeState(pref);
    try {
      localStorage.setItem(THEME_KEY, pref);
    } catch {
      // ignore
    }
  }, []);

  // Online / Offline listeners
  useEffect(() => {
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const refreshBadges = useCallback(async () => {
    if (!getStoredToken()) {
      setUnreadMessages(0);
      setUnreadNotifications(0);
      setFavorites({ products: [], industries: [] });
      return;
    }
    try {
      const [convs, notifs, favs] = await Promise.all([
        api.conversations(),
        api.notifications(),
        api.favorites(),
      ]);
      setUnreadMessages(convs.reduce((sum, c) => sum + c.unreadCount, 0));
      setUnreadNotifications(notifs.filter((n) => !n.read).length);
      setFavorites({ products: favs.products, industries: favs.industries });
    } catch {
      // ignore transient errors
    }
  }, []);

  // Restore session on boot
  useEffect(() => {
    let active = true;
    const token = getStoredToken();
    if (!token) {
      setAuthLoading(false);
      return;
    }
    api
      .me()
      .then((res) => {
        if (!active) return;
        setUser(res.user);
        void refreshBadges();
      })
      .catch(() => {
        if (!active) return;
        clearProtectedClientData();
        setUser(null);
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });
    return () => {
      active = false;
    };
  }, [refreshBadges]);

  // Listen to SSE messages to keep unread count updated
  useEffect(() => {
    if (!user) return;
    const token = getStoredToken();
    if (!token) return;
    const es = new EventSource(`/api/messages/stream?token=${encodeURIComponent(token)}`);
    es.addEventListener('message', () => {
      void refreshBadges();
    });
    return () => es.close();
  }, [user, refreshBadges]);

  const navigate = useCallback((next: RouteState) => {
    setHistory((prev) => {
      const last = prev[prev.length - 1];
      if (
        last &&
        last.view === next.view &&
        last.entityId === next.entityId &&
        last.stallTab === next.stallTab
      ) {
        return prev;
      }
      return [...prev.slice(-15), next];
    });
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const goBack = useCallback(() => {
    setHistory((prev) => (prev.length > 1 ? prev.slice(0, -1) : [{ view: 'home' }]));
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const markOnboardingComplete = useCallback(() => {
    try {
      localStorage.setItem(ONBOARDING_KEY, '1');
    } catch {
      // ignore
    }
    navigate({ view: 'home' });
  }, [navigate]);

  const openAuthSheet = useCallback(
    (opts?: {
      mode?: 'login' | 'register';
      reason?: string;
      onSuccess?: (user: AuthUser) => void;
    }) => {
      setAuthSheetMode(opts?.mode ?? 'login');
      setAuthSheetReason(opts?.reason ?? null);
      setPendingAuthCb(() => opts?.onSuccess ?? null);
      setAuthSheetOpen(true);
    },
    []
  );

  const closeAuthSheet = useCallback(() => {
    setAuthSheetOpen(false);
    setAuthSheetReason(null);
    setPendingAuthCb(null);
  }, []);

  const finishAuth = useCallback(
    (token: string, nextUser: AuthUser) => {
      setStoredToken(token);
      setUser(nextUser);
      setAuthSheetOpen(false);
      void refreshBadges();
      const cb = pendingAuthCb;
      setPendingAuthCb(null);
      setAuthSheetReason(null);
      if (cb) cb(nextUser);
    },
    [pendingAuthCb, refreshBadges]
  );

  const handleLogin = useCallback(
    async (email: string, password: string) => {
      const res = await api.login(email, password);
      finishAuth(res.token, res.user);
      toast(`Welcome back, ${res.user.fullName}`, 'success');
      return res.user;
    },
    [finishAuth, toast]
  );

  const handleRegisterBuyer = useCallback(
    async (payload: {
      fullName: string;
      email: string;
      phone: string;
      companyName?: string;
      businessType: string;
      city: string;
      state: string;
      country: string;
      password: string;
    }) => {
      const res = await api.registerBuyer(payload);
      finishAuth(res.token, res.user);
      toast('Buyer account created. Protected contact access unlocked.', 'success');
      return res.user;
    },
    [finishAuth, toast]
  );

  const completeManufacturerAuth = useCallback(
    (token: string, nextUser: AuthUser) => {
      finishAuth(token, nextUser);
    },
    [finishAuth]
  );

  const handleLogout = useCallback(async () => {
    try {
      await api.logout();
    } catch {
      // ignore
    }
    clearProtectedClientData();
    setUser(null);
    setFavorites({ products: [], industries: [] });
    setUnreadMessages(0);
    setUnreadNotifications(0);
    toast('Signed out and cleared session.', 'info');
    navigate({ view: 'home' });
  }, [navigate, toast]);

  const toggleFavorite = useCallback(
    async (type: 'product' | 'industry', id: string) => {
      if (!user) {
        openAuthSheet({
          mode: 'login',
          reason: 'Sign in or register for free to save favorite products and industries.',
        });
        return;
      }
      try {
        const updated = await api.toggleFavorite(type, id);
        setFavorites({ products: updated.products, industries: updated.industries });
        toast(
          (type === 'product' ? updated.products : updated.industries).includes(id)
            ? 'Saved to your shortlist'
            : 'Removed from saved items',
          'success'
        );
      } catch (err) {
        toast(err instanceof Error ? err.message : 'Unable to update saved items.', 'error');
      }
    },
    [openAuthSheet, toast, user]
  );

  const recordProductView = useCallback((id: string) => {
    setRecentlyViewedProducts((prev) => {
      const next = [id, ...prev.filter((x) => x !== id)].slice(0, 6);
      try {
        localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const route = history[history.length - 1] ?? { view: 'home' };

  const value = useMemo<AppContextValue>(
    () => ({
      user,
      authLoading,
      isOffline,
      theme,
      setTheme,
      route,
      navigate,
      goBack,
      favorites,
      toggleFavorite,
      recentlyViewedProducts,
      recordProductView,
      unreadMessages,
      unreadNotifications,
      refreshBadges,
      authSheetOpen,
      authSheetMode,
      authSheetReason,
      openAuthSheet,
      closeAuthSheet,
      handleLogin,
      handleRegisterBuyer,
      completeManufacturerAuth,
      handleLogout,
      selectedLocation,
      setSelectedLocation,
      toast,
      toasts,
      dismissToast,
      markOnboardingComplete,
    }),
    [
      user,
      authLoading,
      isOffline,
      theme,
      setTheme,
      route,
      navigate,
      goBack,
      favorites,
      toggleFavorite,
      recentlyViewedProducts,
      recordProductView,
      unreadMessages,
      unreadNotifications,
      refreshBadges,
      authSheetOpen,
      authSheetMode,
      authSheetReason,
      openAuthSheet,
      closeAuthSheet,
      handleLogin,
      handleRegisterBuyer,
      completeManufacturerAuth,
      handleLogout,
      selectedLocation,
      toast,
      toasts,
      dismissToast,
      markOnboardingComplete,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
