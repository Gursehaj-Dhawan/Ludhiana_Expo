import type {
  AppNotification,
  AuditLog,
  AuthUser,
  ChatMessage,
  ContactRevealEvent,
  Conversation,
  Enquiry,
  Hall,
  IndustrialEvent,
  IndustryAdminView,
  IndustryPublic,
  ManufacturerAnalytics,
  PlatformStats,
  Product,
  ProductFilterOptions,
  ProtectedContact,
  Quotation,
  Rfq,
  SubscriptionPlan,
  VerificationStatus,
} from '../shared/types';

const TOKEN_STORAGE_KEY = 'ludhianaexpo_session_token';
const PUBLIC_CACHE_PREFIX = 'ludhianaexpo_pub_cache_';

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(TOKEN_STORAGE_KEY, token);
    else localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // ignore storage quota errors
  }
}

export function clearProtectedClientData(): void {
  // Never store protected contact details in localStorage; clear session token only.
  setStoredToken(null);
}

interface FetchOptions extends RequestInit {
  cachePublicKey?: string;
}

async function apiRequest<T>(path: string, options: FetchOptions = {}): Promise<T> {
  const { cachePublicKey, ...fetchOpts } = options;
  const token = getStoredToken();
  const headers = new Headers(fetchOpts.headers);
  if (!headers.has('Content-Type') && fetchOpts.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  try {
    const res = await fetch(path, { ...fetchOpts, headers });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `Request failed (${res.status})`);
    }
    if (cachePublicKey) {
      try {
        localStorage.setItem(`${PUBLIC_CACHE_PREFIX}${cachePublicKey}`, JSON.stringify(data));
      } catch {
        // ignore cache error
      }
    }
    return data as T;
  } catch (err) {
    if (cachePublicKey && (err instanceof TypeError || !navigator.onLine)) {
      const cached = localStorage.getItem(`${PUBLIC_CACHE_PREFIX}${cachePublicKey}`);
      if (cached) return JSON.parse(cached) as T;
    }
    throw err;
  }
}

export const api = {
  // Auth
  login: (email: string, password: string) =>
    apiRequest<{ token: string; user: AuthUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  registerBuyer: (payload: {
    fullName: string;
    email: string;
    phone: string;
    companyName?: string;
    businessType: string;
    city: string;
    state: string;
    country: string;
    password: string;
  }) =>
    apiRequest<{ token: string; user: AuthUser }>('/api/auth/register/buyer', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  registerManufacturer: (payload: Record<string, unknown>) =>
    apiRequest<{ token: string; user: AuthUser; status: VerificationStatus }>(
      '/api/auth/register/manufacturer',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),
  me: () => apiRequest<{ user: AuthUser }>('/api/auth/me'),
  logout: () => apiRequest<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),

  // Public catalogue (offline-cached safely; NO protected contacts)
  stats: () => apiRequest<PlatformStats>('/api/stats', { cachePublicKey: 'stats' }),
  halls: () => apiRequest<Hall[]>('/api/halls', { cachePublicKey: 'halls' }),
  events: () => apiRequest<IndustrialEvent[]>('/api/events', { cachePublicKey: 'events' }),
  plans: () => apiRequest<SubscriptionPlan[]>('/api/subscriptions/plans', { cachePublicKey: 'plans' }),
  industries: (params?: { hallId?: string; featured?: boolean; search?: string }) => {
    const sp = new URLSearchParams();
    if (params?.hallId) sp.set('hallId', params.hallId);
    if (params?.featured) sp.set('featured', 'true');
    if (params?.search) sp.set('search', params.search);
    const qs = sp.toString();
    return apiRequest<IndustryPublic[]>(`/api/industries${qs ? `?${qs}` : ''}`, {
      cachePublicKey: qs ? undefined : 'industries_all',
    });
  },
  industryDetail: (id: string) =>
    apiRequest<{ industry: IndustryPublic; products: Product[] }>(`/api/industries/${id}`),
  products: (filters?: ProductFilterOptions) => {
    const sp = new URLSearchParams();
    if (filters?.search) sp.set('search', filters.search);
    if (filters?.hallId) sp.set('hallId', filters.hallId);
    if (filters?.verifiedOnly) sp.set('verifiedOnly', 'true');
    if (filters?.material) sp.set('material', filters.material);
    if (filters?.grade) sp.set('grade', filters.grade);
    if (filters?.maxMoq) sp.set('maxMoq', String(filters.maxMoq));
    if (filters?.customizationOnly) sp.set('customizationOnly', 'true');
    if (filters?.sortBy) sp.set('sortBy', filters.sortBy);
    const qs = sp.toString();
    return apiRequest<Product[]>(`/api/products${qs ? `?${qs}` : ''}`, {
      cachePublicKey: qs ? undefined : 'products_all',
    });
  },
  productDetail: (id: string) =>
    apiRequest<{ product: Product; industry: IndustryPublic | null; related: Product[] }>(
      `/api/products/${id}`
    ),
  suggestions: (q: string) =>
    apiRequest<{
      popular: string[];
      products: { id: string; name: string; categoryName: string }[];
      industries: { id: string; companyName: string; industrialArea: string }[];
    }>(`/api/search/suggestions?q=${encodeURIComponent(q)}`),

  // Protected Contact Access (auth required, never offline cached)
  revealContact: (industryId: string, channel?: 'call' | 'email' | 'whatsapp' | 'reveal') =>
    apiRequest<{
      industryId: string;
      companyName: string;
      contact: ProtectedContact;
      revealedAt: string;
    }>(`/api/industries/${industryId}/reveal-contact`, {
      method: 'POST',
      body: JSON.stringify({ channel: channel ?? 'reveal' }),
    }),
  contactHistory: () => apiRequest<ContactRevealEvent[]>('/api/contacts/history'),

  // Favorites
  favorites: () => apiRequest<{ userId: string; products: string[]; industries: string[] }>('/api/favorites'),
  toggleFavorite: (type: 'product' | 'industry', id: string) =>
    apiRequest<{ userId: string; products: string[]; industries: string[] }>('/api/favorites/toggle', {
      method: 'POST',
      body: JSON.stringify({ type, id }),
    }),

  // Enquiries & RFQs
  enquiries: () => apiRequest<Enquiry[]>('/api/enquiries'),
  createEnquiry: (payload: {
    industryId: string;
    productId?: string;
    quantity: number;
    unit: string;
    deliveryLocation: string;
    specifications: string;
    message: string;
  }) =>
    apiRequest<Enquiry>('/api/enquiries', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  replyEnquiry: (id: string, reply: string, status: Enquiry['status']) =>
    apiRequest<Enquiry>(`/api/enquiries/${id}/reply`, {
      method: 'PATCH',
      body: JSON.stringify({ reply, status }),
    }),
  rfqs: () => apiRequest<Rfq[]>('/api/rfqs'),
  createRfq: (payload: {
    type: 'direct' | 'open';
    targetIndustryId?: string;
    hallId: string;
    productName: string;
    quantity: number;
    unit: string;
    specifications: string;
    expectedDeliveryDate: string;
    deliveryLocation: string;
    targetPrice?: number;
    additionalRequirements?: string;
  }) =>
    apiRequest<Rfq>('/api/rfqs', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  submitQuotation: (
    rfqId: string,
    payload: { pricePerUnit: number; deliveryDays: number; commercialTerms: string; notes?: string }
  ) =>
    apiRequest<Quotation>(`/api/rfqs/${rfqId}/quotations`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  decideQuotation: (rfqId: string, quoteId: string, decision: 'accept' | 'reject') =>
    apiRequest<Rfq>(`/api/rfqs/${rfqId}/quotations/${quoteId}/decide`, {
      method: 'POST',
      body: JSON.stringify({ decision }),
    }),

  // Messaging
  conversations: () => apiRequest<Conversation[]>('/api/conversations'),
  ensureConversation: (industryId: string) =>
    apiRequest<Conversation>('/api/conversations/ensure', {
      method: 'POST',
      body: JSON.stringify({ industryId }),
    }),
  messages: (conversationId: string) =>
    apiRequest<ChatMessage[]>(`/api/conversations/${conversationId}/messages`),
  sendMessage: (
    conversationId: string,
    body: string,
    productRef?: { id: string; name: string }
  ) =>
    apiRequest<ChatMessage>(`/api/conversations/${conversationId}/messages`, {
      method: 'POST',
      body: JSON.stringify({
        body,
        productRefId: productRef?.id,
        productRefName: productRef?.name,
      }),
    }),

  // Manufacturer Dashboard
  mfgProducts: () => apiRequest<Product[]>('/api/manufacturer/products'),
  createMfgProduct: (payload: Record<string, unknown>) =>
    apiRequest<Product>('/api/manufacturer/products', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateMfgProduct: (id: string, payload: Record<string, unknown>) =>
    apiRequest<Product>(`/api/manufacturer/products/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteMfgProduct: (id: string) =>
    apiRequest<{ ok: boolean }>(`/api/manufacturer/products/${id}`, { method: 'DELETE' }),
  mfgAnalytics: (industryId?: string) =>
    apiRequest<ManufacturerAnalytics>(
      `/api/manufacturer/analytics${industryId ? `?industryId=${industryId}` : ''}`
    ),

  // Notifications
  notifications: () => apiRequest<AppNotification[]>('/api/notifications'),
  markAllNotificationsRead: () =>
    apiRequest<{ ok: boolean }>('/api/notifications/mark-all-read', { method: 'POST' }),

  // Admin
  adminOverview: () =>
    apiRequest<{
      industries: IndustryAdminView[];
      users: AuthUser[];
      auditLogs: AuditLog[];
      plans: SubscriptionPlan[];
      events: IndustrialEvent[];
    }>('/api/admin/overview'),
  adminReviewIndustry: (id: string, status: VerificationStatus, reason?: string) =>
    apiRequest<IndustryAdminView>(`/api/admin/industries/${id}/review`, {
      method: 'POST',
      body: JSON.stringify({ status, reason }),
    }),
  adminFeatureIndustry: (id: string, featured: boolean) =>
    apiRequest<IndustryAdminView>(`/api/admin/industries/${id}/feature`, {
      method: 'POST',
      body: JSON.stringify({ featured }),
    }),
};
