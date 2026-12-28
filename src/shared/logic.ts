import type {
  IndustryPublic,
  MaskedContactPreview,
  Product,
  ProductFilterOptions,
  Quotation,
  Rfq,
} from './types';

export const MASKED_CONTACT_PREVIEW: MaskedContactPreview = {
  phone: '+91 XXXXX XXXXX',
  email: 'XXXXX@XXXXX.com',
  whatsapp: 'Locked',
  representative: 'Login required',
  website: 'Hidden until login',
  detailedAddress: 'Full plot address protected',
};

/**
 * Masks an Indian GSTIN or Udyam identifier for safe public display.
 */
export function maskIdentifier(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const trimmed = value.trim();
  if (trimmed.length <= 6) return 'XXXXXX';
  return `${trimmed.slice(0, 2)}${'X'.repeat(Math.max(4, trimmed.length - 5))}${trimmed.slice(-3)}`;
}

/**
 * Strips any protected contact fields from an industry record before sending to unauthenticated callers.
 */
export function sanitizeIndustryForPublic(
  record: IndustryPublic & { contact?: unknown; gstin?: string; udyamNumber?: string }
): IndustryPublic {
  const { contact: _ignoredContact, gstin: _g, udyamNumber: _u, ...rest } = record;
  return {
    ...rest,
    gstinMasked: maskIdentifier(_g ?? rest.gstinMasked),
    udyamMasked: maskIdentifier(_u ?? rest.udyamMasked),
    contactLocked: true,
    contactPreview: { ...MASKED_CONTACT_PREVIEW },
  };
}

/**
 * Pure filtering and sorting pipeline for public industrial products.
 */
export function filterAndSortProducts(
  products: Product[],
  options: ProductFilterOptions
): Product[] {
  const search = (options.search ?? '').trim().toLowerCase();
  const material = (options.material ?? '').trim().toLowerCase();
  const grade = (options.grade ?? '').trim().toLowerCase();

  const filtered = products.filter((p) => {
    if (!p.published) return false;
    if (options.hallId && options.hallId !== 'all' && p.hallId !== options.hallId) {
      return false;
    }
    if (options.verifiedOnly && !p.industryVerified) return false;
    if (options.customizationOnly && !p.customizationAvailable) return false;
    if (options.maxMoq !== undefined && options.maxMoq > 0 && p.moq > options.maxMoq) {
      return false;
    }
    if (material && material !== 'all' && !p.material.toLowerCase().includes(material)) {
      return false;
    }
    if (grade && grade !== 'all' && !p.grade.toLowerCase().includes(grade)) {
      return false;
    }
    if (search) {
      const haystack = [
        p.name,
        p.industryName,
        p.categoryName,
        p.subcategory,
        p.material,
        p.grade,
        p.description,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(search)) return false;
    }
    return true;
  });

  const sorted = [...filtered];
  switch (options.sortBy) {
    case 'views':
      sorted.sort((a, b) => b.views - a.views);
      break;
    case 'moq_asc':
      sorted.sort((a, b) => a.moq - b.moq);
      break;
    case 'price_asc':
      sorted.sort(
        (a, b) =>
          (a.unitPriceNumeric ?? Number.MAX_SAFE_INTEGER) -
          (b.unitPriceNumeric ?? Number.MAX_SAFE_INTEGER)
      );
      break;
    case 'newest':
      sorted.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      break;
    case 'featured':
    default:
      sorted.sort((a, b) => Number(b.featured) - Number(a.featured) || b.views - a.views);
      break;
  }
  return sorted;
}

/**
 * Ensures competing supplier quotations stay private:
 * - Buyers & Admins see all quotes on the RFQ.
 * - Manufacturers only see their own submitted quotation.
 */
export function filterRfqQuotationsForRole(
  rfq: Rfq,
  role: 'buyer' | 'manufacturer' | 'admin',
  viewerUserId: string,
  viewerIndustryId?: string
): Rfq {
  if (role === 'admin' || (role === 'buyer' && rfq.buyerUserId === viewerUserId)) {
    return rfq;
  }
  if (role === 'manufacturer' && viewerIndustryId) {
    return {
      ...rfq,
      quotations: rfq.quotations.filter((q) => q.industryId === viewerIndustryId),
    };
  }
  return { ...rfq, quotations: [] };
}

/**
 * Computes comparison summary across quotations for buyer decision support.
 */
export function summarizeQuotations(quotations: Quotation[]): {
  lowestTotal: number | null;
  fastestDays: number | null;
  count: number;
  bestPriceQuoteId: string | null;
  fastestQuoteId: string | null;
} {
  if (quotations.length === 0) {
    return {
      lowestTotal: null,
      fastestDays: null,
      count: 0,
      bestPriceQuoteId: null,
      fastestQuoteId: null,
    };
  }

  let bestPrice = quotations[0];
  let fastest = quotations[0];

  for (const q of quotations) {
    if (q.totalPrice < bestPrice.totalPrice) bestPrice = q;
    if (q.deliveryDays < fastest.deliveryDays) fastest = q;
  }

  return {
    lowestTotal: bestPrice.totalPrice,
    fastestDays: fastest.deliveryDays,
    count: quotations.length,
    bestPriceQuoteId: bestPrice.id,
    fastestQuoteId: fastest.id,
  };
}

/**
 * Formats an Indian Rupee amount with proper Lakh/Crore grouping.
 */
export function formatInr(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Validates basic GSTIN format (15 alphanumeric chars) when provided.
 */
export function isValidGstin(gstin: string): boolean {
  const cleaned = gstin.trim().toUpperCase();
  if (!cleaned) return true; // optional where not applicable
  return /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(cleaned);
}

/**
 * Validates basic Udyam registration format (UDYAM-XX-00-0000000) when provided.
 */
export function isValidUdyam(udyam: string): boolean {
  const cleaned = udyam.trim().toUpperCase();
  if (!cleaned) return true;
  return /^UDYAM-[A-Z]{2}-[0-9]{2}-[0-9]{7}$/.test(cleaned);
}

/**
 * Computes deduplicated contact reveal check within a 24-hour rolling window.
 */
export function isDuplicateReveal(
  existingTimestampsIso: string[],
  nowMs: number,
  windowMs = 24 * 60 * 60 * 1000
): boolean {
  return existingTimestampsIso.some((ts) => {
    const t = Date.parse(ts);
    return Number.isFinite(t) && nowMs - t >= 0 && nowMs - t < windowMs;
  });
}

/**
 * Evaluates password strength for registration validation.
 */
export function validatePasswordStrength(password: string): {
  valid: boolean;
  message: string;
} {
  if (password.length < 8) {
    return { valid: false, message: 'Password must be at least 8 characters.' };
  }
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    return { valid: false, message: 'Include both letters and numbers.' };
  }
  return { valid: true, message: '' };
}
