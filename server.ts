import crypto from 'node:crypto';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';
import {
  filterAndSortProducts,
  filterRfqQuotationsForRole,
  isDuplicateReveal,
  isValidGstin,
  isValidUdyam,
  sanitizeIndustryForPublic,
  validatePasswordStrength,
} from './src/shared/logic.ts';
import type {
  AuthUser,
  EnquiryStatus,
  ManufacturerAnalytics,
  PlatformStats,
  VerificationStatus,
} from './src/shared/types.ts';
import { hashPassword, store, verifyPassword, type StoredUser } from './server/store.ts';

const app = express();
const PORT = Number(process.env.PORT ?? 3000);

app.use(express.json({ limit: '2mb' }));

// Security headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Simple sliding-window rate limiter per IP + bucket
const rateBuckets = new Map<string, number[]>();
function rateLimit(bucket: string, maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const ip = req.ip ?? req.socket.remoteAddress ?? 'local';
    const key = `${bucket}:${ip}`;
    const now = Date.now();
    const list = (rateBuckets.get(key) ?? []).filter((t) => now - t < windowMs);
    if (list.length >= maxRequests) {
      res.status(429).json({ error: 'Too many requests. Please wait a moment and try again.' });
      return;
    }
    list.push(now);
    rateBuckets.set(key, list);
    next();
  };
}

// SSE subscribers for real-time messaging
const sseClients = new Map<string, Set<Response>>();
function emitUserEvent(userId: string, eventName: string, payload: unknown) {
  const clients = sseClients.get(userId);
  if (!clients) return;
  const serialized = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const res of clients) {
    try {
      res.write(serialized);
    } catch {
      clients.delete(res);
    }
  }
}

function toPublicUser(u: StoredUser): AuthUser {
  return {
    id: u.id,
    role: u.role,
    fullName: u.fullName,
    email: u.email,
    phone: u.phone,
    companyName: u.companyName,
    businessType: u.businessType,
    city: u.city,
    state: u.state,
    country: u.country,
    industryId: u.industryId,
    createdAt: u.createdAt,
  };
}

function getAuthenticatedUser(req: Request): StoredUser | null {
  const authHeader = req.headers.authorization;
  const queryToken = typeof req.query.token === 'string' ? req.query.token : undefined;
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : queryToken;
  if (!token) return null;

  const session = store.db.sessions.find((s) => s.token === token);
  if (!session) return null;
  if (Date.parse(session.expiresAt) < Date.now()) {
    store.db.sessions = store.db.sessions.filter((s) => s.token !== token);
    store.persist();
    return null;
  }
  return store.db.users.find((u) => u.id === session.userId) ?? null;
}

function requireAuth(req: Request, res: Response, next: NextFunction) {
  const user = getAuthenticatedUser(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required. Please log in to continue.' });
    return;
  }
  (req as Request & { user: StoredUser }).user = user;
  next();
}

function requireRole(roles: StoredUser['role'][]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const user = (req as Request & { user?: StoredUser }).user;
    if (!user || !roles.includes(user.role)) {
      res.status(403).json({ error: 'You do not have permission to perform this action.' });
      return;
    }
    next();
  };
}

function createSession(userId: string): string {
  const token = crypto.randomBytes(32).toString('hex');
  const now = new Date();
  const exp = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  store.db.sessions.push({
    token,
    userId,
    createdAt: now.toISOString(),
    expiresAt: exp.toISOString(),
  });
  store.persist();
  return token;
}

function getFavorites(userId: string) {
  let fav = store.db.favorites.find((f) => f.userId === userId);
  if (!fav) {
    fav = { userId, products: [], industries: [] };
    store.db.favorites.push(fav);
  }
  return fav;
}

function syncProductCounts() {
  for (const ind of store.db.industries) {
    ind.productCount = store.db.products.filter((p) => p.industryId === ind.id && p.published).length;
  }
}

// ---------- Health ----------
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'LudhianaExpo API', time: new Date().toISOString() });
});

// ---------- Auth ----------
const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

app.post('/api/auth/login', rateLimit('auth', 25, 60_000), (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please provide a valid email and password.' });
    return;
  }
  const email = parsed.data.email.trim().toLowerCase();
  const user = store.db.users.find((u) => u.email.toLowerCase() === email);
  if (!user || !verifyPassword(parsed.data.password, user.passwordSalt, user.passwordHash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }
  const token = createSession(user.id);
  res.json({ token, user: toPublicUser(user) });
});

const buyerRegSchema = z.object({
  fullName: z.string().min(2),
  email: z.string().email(),
  phone: z.string().min(7),
  companyName: z.string().optional(),
  businessType: z.string().min(2),
  city: z.string().min(2),
  state: z.string().min(2),
  country: z.string().min(2).default('India'),
  password: z.string().min(8),
});

app.post('/api/auth/register/buyer', rateLimit('auth', 15, 60_000), (req, res) => {
  const parsed = buyerRegSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please complete all required buyer fields.' });
    return;
  }
  const pwCheck = validatePasswordStrength(parsed.data.password);
  if (!pwCheck.valid) {
    res.status(400).json({ error: pwCheck.message });
    return;
  }
  const email = parsed.data.email.trim().toLowerCase();
  if (store.db.users.some((u) => u.email.toLowerCase() === email)) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }
  const { salt, hash } = hashPassword(parsed.data.password);
  const user: StoredUser = {
    id: store.newId('usr'),
    role: 'buyer',
    fullName: parsed.data.fullName.trim(),
    email,
    phone: parsed.data.phone.trim(),
    companyName: parsed.data.companyName?.trim(),
    businessType: parsed.data.businessType.trim(),
    city: parsed.data.city.trim(),
    state: parsed.data.state.trim(),
    country: parsed.data.country.trim(),
    passwordSalt: salt,
    passwordHash: hash,
    createdAt: new Date().toISOString(),
  };
  store.db.users.push(user);
  store.persist();
  const token = createSession(user.id);
  res.status(201).json({ token, user: toPublicUser(user) });
});

const industryRegSchema = z.object({
  repName: z.string().min(2),
  repEmail: z.string().email(),
  repPhone: z.string().min(7),
  password: z.string().min(8),
  companyName: z.string().min(2),
  hallId: z.string().min(1),
  businessType: z.string().min(2),
  establishedYear: z.number().int().min(1900).max(2027),
  employeeRange: z.string().min(1),
  description: z.string().min(10),
  gstin: z.string().optional(),
  udyamNumber: z.string().optional(),
  businessPhone: z.string().min(7),
  businessEmail: z.string().email(),
  whatsapp: z.string().min(7),
  website: z.string().optional(),
  industrialArea: z.string().min(2),
  detailedAddress: z.string().min(5),
  productionCapacity: z.string().optional(),
  exportMarkets: z.array(z.string()).optional(),
});

app.post('/api/auth/register/manufacturer', rateLimit('auth', 10, 60_000), (req, res) => {
  const parsed = industryRegSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please complete all required company registration fields.' });
    return;
  }
  const d = parsed.data;
  const pwCheck = validatePasswordStrength(d.password);
  if (!pwCheck.valid) {
    res.status(400).json({ error: pwCheck.message });
    return;
  }
  if (d.gstin && !isValidGstin(d.gstin)) {
    res.status(400).json({ error: 'Invalid GSTIN format (expected 15 alphanumeric characters).' });
    return;
  }
  if (d.udyamNumber && !isValidUdyam(d.udyamNumber)) {
    res.status(400).json({ error: 'Invalid Udyam format (expected UDYAM-XX-00-0000000).' });
    return;
  }
  const email = d.repEmail.trim().toLowerCase();
  if (store.db.users.some((u) => u.email.toLowerCase() === email)) {
    res.status(409).json({ error: 'An account with this representative email already exists.' });
    return;
  }
  const hall = store.db.halls.find((h) => h.id === d.hallId);
  if (!hall) {
    res.status(400).json({ error: 'Selected exhibition hall was not found.' });
    return;
  }

  const industryId = store.newId('ind');
  const userId = store.newId('usr');
  const initials = d.companyName
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('') || 'LX';

  const { salt, hash } = hashPassword(d.password);
  const newUser: StoredUser = {
    id: userId,
    role: 'manufacturer',
    fullName: d.repName.trim(),
    email,
    phone: d.repPhone.trim(),
    companyName: d.companyName.trim(),
    businessType: d.businessType.trim(),
    city: 'Ludhiana',
    state: 'Punjab',
    country: 'India',
    industryId,
    passwordSalt: salt,
    passwordHash: hash,
    createdAt: new Date().toISOString(),
  };

  store.db.users.push(newUser);
  store.db.industries.push({
    id: industryId,
    hallId: hall.id,
    hallCode: hall.code,
    companyName: d.companyName.trim(),
    slug: d.companyName.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    logoInitials: initials,
    logoAccent: '#2563EB',
    tagline: d.description.trim().slice(0, 100),
    description: d.description.trim(),
    categoryName: hall.shortName,
    businessType: d.businessType.trim(),
    establishedYear: d.establishedYear,
    employeeRange: d.employeeRange,
    industrialArea: d.industrialArea.trim(),
    city: 'Ludhiana',
    state: 'Punjab',
    coordinates: { lat: 30.886, lng: 75.905 },
    productionCapacity: d.productionCapacity?.trim() || 'On Request',
    exportMarkets: d.exportMarkets?.length ? d.exportMarkets : ['Domestic'],
    capabilities: ['Custom Manufacturing'],
    certifications: ['Verification Pending'],
    brochures: [],
    coverImageKey: hall.imageKey,
    galleryImageKeys: [hall.imageKey],
    verified: false,
    featured: false,
    verificationStatus: 'pending_verification',
    subscriptionTier: 'free',
    gstin: d.gstin?.trim().toUpperCase(),
    udyamNumber: d.udyamNumber?.trim().toUpperCase(),
    productCount: 0,
    profileViews: 0,
    contactLocked: true,
    contactPreview: {
      phone: '+91 XXXXX XXXXX',
      email: 'XXXXX@XXXXX.com',
      whatsapp: 'Locked',
      representative: 'Login required',
      website: 'Hidden until login',
      detailedAddress: 'Full plot address protected',
    },
    isDemoData: false,
    ownerUserId: userId,
    createdAt: new Date().toISOString(),
    contact: {
      phone: d.businessPhone.trim(),
      mobile: d.repPhone.trim(),
      email: d.businessEmail.trim(),
      whatsapp: d.whatsapp.trim(),
      representative: d.repName.trim(),
      website: d.website?.trim() || '',
      detailedAddress: d.detailedAddress.trim(),
    },
  });

  store.db.notifications.push({
    id: store.newId('not'),
    userId: 'usr-admin-1',
    category: 'verification',
    title: 'New manufacturer registration',
    body: `${d.companyName.trim()} submitted verification for ${hall.shortName}.`,
    read: false,
    linkView: 'admin',
    createdAt: new Date().toISOString(),
  });
  store.db.auditLogs.unshift({
    id: store.newId('aud'),
    actorName: d.repName.trim(),
    actorRole: 'manufacturer',
    action: 'Submitted registration request',
    target: d.companyName.trim(),
    createdAt: new Date().toISOString(),
  });

  const token = createSession(userId);
  res.status(201).json({
    token,
    user: toPublicUser(newUser),
    status: 'pending_verification',
  });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  const user = (req as Request & { user: StoredUser }).user;
  res.json({ user: toPublicUser(user) });
});

app.post('/api/auth/logout', (req, res) => {
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    store.db.sessions = store.db.sessions.filter((s) => s.token !== token);
    store.persist();
  }
  res.json({ ok: true });
});

// ---------- Public Stats, Halls, Events, Plans ----------
app.get('/api/stats', (_req, res) => {
  const approved = store.db.industries.filter((i) => i.verificationStatus === 'approved');
  const stats: PlatformStats = {
    registeredIndustries: approved.length,
    verifiedManufacturers: approved.filter((i) => i.verified).length,
    listedProducts: store.db.products.filter((p) => p.published).length,
    exhibitionCategories: store.db.halls.length,
    pendingVerifications: store.db.industries.filter(
      (i) => i.verificationStatus === 'pending_verification' || i.verificationStatus === 'under_review'
    ).length,
    activeRfqs: store.db.rfqs.filter((r) => r.status !== 'closed' && r.status !== 'expired').length,
  };
  res.json(stats);
});

app.get('/api/halls', (_req, res) => {
  const approved = store.db.industries.filter((i) => i.verificationStatus === 'approved');
  const halls = store.db.halls.map((h) => ({
    ...h,
    manufacturerCount: approved.filter((i) => i.hallId === h.id).length,
    productCount: store.db.products.filter((p) => p.hallId === h.id && p.published).length,
  }));
  res.json(halls);
});

app.get('/api/events', (_req, res) => {
  res.json(store.db.events);
});

app.get('/api/subscriptions/plans', (_req, res) => {
  res.json(store.db.subscriptionPlans);
});

// ---------- Public Industries (Contact ALWAYS redacted here!) ----------
app.get('/api/industries', (req, res) => {
  const hallId = typeof req.query.hallId === 'string' ? req.query.hallId : undefined;
  const featured = req.query.featured === 'true';
  const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';

  syncProductCounts();
  let list = store.db.industries.filter((i) => i.verificationStatus === 'approved');
  if (hallId && hallId !== 'all') list = list.filter((i) => i.hallId === hallId);
  if (featured) list = list.filter((i) => i.featured);
  if (search) {
    list = list.filter((i) =>
      [i.companyName, i.categoryName, i.industrialArea, i.tagline, i.capabilities.join(' ')]
        .join(' ')
        .toLowerCase()
        .includes(search)
    );
  }
  res.json(list.map(sanitizeIndustryForPublic));
});

app.get('/api/industries/:id', (req, res) => {
  const industry = store.db.industries.find((i) => i.id === req.params.id);
  const viewer = getAuthenticatedUser(req);
  if (
    !industry ||
    (industry.verificationStatus !== 'approved' &&
      viewer?.role !== 'admin' &&
      viewer?.industryId !== industry.id)
  ) {
    res.status(404).json({ error: 'Manufacturer stall not found.' });
    return;
  }

  // Increment real profile views
  industry.profileViews += 1;
  store.persist();

  const products = store.db.products.filter((p) => p.industryId === industry.id && p.published);
  res.json({
    industry: sanitizeIndustryForPublic(industry),
    products,
  });
});

// ---------- Mandatory Authenticated Protected Contact Endpoint ----------
app.post(
  '/api/industries/:id/reveal-contact',
  rateLimit('contact_reveal', 30, 60_000),
  requireAuth,
  (req, res) => {
    const user = (req as Request & { user: StoredUser }).user;
    const industry = store.db.industries.find((i) => i.id === req.params.id);
    if (!industry) {
      res.status(404).json({ error: 'Manufacturer not found.' });
      return;
    }
    const channelClicked =
      req.body?.channel === 'call' ||
      req.body?.channel === 'email' ||
      req.body?.channel === 'whatsapp'
        ? (req.body.channel as 'call' | 'email' | 'whatsapp')
        : 'reveal';

    const existingForPair = store.db.contactReveals
      .filter((e) => e.buyerUserId === user.id && e.industryId === industry.id)
      .map((e) => e.createdAt);

    if (channelClicked !== 'reveal' || !isDuplicateReveal(existingForPair, Date.now())) {
      store.db.contactReveals.unshift({
        id: store.newId('cr'),
        buyerUserId: user.id,
        buyerName: user.fullName,
        industryId: industry.id,
        industryName: industry.companyName,
        channelClicked,
        createdAt: new Date().toISOString(),
      });
      store.persist();
    }

    res.json({
      industryId: industry.id,
      companyName: industry.companyName,
      contact: industry.contact,
      revealedAt: new Date().toISOString(),
    });
  }
);

app.get('/api/contacts/history', requireAuth, (req, res) => {
  const user = (req as Request & { user: StoredUser }).user;
  const rows = store.db.contactReveals.filter((c) => c.buyerUserId === user.id);
  res.json(rows);
});

// ---------- Products ----------
app.get('/api/products', (req, res) => {
  const filtered = filterAndSortProducts(store.db.products, {
    search: typeof req.query.search === 'string' ? req.query.search : undefined,
    hallId: typeof req.query.hallId === 'string' ? req.query.hallId : undefined,
    verifiedOnly: req.query.verifiedOnly === 'true',
    material: typeof req.query.material === 'string' ? req.query.material : undefined,
    grade: typeof req.query.grade === 'string' ? req.query.grade : undefined,
    maxMoq: req.query.maxMoq ? Number(req.query.maxMoq) : undefined,
    customizationOnly: req.query.customizationOnly === 'true',
    sortBy: typeof req.query.sortBy === 'string'
      ? (req.query.sortBy as 'featured' | 'newest' | 'views' | 'moq_asc' | 'price_asc')
      : undefined,
  });
  res.json(filtered);
});

app.get('/api/products/:id', (req, res) => {
  const product = store.db.products.find((p) => p.id === req.params.id);
  if (!product) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  product.views += 1;
  store.persist();
  const industry = store.db.industries.find((i) => i.id === product.industryId);
  const related = store.db.products
    .filter((p) => p.id !== product.id && p.hallId === product.hallId && p.published)
    .slice(0, 4);
  res.json({
    product,
    industry: industry ? sanitizeIndustryForPublic(industry) : null,
    related,
  });
});

// Search suggestions across halls, industries, products
app.get('/api/search/suggestions', (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
  if (!q) {
    res.json({
      popular: ['CRCA Steel Coil', 'E-MTB Frame', 'Helical Gear', 'VMC Machining', 'Interlock Fabric'],
      products: [],
      industries: [],
    });
    return;
  }
  const products = store.db.products
    .filter((p) => p.published && (p.name.toLowerCase().includes(q) || p.categoryName.toLowerCase().includes(q)))
    .slice(0, 5)
    .map((p) => ({ id: p.id, name: p.name, categoryName: p.categoryName }));
  const industries = store.db.industries
    .filter(
      (i) =>
        i.verificationStatus === 'approved' &&
        (i.companyName.toLowerCase().includes(q) || i.categoryName.toLowerCase().includes(q))
    )
    .slice(0, 4)
    .map((i) => ({ id: i.id, companyName: i.companyName, industrialArea: i.industrialArea }));
  res.json({ popular: [], products, industries });
});

// ---------- Favorites ----------
app.get('/api/favorites', requireAuth, (req, res) => {
  const user = (req as Request & { user: StoredUser }).user;
  res.json(getFavorites(user.id));
});

app.post('/api/favorites/toggle', requireAuth, (req, res) => {
  const user = (req as Request & { user: StoredUser }).user;
  const type = req.body?.type;
  const id = req.body?.id;
  if ((type !== 'product' && type !== 'industry') || typeof id !== 'string') {
    res.status(400).json({ error: 'Invalid favorite request.' });
    return;
  }
  const fav = getFavorites(user.id);
  const target = type === 'product' ? fav.products : fav.industries;
  const idx = target.indexOf(id);
  if (idx >= 0) target.splice(idx, 1);
  else target.push(id);
  store.persist();
  res.json(fav);
});

// ---------- Manufacturer Product CRUD ----------
const productSchema = z.object({
  name: z.string().min(2),
  subcategory: z.string().min(2),
  description: z.string().min(8),
  priceLabel: z.string().min(1),
  unitPriceNumeric: z.number().nonnegative().optional(),
  moq: z.number().int().positive(),
  unit: z.string().min(1),
  material: z.string().min(1),
  grade: z.string().min(1),
  dimensions: z.string().min(1),
  productionCapacity: z.string().min(1),
  customizationAvailable: z.boolean().default(true),
  availability: z.enum(['In Stock', 'Made to Order', 'Limited Run']).default('In Stock'),
  published: z.boolean().default(true),
});

app.get('/api/manufacturer/products', requireAuth, requireRole(['manufacturer', 'admin']), (req, res) => {
  const user = (req as Request & { user: StoredUser }).user;
  const indId = user.industryId;
  const list =
    user.role === 'admin'
      ? store.db.products
      : store.db.products.filter((p) => p.industryId === indId);
  res.json(list);
});

app.post('/api/manufacturer/products', requireAuth, requireRole(['manufacturer', 'admin']), (req, res) => {
  const user = (req as Request & { user: StoredUser }).user;
  const parsed = productSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please complete all required product fields.' });
    return;
  }
  const industry = store.db.industries.find((i) => i.id === (req.body.industryId ?? user.industryId));
  if (!industry) {
    res.status(404).json({ error: 'Company stall not found for this account.' });
    return;
  }
  if (user.role !== 'admin' && industry.id !== user.industryId) {
    res.status(403).json({ error: 'Cannot modify another company’s catalogue.' });
    return;
  }
  const d = parsed.data;
  const product = {
    id: store.newId('prod'),
    industryId: industry.id,
    industryName: industry.companyName,
    industryVerified: industry.verified,
    hallId: industry.hallId,
    categoryName: industry.categoryName,
    subcategory: d.subcategory,
    name: d.name,
    description: d.description,
    imageKey: industry.coverImageKey,
    galleryImageKeys: [industry.coverImageKey],
    priceLabel: d.priceLabel,
    unitPriceNumeric: d.unitPriceNumeric,
    moq: d.moq,
    unit: d.unit,
    material: d.material,
    grade: d.grade,
    dimensions: d.dimensions,
    productionCapacity: d.productionCapacity,
    customizationAvailable: d.customizationAvailable,
    availability: d.availability,
    specifications: [
      { label: 'Material', value: d.material },
      { label: 'Grade', value: d.grade },
      { label: 'Dimensions', value: d.dimensions },
    ],
    published: d.published,
    views: 0,
    featured: false,
    isDemoData: false,
    createdAt: new Date().toISOString(),
  };
  store.db.products.unshift(product);
  syncProductCounts();
  store.persist();
  res.status(201).json(product);
});

app.patch('/api/manufacturer/products/:id', requireAuth, requireRole(['manufacturer', 'admin']), (req, res) => {
  const user = (req as Request & { user: StoredUser }).user;
  const product = store.db.products.find((p) => p.id === req.params.id);
  if (!product) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  if (user.role !== 'admin' && product.industryId !== user.industryId) {
    res.status(403).json({ error: 'Not allowed to update this product.' });
    return;
  }
  if (typeof req.body.published === 'boolean') product.published = req.body.published;
  if (typeof req.body.name === 'string' && req.body.name.trim()) product.name = req.body.name.trim();
  if (typeof req.body.priceLabel === 'string' && req.body.priceLabel.trim()) {
    product.priceLabel = req.body.priceLabel.trim();
  }
  if (typeof req.body.moq === 'number' && req.body.moq > 0) product.moq = req.body.moq;
  syncProductCounts();
  store.persist();
  res.json(product);
});

app.delete('/api/manufacturer/products/:id', requireAuth, requireRole(['manufacturer', 'admin']), (req, res) => {
  const user = (req as Request & { user: StoredUser }).user;
  const idx = store.db.products.findIndex((p) => p.id === req.params.id);
  if (idx < 0) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  if (user.role !== 'admin' && store.db.products[idx].industryId !== user.industryId) {
    res.status(403).json({ error: 'Not allowed to delete this product.' });
    return;
  }
  store.db.products.splice(idx, 1);
  syncProductCounts();
  store.persist();
  res.json({ ok: true });
});

app.get('/api/manufacturer/analytics', requireAuth, requireRole(['manufacturer', 'admin']), (req, res) => {
  const user = (req as Request & { user: StoredUser }).user;
  const indId = typeof req.query.industryId === 'string' ? req.query.industryId : user.industryId;
  const ind = store.db.industries.find((i) => i.id === indId) ?? store.db.industries[0];
  const myProducts = store.db.products.filter((p) => p.industryId === ind.id);
  const reveals = store.db.contactReveals.filter((c) => c.industryId === ind.id);
  const enqs = store.db.enquiries.filter((e) => e.industryId === ind.id);
  const rfqs = store.db.rfqs.filter((r) => r.targetIndustryId === ind.id || r.hallId === ind.hallId);
  const quotes = store.db.rfqs.flatMap((r) => r.quotations.filter((q) => q.industryId === ind.id));

  const analytics: ManufacturerAnalytics = {
    totalProfileViews: ind.profileViews,
    uniqueVisitors: Math.round(ind.profileViews * 0.72),
    productViews: myProducts.reduce((sum, p) => sum + p.views, 0),
    contactReveals: reveals.length,
    whatsappClicks: reveals.filter((r) => r.channelClicked === 'whatsapp').length,
    enquiriesReceived: enqs.length,
    rfqsReceived: rfqs.length,
    quotationsSubmitted: quotes.length,
    quotationsAccepted: quotes.filter((q) => q.status === 'accepted').length,
    dailySeries: store.db.analyticsDaily[ind.id] ?? [
      { day: 'Mon', views: 24, reveals: 2, enquiries: 1 },
      { day: 'Tue', views: 31, reveals: 3, enquiries: 1 },
      { day: 'Wed', views: 19, reveals: 1, enquiries: 0 },
      { day: 'Thu', views: 42, reveals: 4, enquiries: 2 },
      { day: 'Fri', views: 38, reveals: 3, enquiries: 1 },
      { day: 'Sat', views: 18, reveals: 1, enquiries: 0 },
      { day: 'Sun', views: 26, reveals: 2, enquiries: 1 },
    ],
    topProducts: [...myProducts]
      .sort((a, b) => b.views - a.views)
      .slice(0, 5)
      .map((p) => ({ id: p.id, name: p.name, views: p.views })),
  };
  res.json(analytics);
});

// ---------- Enquiries ----------
app.get('/api/enquiries', requireAuth, (req, res) => {
  const user = (req as Request & { user: StoredUser }).user;
  const list =
    user.role === 'admin'
      ? store.db.enquiries
      : user.role === 'manufacturer'
        ? store.db.enquiries.filter((e) => e.industryId === user.industryId)
        : store.db.enquiries.filter((e) => e.buyerUserId === user.id);
  res.json(list);
});

app.post('/api/enquiries', requireAuth, (req, res) => {
  const user = (req as Request & { user: StoredUser }).user;
  const schema = z.object({
    industryId: z.string().min(1),
    productId: z.string().optional(),
    quantity: z.number().positive(),
    unit: z.string().min(1),
    deliveryLocation: z.string().min(2),
    specifications: z.string().min(3),
    message: z.string().min(3),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please complete all enquiry fields.' });
    return;
  }
  const ind = store.db.industries.find((i) => i.id === parsed.data.industryId);
  if (!ind) {
    res.status(404).json({ error: 'Manufacturer not found.' });
    return;
  }
  const prod = parsed.data.productId
    ? store.db.products.find((p) => p.id === parsed.data.productId)
    : undefined;
  const now = new Date().toISOString();
  const enq = {
    id: store.newId('enq'),
    buyerUserId: user.id,
    buyerName: user.fullName,
    industryId: ind.id,
    industryName: ind.companyName,
    productId: prod?.id,
    productName: prod?.name,
    quantity: parsed.data.quantity,
    unit: parsed.data.unit,
    deliveryLocation: parsed.data.deliveryLocation,
    specifications: parsed.data.specifications,
    message: parsed.data.message,
    status: 'new' as EnquiryStatus,
    createdAt: now,
    updatedAt: now,
  };
  store.db.enquiries.unshift(enq);
  if (ind.ownerUserId) {
    store.db.notifications.unshift({
      id: store.newId('not'),
      userId: ind.ownerUserId,
      category: 'enquiry',
      title: 'New business enquiry received',
      body: `${user.fullName} enquired about ${prod?.name ?? ind.companyName}.`,
      read: false,
      linkView: 'manufacturer_dashboard',
      createdAt: now,
    });
  }
  store.persist();
  res.status(201).json(enq);
});

app.patch('/api/enquiries/:id/reply', requireAuth, requireRole(['manufacturer', 'admin']), (req, res) => {
  const user = (req as Request & { user: StoredUser }).user;
  const enq = store.db.enquiries.find((e) => e.id === req.params.id);
  if (!enq) {
    res.status(404).json({ error: 'Enquiry not found.' });
    return;
  }
  if (user.role !== 'admin' && enq.industryId !== user.industryId) {
    res.status(403).json({ error: 'Not allowed to reply to this enquiry.' });
    return;
  }
  enq.reply = String(req.body.reply ?? '').trim();
  enq.status = (req.body.status as EnquiryStatus) ?? 'responded';
  enq.updatedAt = new Date().toISOString();
  store.db.notifications.unshift({
    id: store.newId('not'),
    userId: enq.buyerUserId,
    category: 'enquiry',
    title: 'Manufacturer responded',
    body: `${enq.industryName} updated your enquiry status.`,
    read: false,
    linkView: 'enquiries',
    createdAt: enq.updatedAt,
  });
  store.persist();
  res.json(enq);
});

// ---------- RFQs & Quotations (Competing quotes kept private!) ----------
app.get('/api/rfqs', requireAuth, (req, res) => {
  const user = (req as Request & { user: StoredUser }).user;
  let visible = store.db.rfqs;
  if (user.role === 'buyer') {
    visible = visible.filter((r) => r.buyerUserId === user.id);
  } else if (user.role === 'manufacturer') {
    const myInd = store.db.industries.find((i) => i.id === user.industryId);
    visible = visible.filter(
      (r) => r.targetIndustryId === user.industryId || (r.type === 'open' && myInd && r.hallId === myInd.hallId)
    );
  }
  const scoped = visible.map((r) => filterRfqQuotationsForRole(r, user.role, user.id, user.industryId));
  res.json(scoped);
});

app.post('/api/rfqs', requireAuth, (req, res) => {
  const user = (req as Request & { user: StoredUser }).user;
  const schema = z.object({
    type: z.enum(['direct', 'open']).default('direct'),
    targetIndustryId: z.string().optional(),
    hallId: z.string().min(1),
    productName: z.string().min(2),
    quantity: z.number().positive(),
    unit: z.string().min(1),
    specifications: z.string().min(3),
    expectedDeliveryDate: z.string().min(4),
    deliveryLocation: z.string().min(2),
    targetPrice: z.number().positive().optional(),
    additionalRequirements: z.string().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please complete all required RFQ fields.' });
    return;
  }
  const hall = store.db.halls.find((h) => h.id === parsed.data.hallId) ?? store.db.halls[0];
  const targetInd = parsed.data.targetIndustryId
    ? store.db.industries.find((i) => i.id === parsed.data.targetIndustryId)
    : undefined;
  const now = new Date().toISOString();
  const rfq = {
    id: store.newId('rfq'),
    type: parsed.data.type,
    buyerUserId: user.id,
    buyerName: user.fullName,
    targetIndustryId: targetInd?.id,
    targetIndustryName: targetInd?.companyName,
    hallId: hall.id,
    categoryName: hall.shortName,
    productName: parsed.data.productName,
    quantity: parsed.data.quantity,
    unit: parsed.data.unit,
    specifications: parsed.data.specifications,
    expectedDeliveryDate: parsed.data.expectedDeliveryDate,
    deliveryLocation: parsed.data.deliveryLocation,
    targetPrice: parsed.data.targetPrice,
    additionalRequirements: parsed.data.additionalRequirements,
    status: 'open' as const,
    quotations: [],
    createdAt: now,
    updatedAt: now,
  };
  store.db.rfqs.unshift(rfq);
  if (targetInd?.ownerUserId) {
    store.db.notifications.unshift({
      id: store.newId('not'),
      userId: targetInd.ownerUserId,
      category: 'rfq',
      title: 'New RFQ received',
      body: `${user.fullName} requested a quote for ${rfq.productName}.`,
      read: false,
      linkView: 'manufacturer_dashboard',
      createdAt: now,
    });
  }
  store.persist();
  res.status(201).json(rfq);
});

app.post('/api/rfqs/:id/quotations', requireAuth, requireRole(['manufacturer', 'admin']), (req, res) => {
  const user = (req as Request & { user: StoredUser }).user;
  const rfq = store.db.rfqs.find((r) => r.id === req.params.id);
  if (!rfq) {
    res.status(404).json({ error: 'RFQ not found.' });
    return;
  }
  const ind = store.db.industries.find((i) => i.id === user.industryId);
  if (!ind) {
    res.status(400).json({ error: 'Manufacturer stall required to submit quotation.' });
    return;
  }
  const schema = z.object({
    pricePerUnit: z.number().positive(),
    deliveryDays: z.number().int().positive(),
    commercialTerms: z.string().min(3),
    notes: z.string().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter valid price, delivery days, and commercial terms.' });
    return;
  }
  const quote = {
    id: store.newId('qt'),
    rfqId: rfq.id,
    industryId: ind.id,
    industryName: ind.companyName,
    industryVerified: ind.verified,
    pricePerUnit: parsed.data.pricePerUnit,
    currency: 'INR' as const,
    quantity: rfq.quantity,
    totalPrice: parsed.data.pricePerUnit * rfq.quantity,
    deliveryDays: parsed.data.deliveryDays,
    commercialTerms: parsed.data.commercialTerms,
    notes: parsed.data.notes,
    status: 'submitted' as const,
    createdAt: new Date().toISOString(),
  };
  rfq.quotations = rfq.quotations.filter((q) => q.industryId !== ind.id);
  rfq.quotations.push(quote);
  rfq.status = 'quotation_received';
  rfq.updatedAt = new Date().toISOString();
  store.db.notifications.unshift({
    id: store.newId('not'),
    userId: rfq.buyerUserId,
    category: 'rfq',
    title: 'Quotation received',
    body: `${ind.companyName} quoted on ${rfq.productName}.`,
    read: false,
    linkView: 'enquiries',
    createdAt: rfq.updatedAt,
  });
  store.persist();
  res.status(201).json(quote);
});

app.post('/api/rfqs/:id/quotations/:quoteId/decide', requireAuth, (req, res) => {
  const user = (req as Request & { user: StoredUser }).user;
  const rfq = store.db.rfqs.find((r) => r.id === req.params.id);
  if (!rfq) {
    res.status(404).json({ error: 'RFQ not found.' });
    return;
  }
  if (user.role !== 'admin' && rfq.buyerUserId !== user.id) {
    res.status(403).json({ error: 'Only the RFQ buyer can accept or reject quotations.' });
    return;
  }
  const decision = req.body.decision;
  if (decision !== 'accept' && decision !== 'reject') {
    res.status(400).json({ error: 'Decision must be accept or reject.' });
    return;
  }
  const quote = rfq.quotations.find((q) => q.id === req.params.quoteId);
  if (!quote) {
    res.status(404).json({ error: 'Quotation not found.' });
    return;
  }
  if (decision === 'accept') {
    for (const q of rfq.quotations) {
      q.status = q.id === quote.id ? 'accepted' : 'rejected';
    }
    rfq.status = 'accepted';
  } else {
    quote.status = 'rejected';
    if (rfq.quotations.every((q) => q.status === 'rejected')) {
      rfq.status = 'rejected';
    }
  }
  rfq.updatedAt = new Date().toISOString();
  store.persist();
  res.json(rfq);
});

// ---------- Real-Time Messaging (SSE + Persistent Store) ----------
app.get('/api/messages/stream', requireAuth, (req, res) => {
  const user = (req as Request & { user: StoredUser }).user;
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();
  res.write(`event: connected\ndata: ${JSON.stringify({ ok: true })}\n\n`);

  let set = sseClients.get(user.id);
  if (!set) {
    set = new Set();
    sseClients.set(user.id, set);
  }
  set.add(res);
  const keepAlive = setInterval(() => {
    try {
      res.write(': ping\n\n');
    } catch {
      clearInterval(keepAlive);
    }
  }, 20_000);

  req.on('close', () => {
    clearInterval(keepAlive);
    set?.delete(res);
  });
});

app.get('/api/conversations', requireAuth, (req, res) => {
  const user = (req as Request & { user: StoredUser }).user;
  const list = store.db.conversations
    .filter((c) => c.buyerUserId === user.id || c.manufacturerUserId === user.id || user.role === 'admin')
    .map((c) => ({
      ...c,
      unreadCount: store.db.messages.filter(
        (m) => m.conversationId === c.id && m.senderUserId !== user.id && !m.readBy.includes(user.id)
      ).length,
    }));
  res.json(list);
});

app.post('/api/conversations/ensure', requireAuth, (req, res) => {
  const user = (req as Request & { user: StoredUser }).user;
  const ind = store.db.industries.find((i) => i.id === req.body.industryId);
  if (!ind) {
    res.status(404).json({ error: 'Manufacturer not found.' });
    return;
  }
  let conv = store.db.conversations.find((c) => c.buyerUserId === user.id && c.industryId === ind.id);
  if (!conv) {
    conv = {
      id: store.newId('conv'),
      buyerUserId: user.id,
      buyerName: user.fullName,
      industryId: ind.id,
      industryName: ind.companyName,
      industryInitials: ind.logoInitials,
      industryAccent: ind.logoAccent,
      manufacturerUserId: ind.ownerUserId ?? 'usr-mfg-1',
      lastMessageText: 'Conversation started',
      lastMessageAt: new Date().toISOString(),
      unreadCount: 0,
    };
    store.db.conversations.unshift(conv);
    store.persist();
  }
  res.json(conv);
});

app.get('/api/conversations/:id/messages', requireAuth, (req, res) => {
  const user = (req as Request & { user: StoredUser }).user;
  const conv = store.db.conversations.find((c) => c.id === req.params.id);
  if (!conv) {
    res.status(404).json({ error: 'Conversation not found.' });
    return;
  }
  if (
    user.role !== 'admin' &&
    conv.buyerUserId !== user.id &&
    conv.manufacturerUserId !== user.id
  ) {
    res.status(403).json({ error: 'Access denied.' });
    return;
  }
  const msgs = store.db.messages.filter((m) => m.conversationId === conv.id);
  let dirty = false;
  for (const m of msgs) {
    if (!m.readBy.includes(user.id)) {
      m.readBy.push(user.id);
      dirty = true;
    }
  }
  if (dirty) store.persist();
  res.json(msgs);
});

app.post('/api/conversations/:id/messages', requireAuth, (req, res) => {
  const user = (req as Request & { user: StoredUser }).user;
  const conv = store.db.conversations.find((c) => c.id === req.params.id);
  if (!conv) {
    res.status(404).json({ error: 'Conversation not found.' });
    return;
  }
  const body = String(req.body.body ?? '').trim();
  if (!body) {
    res.status(400).json({ error: 'Message cannot be empty.' });
    return;
  }
  const msg = {
    id: store.newId('msg'),
    conversationId: conv.id,
    senderUserId: user.id,
    senderName: user.fullName,
    senderRole: user.role,
    body,
    productRefId: typeof req.body.productRefId === 'string' ? req.body.productRefId : undefined,
    productRefName: typeof req.body.productRefName === 'string' ? req.body.productRefName : undefined,
    readBy: [user.id],
    createdAt: new Date().toISOString(),
  };
  store.db.messages.push(msg);
  conv.lastMessageText = body;
  conv.lastMessageAt = msg.createdAt;
  store.persist();

  const recipientId = user.id === conv.buyerUserId ? conv.manufacturerUserId : conv.buyerUserId;
  emitUserEvent(recipientId, 'message', msg);
  emitUserEvent(user.id, 'message', msg);

  res.status(201).json(msg);
});

// ---------- Notifications ----------
app.get('/api/notifications', requireAuth, (req, res) => {
  const user = (req as Request & { user: StoredUser }).user;
  res.json(store.db.notifications.filter((n) => n.userId === user.id));
});

app.post('/api/notifications/mark-all-read', requireAuth, (req, res) => {
  const user = (req as Request & { user: StoredUser }).user;
  for (const n of store.db.notifications) {
    if (n.userId === user.id) n.read = true;
  }
  store.persist();
  res.json({ ok: true });
});

// ---------- Admin Endpoints ----------
app.get('/api/admin/overview', requireAuth, requireRole(['admin']), (_req, res) => {
  res.json({
    industries: store.db.industries,
    users: store.db.users.map(toPublicUser),
    auditLogs: store.db.auditLogs.slice(0, 30),
    plans: store.db.subscriptionPlans,
    events: store.db.events,
  });
});

app.post('/api/admin/industries/:id/review', requireAuth, requireRole(['admin']), (req, res) => {
  const user = (req as Request & { user: StoredUser }).user;
  const ind = store.db.industries.find((i) => i.id === req.params.id);
  if (!ind) {
    res.status(404).json({ error: 'Industry record not found.' });
    return;
  }
  const status = req.body.status as VerificationStatus;
  if (!['approved', 'rejected', 'under_review', 'suspended'].includes(status)) {
    res.status(400).json({ error: 'Invalid verification status.' });
    return;
  }
  ind.verificationStatus = status;
  if (status === 'approved') {
    ind.verified = true;
    ind.rejectionReason = undefined;
  } else if (status === 'rejected') {
    ind.verified = false;
    ind.rejectionReason = String(req.body.reason ?? 'Document review incomplete.');
  }
  store.db.auditLogs.unshift({
    id: store.newId('aud'),
    actorName: user.fullName,
    actorRole: 'admin',
    action: `Updated status to ${status}`,
    target: ind.companyName,
    createdAt: new Date().toISOString(),
  });
  if (ind.ownerUserId) {
    store.db.notifications.unshift({
      id: store.newId('not'),
      userId: ind.ownerUserId,
      category: 'verification',
      title: `Verification ${status}`,
      body:
        status === 'approved'
          ? `${ind.companyName} is now live inside the public exhibition.`
          : `Status updated for ${ind.companyName}: ${status}.`,
      read: false,
      linkView: 'manufacturer_dashboard',
      createdAt: new Date().toISOString(),
    });
  }
  store.persist();
  res.json(ind);
});

app.post('/api/admin/industries/:id/feature', requireAuth, requireRole(['admin']), (req, res) => {
  const ind = store.db.industries.find((i) => i.id === req.params.id);
  if (!ind) {
    res.status(404).json({ error: 'Industry not found.' });
    return;
  }
  ind.featured = Boolean(req.body.featured);
  store.persist();
  res.json(ind);
});

// Mount Vite in dev or serve static dist in production
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LudhianaExpo server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start LudhianaExpo server:', err);
  process.exit(1);
});
