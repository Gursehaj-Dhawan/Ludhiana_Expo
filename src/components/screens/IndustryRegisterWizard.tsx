import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, CheckCircle2, ShieldCheck } from 'lucide-react';
import { api } from '../../lib/api';
import { useApp } from '../../context/AppContext';
import { isValidGstin, isValidUdyam, validatePasswordStrength } from '../../shared/logic';
import type { Hall } from '../../shared/types';

const STEPS = [
  'Account',
  'Company',
  'Documents',
  'Contact',
  'Branding',
  'Review',
];

export function IndustryRegisterWizard() {
  const { completeManufacturerAuth, navigate, toast } = useApp();
  const [halls, setHalls] = useState<Hall[]>([]);
  const [step, setStep] = useState(0);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    repName: '',
    repEmail: '',
    repPhone: '',
    password: '',
    companyName: '',
    hallId: 'hall-a',
    businessType: 'Manufacturer & Exporter',
    establishedYear: '2016',
    employeeRange: '25 – 50',
    description: '',
    gstin: '',
    udyamNumber: '',
    businessPhone: '',
    businessEmail: '',
    whatsapp: '',
    website: '',
    industrialArea: 'Focal Point Phase VI',
    detailedAddress: '',
    productionCapacity: '',
    exportMarketsText: 'Domestic, UAE',
  });

  useEffect(() => {
    api.halls().then(setHalls).catch(() => undefined);
  }, []);

  const update = (k: keyof typeof form, v: string) => {
    setForm((prev) => ({ ...prev, [k]: v }));
    setError('');
  };

  const nextStep = () => {
    if (step === 0) {
      if (!form.repName.trim() || !form.repEmail.includes('@') || form.repPhone.length < 7) {
        setError('Please enter valid representative name, email, and phone number.');
        return;
      }
      const pw = validatePasswordStrength(form.password);
      if (!pw.valid) {
        setError(pw.message);
        return;
      }
    }
    if (step === 1) {
      if (!form.companyName.trim() || form.description.trim().length < 10) {
        setError('Please enter your company name and at least a brief introduction.');
        return;
      }
    }
    if (step === 2) {
      if (form.gstin && !isValidGstin(form.gstin)) {
        setError('GSTIN must follow the 15-character alphanumeric format (e.g. 03AABCS4821M1Z7).');
        return;
      }
      if (form.udyamNumber && !isValidUdyam(form.udyamNumber)) {
        setError('Udyam format should match UDYAM-XX-00-0000000.');
        return;
      }
    }
    if (step === 3) {
      if (!form.businessPhone.trim() || !form.businessEmail.includes('@') || !form.detailedAddress.trim()) {
        setError('Please enter business phone, email, and complete factory address.');
        return;
      }
    }
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
  };

  const submitAll = async () => {
    setSubmitting(true);
    setError('');
    try {
      const res = await api.registerManufacturer({
        repName: form.repName,
        repEmail: form.repEmail,
        repPhone: form.repPhone,
        password: form.password,
        companyName: form.companyName,
        hallId: form.hallId,
        businessType: form.businessType,
        establishedYear: Number(form.establishedYear) || 2020,
        employeeRange: form.employeeRange,
        description: form.description,
        gstin: form.gstin || undefined,
        udyamNumber: form.udyamNumber || undefined,
        businessPhone: form.businessPhone,
        businessEmail: form.businessEmail,
        whatsapp: form.whatsapp || form.businessPhone,
        website: form.website || undefined,
        industrialArea: form.industrialArea,
        detailedAddress: form.detailedAddress,
        productionCapacity: form.productionCapacity || undefined,
        exportMarkets: form.exportMarketsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      completeManufacturerAuth(res.token, res.user);
      toast('Registration submitted! Status: Pending Verification by Administrator.', 'success');
      navigate({ view: 'manufacturer_dashboard' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit registration.');
    } finally {
      setSubmitting(false);
    }
  };

  const selectedHall = halls.find((h) => h.id === form.hallId);
  const progressPct = ((step + 1) / STEPS.length) * 100;

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 pt-5 space-y-6">
      <div>
        <p className="text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA]">
          Step {step + 1} of {STEPS.length} · {STEPS[step]}
        </p>
        <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight">
          Register Your Digital Exhibition Stall
        </h1>
        <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">
          Submitted units undergo administrator verification before appearing inside public halls.
        </p>
      </div>

      {/* Animated Progress Bar */}
      <div className="space-y-2">
        <div className="h-2 w-full overflow-hidden rounded-full bg-[#E2E8F0] dark:bg-[#1E293B]">
          <motion.div
            animate={{ width: `${progressPct}%` }}
            transition={{ duration: 0.25 }}
            className="h-full rounded-full bg-gradient-to-r from-[#2563EB] to-[#06B6D4]"
          />
        </div>
        <div className="hidden sm:grid grid-cols-6 text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">
          {STEPS.map((label, i) => (
            <span key={label} className={i <= step ? 'text-[#2563EB] dark:text-[#60A5FA]' : ''}>
              {i + 1}. {label}
            </span>
          ))}
        </div>
      </div>

      <div className="rounded-3xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E] p-5 sm:p-7 space-y-4">
        {error && (
          <div role="alert" className="rounded-xl border border-[#DC2626]/30 bg-[#FEF2F2] dark:bg-[#450A0A]/40 px-4 py-2.5 text-sm text-[#DC2626] dark:text-[#FCA5A5]">
            {error}
          </div>
        )}

        {step === 0 && (
          <div className="space-y-3.5">
            <h2 className="font-display text-lg font-semibold">Representative Account Information</h2>
            <input value={form.repName} onChange={(e) => update('repName', e.target.value)} placeholder="Authorized representative full name" className="h-11 w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3.5 text-sm" />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input type="email" value={form.repEmail} onChange={(e) => update('repEmail', e.target.value)} placeholder="Representative email" className="h-11 w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3.5 text-sm" />
              <input value={form.repPhone} onChange={(e) => update('repPhone', e.target.value)} placeholder="Mobile number (+91...)" className="h-11 w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3.5 text-sm" />
            </div>
            <input type="password" value={form.password} onChange={(e) => update('password', e.target.value)} placeholder="Create password (min 8 chars, letters + numbers)" className="h-11 w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3.5 text-sm" />
          </div>
        )}

        {step === 1 && (
          <div className="space-y-3.5">
            <h2 className="font-display text-lg font-semibold">Company Information</h2>
            <input value={form.companyName} onChange={(e) => update('companyName', e.target.value)} placeholder="Registered company name" className="h-11 w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3.5 text-sm" />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <select value={form.hallId} onChange={(e) => update('hallId', e.target.value)} className="h-11 w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3 text-sm">
                {halls.map((h) => (
                  <option key={h.id} value={h.id}>Hall {h.code} — {h.shortName}</option>
                ))}
              </select>
              <select value={form.businessType} onChange={(e) => update('businessType', e.target.value)} className="h-11 w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3 text-sm">
                <option>Manufacturer &amp; Exporter</option>
                <option>OEM Supplier</option>
                <option>Precision Job Work</option>
                <option>Wholesale Manufacturer</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input type="number" value={form.establishedYear} onChange={(e) => update('establishedYear', e.target.value)} placeholder="Est. Year" className="h-11 w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3.5 text-sm" />
              <select value={form.employeeRange} onChange={(e) => update('employeeRange', e.target.value)} className="h-11 w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3 text-sm">
                <option>10 – 25</option>
                <option>25 – 50</option>
                <option>50 – 150</option>
                <option>150 – 500</option>
              </select>
            </div>
            <textarea rows={4} value={form.description} onChange={(e) => update('description', e.target.value)} placeholder="Company introduction, core machinery, and export strengths..." className="w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] p-3.5 text-sm" />
          </div>
        )}

        {step === 2 && (
          <div className="space-y-3.5">
            <h2 className="font-display text-lg font-semibold">Registration Documents (Private)</h2>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              GSTIN and Udyam details are stored privately and visible only to verification administrators.
            </p>
            <input value={form.gstin} onChange={(e) => update('gstin', e.target.value)} placeholder="GSTIN (optional, e.g. 03AABCS4821M1Z7)" className="h-11 w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3.5 font-mono text-sm" />
            <input value={form.udyamNumber} onChange={(e) => update('udyamNumber', e.target.value)} placeholder="Udyam Number (optional, e.g. UDYAM-PB-12-0018421)" className="h-11 w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3.5 font-mono text-sm" />
            <div className="rounded-xl border border-dashed border-[#CBD5E1] dark:border-[#334155] p-4 text-xs text-[#64748B] dark:text-[#94A3B8]">
              Document object storage upload (PDF / PNG certificates) is enabled via signed S3 URLs in the Django backend deployment.
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-3.5">
            <h2 className="font-display text-lg font-semibold">Protected Contact &amp; Location</h2>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              These details remain locked from guests and revealed strictly to logged-in buyers.
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input value={form.businessPhone} onChange={(e) => update('businessPhone', e.target.value)} placeholder="Business phone" className="h-11 w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3.5 text-sm" />
              <input value={form.whatsapp} onChange={(e) => update('whatsapp', e.target.value)} placeholder="WhatsApp number" className="h-11 w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3.5 text-sm" />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input type="email" value={form.businessEmail} onChange={(e) => update('businessEmail', e.target.value)} placeholder="Sales email" className="h-11 w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3.5 text-sm" />
              <input value={form.website} onChange={(e) => update('website', e.target.value)} placeholder="Website (optional)" className="h-11 w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3.5 text-sm" />
            </div>
            <select value={form.industrialArea} onChange={(e) => update('industrialArea', e.target.value)} className="h-11 w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3 text-sm">
              <option>Focal Point Phase VI</option>
              <option>Focal Point Phase IV</option>
              <option>Focal Point Phase VIII</option>
              <option>Industrial Area A</option>
              <option>Industrial Area B (Gill Road)</option>
              <option>Industrial Area C</option>
              <option>GT Road Industrial Corridor</option>
              <option>Dhandari Kalan</option>
            </select>
            <textarea rows={2} value={form.detailedAddress} onChange={(e) => update('detailedAddress', e.target.value)} placeholder="Plot number, street, landmark, PIN code" className="w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] p-3.5 text-sm" />
          </div>
        )}

        {step === 4 && (
          <div className="space-y-3.5">
            <h2 className="font-display text-lg font-semibold">Capabilities &amp; Stall Branding</h2>
            <input value={form.productionCapacity} onChange={(e) => update('productionCapacity', e.target.value)} placeholder="Production capacity (e.g. 500 MT / month)" className="h-11 w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3.5 text-sm" />
            <input value={form.exportMarketsText} onChange={(e) => update('exportMarketsText', e.target.value)} placeholder="Export markets (comma-separated)" className="h-11 w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3.5 text-sm" />
            <div className="rounded-xl bg-[#EFF6FF] dark:bg-[#13233D] p-4 text-xs text-[#0F172A] dark:text-[#E2E8F0]">
              Your digital exhibition stall will automatically receive Hall {selectedHall?.code ?? 'A'} industrial styling and your monogram badge upon submission.
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-[#16A34A]">
              <ShieldCheck className="h-5 w-5" />
              <h2 className="font-display text-lg font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                Review &amp; Submit Verification Request
              </h2>
            </div>
            <dl className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B] text-sm">
              {[
                ['Company', form.companyName],
                ['Exhibition Hall', `Hall ${selectedHall?.code ?? 'A'} — ${selectedHall?.shortName ?? ''}`],
                ['Representative', `${form.repName} (${form.repEmail})`],
                ['Industrial Area', `${form.industrialArea}, Ludhiana`],
                ['GSTIN / Udyam', `${form.gstin || '—'} / ${form.udyamNumber || '—'}`],
                ['Protected Email', form.businessEmail],
              ].map(([k, v]) => (
                <div key={k} className="grid grid-cols-3 gap-2 py-2.5">
                  <dt className="text-[#64748B] dark:text-[#94A3B8]">{k}</dt>
                  <dd className="col-span-2 font-medium text-right break-all">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}

        <div className="flex items-center justify-between gap-3 border-t border-[#E2E8F0] dark:border-[#1E293B] pt-4">
          <button
            type="button"
            disabled={step === 0}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className="flex h-11 items-center gap-1.5 rounded-xl border border-[#E2E8F0] dark:border-[#334155] px-4 text-sm font-semibold disabled:opacity-40 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            Previous
          </button>
          {step < STEPS.length - 1 ? (
            <button
              type="button"
              onClick={nextStep}
              className="flex h-11 items-center gap-1.5 rounded-xl bg-[#2563EB] px-5 text-sm font-semibold text-white hover:bg-[#1D4ED8] cursor-pointer"
            >
              Next
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting}
              onClick={() => void submitAll()}
              className="flex h-11 items-center gap-1.5 rounded-xl bg-[#16A34A] px-5 text-sm font-semibold text-white hover:bg-[#15803D] disabled:opacity-60 cursor-pointer"
            >
              <CheckCircle2 className="h-4 w-4" />
              {submitting ? 'Submitting...' : 'Submit for Verification'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
