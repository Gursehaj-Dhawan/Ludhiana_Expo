import test from 'node:test';
import assert from 'node:assert/strict';
import {
  filterAndSortProducts,
  filterRfqQuotationsForRole,
  isDuplicateReveal,
  isValidGstin,
  isValidUdyam,
  maskIdentifier,
  sanitizeIndustryForPublic,
  summarizeQuotations,
  validatePasswordStrength,
} from './logic';
import type { IndustryPublic, Product, Rfq } from './types';

test('sanitizeIndustryForPublic strips raw contact info and private IDs', () => {
  const record = {
    id: 'ind-1',
    hallId: 'hall-a',
    hallCode: 'A',
    companyName: 'Test Steels',
    slug: 'test-steels',
    logoInitials: 'TS',
    logoAccent: '#2563EB',
    tagline: 'Precision coils',
    description: 'Steel supplier',
    categoryName: 'Steel and Metal',
    businessType: 'Manufacturer',
    establishedYear: 1999,
    employeeRange: '50-100',
    industrialArea: 'Focal Point',
    city: 'Ludhiana',
    state: 'Punjab',
    coordinates: { lat: 30.89, lng: 75.91 },
    productionCapacity: '1000 MT/mo',
    exportMarkets: ['UAE'],
    capabilities: ['Rolling'],
    certifications: ['ISO 9001'],
    brochures: [],
    coverImageKey: 'steel',
    galleryImageKeys: ['steel'],
    verified: true,
    featured: true,
    verificationStatus: 'approved' as const,
    subscriptionTier: 'professional' as const,
    productCount: 4,
    profileViews: 120,
    contactLocked: false,
    contactPreview: {
      phone: '+91 98765 43210',
      email: 'sales@test.in',
      whatsapp: '+91 98765 43210',
      representative: 'Aman',
      website: 'https://test.in',
      detailedAddress: 'Plot 12',
    },
    isDemoData: true,
    createdAt: '2026-01-01T00:00:00.000Z',
    gstin: '03AABCT1234F1Z5',
    udyamNumber: 'UDYAM-PB-12-0045678',
    contact: {
      phone: '+91 98765 43210',
      email: 'sales@test.in',
      whatsapp: '+91 98765 43210',
    },
  } satisfies IndustryPublic & { contact: unknown; gstin: string; udyamNumber: string };

  const sanitized = sanitizeIndustryForPublic(record);
  assert.equal(sanitized.contactLocked, true);
  assert.equal(sanitized.contactPreview.phone, '+91 XXXXX XXXXX');
  assert.equal(sanitized.contactPreview.email, 'XXXXX@XXXXX.com');
  assert.equal(sanitized.contactPreview.whatsapp, 'Locked');
  assert.equal('contact' in sanitized, false);
  assert.equal('gstin' in sanitized, false);
  assert.equal(sanitized.gstinMasked, maskIdentifier('03AABCT1234F1Z5'));
});

test('filterAndSortProducts respects published, verified, MOQ, search, and sort', () => {
  const products: Product[] = [
    {
      id: 'p1',
      industryId: 'i1',
      industryName: 'Satluj Steel',
      industryVerified: true,
      hallId: 'hall-a',
      categoryName: 'Steel and Metal',
      subcategory: 'Coils',
      name: 'Cold Rolled Steel Coil',
      description: 'Precision sheet',
      imageKey: 'steel',
      galleryImageKeys: ['steel'],
      priceLabel: '₹62 / kg',
      unitPriceNumeric: 62,
      moq: 500,
      unit: 'kg',
      material: 'Carbon Steel',
      grade: 'IS 513',
      dimensions: '1.2mm',
      productionCapacity: '2000 MT/mo',
      customizationAvailable: true,
      availability: 'In Stock',
      specifications: [],
      published: true,
      views: 100,
      featured: true,
      isDemoData: true,
      createdAt: '2026-02-01T00:00:00.000Z',
    },
    {
      id: 'p2',
      industryId: 'i2',
      industryName: 'Draft Works',
      industryVerified: false,
      hallId: 'hall-a',
      categoryName: 'Steel and Metal',
      subcategory: 'Rods',
      name: 'Draft Alloy Rod',
      description: 'Hidden unpublished item',
      imageKey: 'steel',
      galleryImageKeys: ['steel'],
      priceLabel: 'Request Price',
      moq: 100,
      unit: 'kg',
      material: 'Alloy Steel',
      grade: 'EN8',
      dimensions: '25mm',
      productionCapacity: '100 MT/mo',
      customizationAvailable: false,
      availability: 'Made to Order',
      specifications: [],
      published: false,
      views: 999,
      featured: true,
      isDemoData: true,
      createdAt: '2026-03-01T00:00:00.000Z',
    },
    {
      id: 'p3',
      industryId: 'i3',
      industryName: 'Kalsi Cycle Parts',
      industryVerified: true,
      hallId: 'hall-b',
      categoryName: 'Bicycle and Bicycle Parts',
      subcategory: 'Sprockets',
      name: 'CNC Chainring 44T',
      description: 'Anodized aluminum',
      imageKey: 'bicycle',
      galleryImageKeys: ['bicycle'],
      priceLabel: '₹420 / unit',
      unitPriceNumeric: 420,
      moq: 50,
      unit: 'pcs',
      material: 'Aluminum 6061',
      grade: 'T6',
      dimensions: '185mm',
      productionCapacity: '15000 pcs/mo',
      customizationAvailable: true,
      availability: 'In Stock',
      specifications: [],
      published: true,
      views: 300,
      featured: false,
      isDemoData: true,
      createdAt: '2026-04-01T00:00:00.000Z',
    },
  ];

  const allPublished = filterAndSortProducts(products, {});
  assert.equal(allPublished.length, 2);
  assert.equal(allPublished[0].id, 'p1'); // featured first

  const byViews = filterAndSortProducts(products, { sortBy: 'views' });
  assert.equal(byViews[0].id, 'p3');

  const lowMoq = filterAndSortProducts(products, { maxMoq: 100 });
  assert.equal(lowMoq.length, 1);
  assert.equal(lowMoq[0].id, 'p3');

  const searchRes = filterAndSortProducts(products, { search: 'chainring' });
  assert.equal(searchRes.length, 1);
  assert.equal(searchRes[0].id, 'p3');
});

test('filterRfqQuotationsForRole hides competing supplier quotes from other manufacturers', () => {
  const rfq: Rfq = {
    id: 'rfq-1',
    type: 'open',
    buyerUserId: 'buyer-1',
    buyerName: 'Buyer One',
    hallId: 'hall-a',
    categoryName: 'Steel and Metal',
    productName: 'CR Coils',
    quantity: 10,
    unit: 'MT',
    specifications: '1.2mm',
    expectedDeliveryDate: '2027-01-15',
    deliveryLocation: 'Pune',
    status: 'quotation_received',
    createdAt: '2026-12-20T00:00:00.000Z',
    updatedAt: '2026-12-20T00:00:00.000Z',
    quotations: [
      {
        id: 'q1',
        rfqId: 'rfq-1',
        industryId: 'ind-1',
        industryName: 'Firm A',
        industryVerified: true,
        pricePerUnit: 60000,
        currency: 'INR',
        quantity: 10,
        totalPrice: 600000,
        deliveryDays: 12,
        commercialTerms: 'Ex-Works Ludhiana',
        status: 'submitted',
        createdAt: '2026-12-21T00:00:00.000Z',
      },
      {
        id: 'q2',
        rfqId: 'rfq-1',
        industryId: 'ind-2',
        industryName: 'Firm B',
        industryVerified: true,
        pricePerUnit: 58000,
        currency: 'INR',
        quantity: 10,
        totalPrice: 580000,
        deliveryDays: 18,
        commercialTerms: 'FOR Pune',
        status: 'submitted',
        createdAt: '2026-12-21T00:00:00.000Z',
      },
    ],
  };

  assert.equal(filterRfqQuotationsForRole(rfq, 'buyer', 'buyer-1').quotations.length, 2);
  assert.equal(filterRfqQuotationsForRole(rfq, 'admin', 'admin-1').quotations.length, 2);
  const forInd1 = filterRfqQuotationsForRole(rfq, 'manufacturer', 'mfg-1', 'ind-1');
  assert.equal(forInd1.quotations.length, 1);
  assert.equal(forInd1.quotations[0].id, 'q1');

  const summary = summarizeQuotations(rfq.quotations);
  assert.equal(summary.bestPriceQuoteId, 'q2');
  assert.equal(summary.fastestQuoteId, 'q1');
  assert.equal(summary.lowestTotal, 580000);
});

test('validators handle GSTIN, Udyam, duplicate reveals, and password strength', () => {
  assert.equal(isValidGstin('03AABCT1234F1Z5'), true);
  assert.equal(isValidGstin('INVALID'), false);
  assert.equal(isValidUdyam('UDYAM-PB-12-0045678'), true);
  assert.equal(isValidUdyam('BAD-123'), false);

  const now = Date.parse('2026-12-25T12:00:00.000Z');
  assert.equal(isDuplicateReveal(['2026-12-25T08:00:00.000Z'], now), true);
  assert.equal(isDuplicateReveal(['2026-12-23T08:00:00.000Z'], now), false);

  assert.equal(validatePasswordStrength('short1').valid, false);
  assert.equal(validatePasswordStrength('onlyletters').valid, false);
  assert.equal(validatePasswordStrength('SecurePass9').valid, true);
});
