export const ARCHITECTURE_LAYERS = [
  {
    layer: 'Client Layer (Mobile App)',
    target: 'Flutter 3.x · Dart · Material 3 · Riverpod · GoRouter · Dio',
    notes:
      'Feature-first Clean Architecture (Data / Domain / Presentation). Drift SQLite caches public profiles only; Flutter Secure Storage holds short-lived JWT access tokens and refresh tokens.',
  },
  {
    layer: 'Edge & Reverse Proxy',
    target: 'Nginx · TLS 1.3 (HTTPS) · Rate Limiting · Static Media CDN',
    notes:
      'Terminates HTTPS, enforces strict CORS/security headers, throttles auth & contact-reveal endpoints against bulk scraping, and forwards WebSocket upgrades to Daphne/ASGI.',
  },
  {
    layer: 'Application & Real-Time Tier',
    target: 'Python Django · DRF · Django Channels (ASGI) · Redis Channel Layer',
    notes:
      'Enforces RBAC and object-level permissions server-side. Dedicated authenticated ContactAccessView redacts phone/email/WhatsApp from all public serializers. Redis backs caching and WebSocket pub/sub.',
  },
  {
    layer: 'Data & Storage Tier',
    target: 'PostgreSQL 16 · S3-Compatible Object Storage · Firebase Cloud Messaging',
    notes:
      'Normalized relational schema with foreign keys, composite indexes, and audit logs. Private verification documents (GSTIN, Udyam) stored in non-public object buckets with signed short-lived URLs.',
  },
];

export const POSTGRES_SCHEMA_SQL = `-- Core normalized PostgreSQL schema for LudhianaExpo (Django migrations reference)
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role VARCHAR(20) NOT NULL CHECK (role IN ('buyer','manufacturer','admin')),
  full_name VARCHAR(150) NOT NULL,
  phone VARCHAR(30) NOT NULL,
  is_email_verified BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE exhibition_halls (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code CHAR(1) UNIQUE NOT NULL,
  name VARCHAR(120) NOT NULL,
  description TEXT NOT NULL,
  cover_image_url TEXT,
  sort_order SMALLINT NOT NULL DEFAULT 0
);

CREATE TABLE industry_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  hall_id UUID NOT NULL REFERENCES exhibition_halls(id),
  company_name VARCHAR(200) NOT NULL,
  slug VARCHAR(220) UNIQUE NOT NULL,
  business_type VARCHAR(100) NOT NULL,
  established_year SMALLINT,
  employee_range VARCHAR(40),
  industrial_area VARCHAR(140) NOT NULL,
  lat NUMERIC(9,6),
  lng NUMERIC(9,6),
  production_capacity VARCHAR(140),
  verification_status VARCHAR(30) NOT NULL DEFAULT 'draft',
  is_verified BOOLEAN DEFAULT FALSE,
  is_featured BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Protected contact fields live in a separate locked table (never joined in public queries)
CREATE TABLE industry_protected_contacts (
  industry_id UUID PRIMARY KEY REFERENCES industry_profiles(id) ON DELETE CASCADE,
  phone VARCHAR(40) NOT NULL,
  mobile VARCHAR(40) NOT NULL,
  business_email VARCHAR(255) NOT NULL,
  whatsapp_number VARCHAR(40) NOT NULL,
  representative_name VARCHAR(150) NOT NULL,
  website_url TEXT,
  detailed_address TEXT NOT NULL,
  gstin VARCHAR(20),
  udyam_number VARCHAR(30)
);

CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  industry_id UUID NOT NULL REFERENCES industry_profiles(id) ON DELETE CASCADE,
  hall_id UUID NOT NULL REFERENCES exhibition_halls(id),
  name VARCHAR(200) NOT NULL,
  subcategory VARCHAR(100),
  description TEXT NOT NULL,
  material VARCHAR(120),
  grade VARCHAR(120),
  moq INTEGER NOT NULL CHECK (moq > 0),
  unit VARCHAR(40) NOT NULL,
  unit_price NUMERIC(14,2),
  customization_available BOOLEAN DEFAULT TRUE,
  is_published BOOLEAN DEFAULT TRUE,
  views_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_products_hall_pub ON products (hall_id, is_published);

CREATE TABLE contact_reveal_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  buyer_user_id UUID NOT NULL REFERENCES users(id),
  industry_id UUID NOT NULL REFERENCES industry_profiles(id),
  channel VARCHAR(20) NOT NULL DEFAULT 'reveal',
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_reveals_pair_time ON contact_reveal_events (buyer_user_id, industry_id, created_at DESC);

CREATE TABLE rfqs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  buyer_user_id UUID NOT NULL REFERENCES users(id),
  hall_id UUID NOT NULL REFERENCES exhibition_halls(id),
  target_industry_id UUID REFERENCES industry_profiles(id),
  rfq_type VARCHAR(10) NOT NULL CHECK (rfq_type IN ('direct','open')),
  product_name VARCHAR(200) NOT NULL,
  quantity NUMERIC(12,2) NOT NULL,
  unit VARCHAR(40) NOT NULL,
  delivery_location VARCHAR(200) NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'open',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE quotations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rfq_id UUID NOT NULL REFERENCES rfqs(id) ON DELETE CASCADE,
  industry_id UUID NOT NULL REFERENCES industry_profiles(id),
  price_per_unit NUMERIC(14,2) NOT NULL,
  total_price NUMERIC(16,2) NOT NULL,
  delivery_days SMALLINT NOT NULL,
  commercial_terms TEXT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'submitted',
  UNIQUE (rfq_id, industry_id)
);`;

export const FOLDER_STRUCTURE = `ludhiana_expo/
├── mobile_app/
│   ├── lib/
│   │   ├── main.dart
│   │   ├── app/
│   │   │   ├── app.dart
│   │   │   ├── router.dart            # GoRouter role-aware guards
│   │   │   └── theme/                 # Arctic White & Electric Blue Material 3
│   │   ├── core/
│   │   │   ├── api/                   # Dio client, JWT interceptor, error mapper
│   │   │   ├── storage/               # FlutterSecureStorage + Drift public cache
│   │   │   ├── network/               # Connectivity banner & retry handler
│   │   │   └── widgets/               # Shimmer, bottom sheets, app logo
│   │   └── features/
│   │       ├── splash/ & onboarding/
│   │       ├── authentication/        # Login, Buyer Reg, 6-step Industry Wizard
│   │       ├── home/ & search/
│   │       ├── exhibition/            # Digital Halls A–J
│   │       ├── industries/            # Company Exhibition Stall (5 tabs)
│   │       ├── products/              # Marketplace, Filters, Details
│   │       ├── contact_access/        # Auth bottom sheet & reveal audit flow
│   │       ├── enquiries/ & rfq/      # Direct/Open RFQs + private quote comparison
│   │       ├── messaging/             # Django Channels WebSocket chat
│   │       ├── buyer_dashboard/
│   │       ├── industry_dashboard/    # FL Chart analytics & Product CRUD
│   │       ├── admin/                 # Verification queue & Audit logs
│   │       └── subscriptions/         # Free, Professional, Enterprise tiers
│   └── test/ & integration_test/
└── backend/
    ├── config/                        # settings, asgi.py, urls.py, celery.py
    ├── apps/
    │   ├── accounts/                  # JWT rotation, RBAC permissions
    │   ├── exhibitions/               # Halls A–J, featured curation
    │   ├── industries/                # Stalls, verification documents
    │   ├── contacts/                  # Isolated protected contact endpoints
    │   ├── products/                  # Catalogue, specs, media uploads
    │   ├── enquiries/ & rfqs/         # Quote privacy enforcement
    │   ├── messaging/                 # WebSocket consumers & persistence
    │   ├── analytics/                 # Deduplicated lead & view counters
    │   ├── notifications/             # FCM dispatch & user inbox
    │   ├── subscriptions/             # Configurable membership tiers
    │   └── administration/            # Approvals & immutable audit logs
    ├── docker-compose.yml             # Django, PostgreSQL, Redis, Nginx
    └── manage.py`;

export const DEVELOPMENT_ROADMAP = [
  { phase: 'Phase 1', title: 'Architecture & Scaffolding', status: 'Specified', detail: 'PostgreSQL schema, ER diagram, Flutter Clean Architecture, and Django project setup.' },
  { phase: 'Phase 2', title: 'Design System & Shell', status: 'Live in Preview', detail: 'Arctic White & Electric Blue dual theme, Sora + Plus Jakarta Sans typography, onboarding, and adaptive navigation.' },
  { phase: 'Phase 3', title: 'Home, Halls & Product Catalogue', status: 'Live in Preview', detail: 'Hero carousel, live search, Halls A–J, Company Stalls with 5 tabs, and filterable product marketplace.' },
  { phase: 'Phase 4', title: 'Auth, RBAC & Protected Contacts', status: 'Live in Preview', detail: 'Scrypt password hashing, session tokens, server-side contact redaction, and authenticated reveal workflow.' },
  { phase: 'Phase 5', title: 'Industry Wizard & Product CRUD', status: 'Live in Preview', detail: '6-step manufacturer registration wizard with GSTIN/Udyam validation and live catalogue publishing.' },
  { phase: 'Phase 6', title: 'Enquiries & RFQ Comparison', status: 'Live in Preview', detail: 'Direct/Open RFQs, manufacturer quotation submission, competing quote privacy, and buyer acceptance.' },
  { phase: 'Phase 7', title: 'Real-Time Messaging & Alerts', status: 'Live in Preview', detail: 'Live server-pushed messaging (SSE in preview; Django Channels WebSockets in production) and notification inbox.' },
  { phase: 'Phase 8', title: 'Dashboards & Admin Workspace', status: 'Live in Preview', detail: 'Recharts analytics for manufacturers, buyer activity hub, and admin manufacturer verification queue.' },
  { phase: 'Phase 9', title: 'Security & Performance Hardening', status: 'In Progress', detail: 'Rate limiting, unit tests, offline public cache, reduced motion compliance, and accessibility checks.' },
  { phase: 'Phase 10', title: 'Production Flutter & Docker Launch', status: 'Next Milestone', detail: 'Containerized Django/Postgres/Redis deployment, Nginx TLS, Android AAB & iOS App Store builds.' },
];

export const NAV_FLOW_NODES = [
  { group: 'Entry', screens: ['Splash Check', '3-Slide Onboarding', 'Guest Mode Entry'] },
  { group: 'Main Tabs', screens: ['Home', 'Explore Halls A–J', 'Products Marketplace', 'Messages', 'Profile'] },
  { group: 'Drill-Downs', screens: ['Hall Directory', 'Company Stall (5 tabs)', 'Product Details', 'Auth Bottom Sheet'] },
  { group: 'Workspaces', screens: ['Buyer Dashboard', 'Manufacturer Dashboard', '6-Step Industry Wizard', 'Admin Verification'] },
];
