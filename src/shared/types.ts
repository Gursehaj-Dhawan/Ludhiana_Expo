export type UserRole = 'buyer' | 'manufacturer' | 'admin';

export type ThemePreference = 'light' | 'dark' | 'system';

export type VerificationStatus =
  | 'draft'
  | 'pending_verification'
  | 'under_review'
  | 'approved'
  | 'rejected'
  | 'suspended';

export type EnquiryStatus = 'new' | 'in_progress' | 'responded' | 'closed';

export type RfqStatus =
  | 'open'
  | 'quotation_received'
  | 'under_negotiation'
  | 'accepted'
  | 'rejected'
  | 'closed'
  | 'expired';

export type SubscriptionTier = 'free' | 'professional' | 'enterprise';

export interface AuthUser {
  id: string;
  role: UserRole;
  fullName: string;
  email: string;
  phone: string;
  companyName?: string;
  businessType?: string;
  city?: string;
  state?: string;
  country?: string;
  industryId?: string;
  createdAt: string;
}

export interface Hall {
  id: string;
  code: string; // 'A' .. 'J'
  name: string;
  shortName: string;
  description: string;
  imageKey: string;
  manufacturerCount: number;
  productCount: number;
}

export interface ProtectedContact {
  phone: string;
  mobile: string;
  email: string;
  whatsapp: string;
  representative: string;
  website: string;
  detailedAddress: string;
}

export interface MaskedContactPreview {
  phone: string;
  email: string;
  whatsapp: string;
  representative: string;
  website: string;
  detailedAddress: string;
}

export interface IndustryPublic {
  id: string;
  hallId: string;
  hallCode: string;
  companyName: string;
  slug: string;
  logoInitials: string;
  logoAccent: string;
  tagline: string;
  description: string;
  categoryName: string;
  businessType: string;
  establishedYear: number;
  employeeRange: string;
  industrialArea: string;
  city: string;
  state: string;
  coordinates: { lat: number; lng: number };
  productionCapacity: string;
  exportMarkets: string[];
  capabilities: string[];
  certifications: string[];
  brochures: { title: string; sizeLabel: string; format: string }[];
  coverImageKey: string;
  galleryImageKeys: string[];
  verified: boolean;
  featured: boolean;
  verificationStatus: VerificationStatus;
  subscriptionTier: SubscriptionTier;
  gstinMasked?: string;
  udyamMasked?: string;
  productCount: number;
  profileViews: number;
  contactLocked: boolean;
  contactPreview: MaskedContactPreview;
  isDemoData: boolean;
  ownerUserId?: string;
  createdAt: string;
}

export interface IndustryAdminView extends IndustryPublic {
  gstin?: string;
  udyamNumber?: string;
  rejectionReason?: string;
  contact: ProtectedContact;
}

export interface ProductSpec {
  label: string;
  value: string;
}

export interface Product {
  id: string;
  industryId: string;
  industryName: string;
  industryVerified: boolean;
  hallId: string;
  categoryName: string;
  subcategory: string;
  name: string;
  description: string;
  imageKey: string;
  galleryImageKeys: string[];
  priceLabel: string; // e.g., "₹1,450 / unit" or "Request Price"
  unitPriceNumeric?: number;
  moq: number;
  unit: string;
  material: string;
  grade: string;
  dimensions: string;
  productionCapacity: string;
  customizationAvailable: boolean;
  availability: 'In Stock' | 'Made to Order' | 'Limited Run';
  specifications: ProductSpec[];
  published: boolean;
  views: number;
  featured: boolean;
  isDemoData: boolean;
  createdAt: string;
}

export interface ContactRevealEvent {
  id: string;
  buyerUserId: string;
  buyerName: string;
  industryId: string;
  industryName: string;
  channelClicked?: 'call' | 'email' | 'whatsapp' | 'reveal';
  createdAt: string;
}

export interface Enquiry {
  id: string;
  buyerUserId: string;
  buyerName: string;
  industryId: string;
  industryName: string;
  productId?: string;
  productName?: string;
  quantity: number;
  unit: string;
  deliveryLocation: string;
  specifications: string;
  message: string;
  reply?: string;
  status: EnquiryStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Quotation {
  id: string;
  rfqId: string;
  industryId: string;
  industryName: string;
  industryVerified: boolean;
  pricePerUnit: number;
  currency: 'INR';
  quantity: number;
  totalPrice: number;
  deliveryDays: number;
  commercialTerms: string;
  notes?: string;
  status: 'submitted' | 'accepted' | 'rejected';
  createdAt: string;
}

export interface Rfq {
  id: string;
  type: 'direct' | 'open';
  buyerUserId: string;
  buyerName: string;
  targetIndustryId?: string;
  targetIndustryName?: string;
  hallId: string;
  categoryName: string;
  productName: string;
  quantity: number;
  unit: string;
  specifications: string;
  expectedDeliveryDate: string;
  deliveryLocation: string;
  targetPrice?: number;
  additionalRequirements?: string;
  status: RfqStatus;
  quotations: Quotation[];
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderUserId: string;
  senderName: string;
  senderRole: UserRole;
  body: string;
  productRefId?: string;
  productRefName?: string;
  readBy: string[];
  createdAt: string;
}

export interface Conversation {
  id: string;
  buyerUserId: string;
  buyerName: string;
  industryId: string;
  industryName: string;
  industryInitials: string;
  industryAccent: string;
  manufacturerUserId: string;
  lastMessageText: string;
  lastMessageAt: string;
  unreadCount: number;
}

export interface IndustrialEvent {
  id: string;
  title: string;
  type: 'Exhibition' | 'Webinar' | 'Announcement';
  dateLabel: string;
  venue: string;
  description: string;
  hallCode?: string;
}

export interface AppNotification {
  id: string;
  userId: string;
  category: 'enquiry' | 'rfq' | 'message' | 'verification' | 'event' | 'system';
  title: string;
  body: string;
  read: boolean;
  linkView?: AppView;
  linkEntityId?: string;
  createdAt: string;
}

export interface SubscriptionPlan {
  id: SubscriptionTier;
  name: string;
  monthlyPriceInr: number;
  productLimit: number;
  description: string;
  features: string[];
  highlighted: boolean;
  sponsoredLabel?: string;
}

export interface AuditLog {
  id: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  target: string;
  createdAt: string;
}

export interface PlatformStats {
  registeredIndustries: number;
  verifiedManufacturers: number;
  listedProducts: number;
  exhibitionCategories: number;
  pendingVerifications: number;
  activeRfqs: number;
}

export interface ManufacturerAnalytics {
  totalProfileViews: number;
  uniqueVisitors: number;
  productViews: number;
  contactReveals: number;
  whatsappClicks: number;
  enquiriesReceived: number;
  rfqsReceived: number;
  quotationsSubmitted: number;
  quotationsAccepted: number;
  dailySeries: { day: string; views: number; reveals: number; enquiries: number }[];
  topProducts: { id: string; name: string; views: number }[];
}

export type AppView =
  | 'onboarding'
  | 'home'
  | 'explore'
  | 'hall'
  | 'stall'
  | 'products'
  | 'product'
  | 'messages'
  | 'enquiries'
  | 'profile'
  | 'buyer_dashboard'
  | 'manufacturer_dashboard'
  | 'admin'
  | 'register_industry'
  | 'saved'
  | 'notifications'
  | 'subscriptions'
  | 'blueprint';

export interface RouteState {
  view: AppView;
  entityId?: string;
  stallTab?: 'overview' | 'products' | 'gallery' | 'certifications' | 'contact';
  enquiriesTab?: 'enquiries' | 'rfqs';
  query?: string;
}

export interface ProductFilterOptions {
  search?: string;
  hallId?: string;
  verifiedOnly?: boolean;
  material?: string;
  grade?: string;
  maxMoq?: number;
  customizationOnly?: boolean;
  sortBy?: 'featured' | 'newest' | 'views' | 'moq_asc' | 'price_asc';
}
