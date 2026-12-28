import React, { useEffect, useState } from 'react';
import { CheckCircle2, FileSpreadsheet, Send, XCircle } from 'lucide-react';
import { api } from '../../lib/api';
import { useApp } from '../../context/AppContext';
import { formatInr, summarizeQuotations } from '../../shared/logic';
import type { Enquiry, Rfq } from '../../shared/types';
import { BottomSheet } from '../ui/MotionPrimitives';

export function EnquiriesRfqView({ initialTab = 'rfqs' }: { initialTab?: 'enquiries' | 'rfqs' }) {
  const { user, openAuthSheet, toast } = useApp();
  const [tab, setTab] = useState<'enquiries' | 'rfqs'>(initialTab);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [rfqs, setRfqs] = useState<Rfq[]>([]);
  const [loading, setLoading] = useState(true);

  const [quoteTarget, setQuoteTarget] = useState<Rfq | null>(null);
  const [replyTarget, setReplyTarget] = useState<Enquiry | null>(null);

  const reload = () => {
    if (!user) return;
    setLoading(true);
    Promise.all([api.enquiries(), api.rfqs()])
      .then(([e, r]) => {
        setEnquiries(e);
        setRfqs(r);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  if (!user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center space-y-4">
        <FileSpreadsheet className="mx-auto h-10 w-10 text-[#2563EB]" />
        <h1 className="font-display text-2xl font-bold">Enquiries &amp; RFQs</h1>
        <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
          Sign in to manage business enquiries, request quotations, and compare private supplier offers.
        </p>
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

  const handleDecision = async (rfqId: string, quoteId: string, decision: 'accept' | 'reject') => {
    try {
      await api.decideQuotation(rfqId, quoteId, decision);
      toast(decision === 'accept' ? 'Quotation accepted.' : 'Quotation declined.', 'success');
      reload();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Unable to update quotation.', 'error');
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 pt-5 space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">Enquiries &amp; Quotations</h1>
          <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">
            Competing supplier quotations remain private on the backend.
          </p>
        </div>
        <div className="grid w-full sm:w-auto grid-cols-2 gap-1 rounded-xl bg-[#F1F5F9] dark:bg-[#1E293B] p-1">
          <button
            type="button"
            onClick={() => setTab('rfqs')}
            className={`h-9 rounded-lg px-4 text-xs font-semibold cursor-pointer whitespace-nowrap ${
              tab === 'rfqs' ? 'bg-white dark:bg-[#0F172A] shadow-xs text-[#2563EB]' : 'text-[#64748B]'
            }`}
          >
            RFQs ({rfqs.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('enquiries')}
            className={`h-9 rounded-lg px-4 text-xs font-semibold cursor-pointer whitespace-nowrap ${
              tab === 'enquiries' ? 'bg-white dark:bg-[#0F172A] shadow-xs text-[#2563EB]' : 'text-[#64748B]'
            }`}
          >
            Enquiries ({enquiries.length})
          </button>
        </div>
      </div>

      {loading ? (
        <div className="h-48 rounded-2xl bg-[#E2E8F0]/60 dark:bg-[#1E293B]/60 animate-pulse" />
      ) : tab === 'rfqs' ? (
        rfqs.length === 0 ? (
          <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E] p-10 text-center text-sm text-[#64748B]">
            No RFQs available for your account yet.
          </div>
        ) : (
          <div className="space-y-4">
            {rfqs.map((rfq) => {
              const summary = summarizeQuotations(rfq.quotations);
              return (
                <article
                  key={rfq.id}
                  className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E] p-5 space-y-4"
                >
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <p className="text-xs font-medium text-[#2563EB] dark:text-[#60A5FA] tabular-nums">
                        {rfq.type === 'open' ? 'Open RFQ' : 'Direct RFQ'} · {rfq.categoryName} · Status: {rfq.status.replace('_', ' ')}
                      </p>
                      <h2 className="mt-1 font-display text-lg font-semibold">{rfq.productName}</h2>
                      <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                        {rfq.quantity} {rfq.unit} · Deliver to {rfq.deliveryLocation} by {rfq.expectedDeliveryDate}
                      </p>
                      <p className="mt-1 text-xs text-[#475569] dark:text-[#CBD5E1]">{rfq.specifications}</p>
                    </div>

                    {user.role === 'manufacturer' && rfq.status !== 'accepted' && (
                      <button
                        type="button"
                        onClick={() => setQuoteTarget(rfq)}
                        className="h-10 shrink-0 rounded-xl bg-[#2563EB] px-4 text-xs font-semibold text-white hover:bg-[#1D4ED8] cursor-pointer whitespace-nowrap"
                      >
                        Submit Quotation
                      </button>
                    )}
                  </div>

                  {rfq.quotations.length > 0 && (
                    <div className="border-t border-[#E2E8F0] dark:border-[#1E293B] pt-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B] dark:text-[#94A3B8]">
                        <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                          Received Quotations ({summary.count})
                        </span>
                        {summary.lowestTotal !== null && (
                          <span className="tabular-nums">
                            Lowest total: {formatInr(summary.lowestTotal)} · Fastest: {summary.fastestDays} days
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                        {rfq.quotations.map((q) => (
                          <div
                            key={q.id}
                            className={`rounded-xl border p-4 space-y-2 ${
                              q.status === 'accepted'
                                ? 'border-[#16A34A] bg-[#F0FDF4] dark:bg-[#052E16]/30'
                                : 'border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120]'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <p className="text-sm font-semibold">{q.industryName}</p>
                                <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                                  {q.id === summary.bestPriceQuoteId ? 'Best Price · ' : ''}
                                  {q.id === summary.fastestQuoteId ? 'Fastest Delivery · ' : ''}
                                  Status: {q.status}
                                </p>
                              </div>
                              <p className="font-display text-base font-bold text-[#2563EB] dark:text-[#60A5FA] tabular-nums">
                                {formatInr(q.totalPrice)}
                              </p>
                            </div>
                            <p className="text-xs text-[#475569] dark:text-[#CBD5E1] tabular-nums">
                              {formatInr(q.pricePerUnit)} / {rfq.unit} · {q.deliveryDays} days delivery
                            </p>
                            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">{q.commercialTerms}</p>

                            {(user.role === 'buyer' || user.role === 'admin') && q.status === 'submitted' && (
                              <div className="flex gap-2 pt-2">
                                <button
                                  type="button"
                                  onClick={() => void handleDecision(rfq.id, q.id, 'accept')}
                                  className="flex h-9 flex-1 items-center justify-center gap-1 rounded-lg bg-[#16A34A] text-xs font-semibold text-white cursor-pointer"
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  Accept Quote
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleDecision(rfq.id, q.id, 'reject')}
                                  className="flex h-9 flex-1 items-center justify-center gap-1 rounded-lg border border-[#E2E8F0] dark:border-[#334155] text-xs font-semibold cursor-pointer"
                                >
                                  <XCircle className="h-3.5 w-3.5" />
                                  Decline
                                </button>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )
      ) : enquiries.length === 0 ? (
        <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E] p-10 text-center text-sm text-[#64748B]">
          No business enquiries found yet.
        </div>
      ) : (
        <div className="space-y-3">
          {enquiries.map((enq) => (
            <article
              key={enq.id}
              className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E] p-5 space-y-2.5"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-[#2563EB] dark:text-[#60A5FA]">
                    Status: {enq.status.replace('_', ' ')} · {new Date(enq.createdAt).toLocaleDateString('en-IN')}
                  </p>
                  <h2 className="mt-1 font-display text-base font-semibold">
                    {enq.productName ?? enq.industryName}
                  </h2>
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                    {user.role === 'manufacturer' ? `Buyer: ${enq.buyerName}` : enq.industryName} · {enq.quantity} {enq.unit} · {enq.deliveryLocation}
                  </p>
                </div>
                {user.role === 'manufacturer' && (
                  <button
                    type="button"
                    onClick={() => setReplyTarget(enq)}
                    className="h-9 shrink-0 rounded-xl bg-[#EFF6FF] dark:bg-[#1E293B] px-3.5 text-xs font-semibold text-[#2563EB] cursor-pointer"
                  >
                    Reply
                  </button>
                )}
              </div>
              <p className="text-sm text-[#475569] dark:text-[#CBD5E1]">{enq.message}</p>
              {enq.reply && (
                <div className="rounded-xl bg-[#EFF6FF]/70 dark:bg-[#13233D] p-3 text-xs text-[#0F172A] dark:text-[#E2E8F0]">
                  <span className="font-semibold">Manufacturer reply:</span> {enq.reply}
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {/* Manufacturer Submit Quotation Modal */}
      <BottomSheet
        open={Boolean(quoteTarget)}
        onClose={() => setQuoteTarget(null)}
        title="Submit Quotation"
        subtitle={quoteTarget?.productName}
      >
        {quoteTarget && (
          <QuoteForm
            rfq={quoteTarget}
            onDone={() => {
              setQuoteTarget(null);
              reload();
            }}
          />
        )}
      </BottomSheet>

      {/* Manufacturer Reply Enquiry Modal */}
      <BottomSheet
        open={Boolean(replyTarget)}
        onClose={() => setReplyTarget(null)}
        title="Reply to Enquiry"
        subtitle={replyTarget?.buyerName}
      >
        {replyTarget && (
          <ReplyForm
            enquiry={replyTarget}
            onDone={() => {
              setReplyTarget(null);
              reload();
            }}
          />
        )}
      </BottomSheet>
    </div>
  );
}

function QuoteForm({ rfq, onDone }: { rfq: Rfq; onDone: () => void }) {
  const { toast } = useApp();
  const [pricePerUnit, setPricePerUnit] = useState(String(rfq.targetPrice ?? 1000));
  const [deliveryDays, setDeliveryDays] = useState('10');
  const [terms, setTerms] = useState('Ex-Works Ludhiana, GST extra, 30% advance.');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.submitQuotation(rfq.id, {
        pricePerUnit: Number(pricePerUnit),
        deliveryDays: Number(deliveryDays),
        commercialTerms: terms,
      });
      toast('Quotation submitted securely.', 'success');
      onDone();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Unable to submit quote.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3.5">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="qt-price" className="block text-xs font-medium mb-1">Price / {rfq.unit} (INR)</label>
          <input
            id="qt-price"
            type="number"
            required
            min="1"
            value={pricePerUnit}
            onChange={(e) => setPricePerUnit(e.target.value)}
            className="h-10 w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3 text-sm"
          />
        </div>
        <div>
          <label htmlFor="qt-days" className="block text-xs font-medium mb-1">Delivery days</label>
          <input
            id="qt-days"
            type="number"
            required
            min="1"
            value={deliveryDays}
            onChange={(e) => setDeliveryDays(e.target.value)}
            className="h-10 w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3 text-sm"
          />
        </div>
      </div>
      <div>
        <label htmlFor="qt-terms" className="block text-xs font-medium mb-1">Commercial terms</label>
        <textarea
          id="qt-terms"
          rows={3}
          required
          value={terms}
          onChange={(e) => setTerms(e.target.value)}
          className="w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] p-3 text-sm"
        />
      </div>
      <p className="text-xs font-semibold text-[#2563EB] tabular-nums">
        Estimated total: {formatInr(Number(pricePerUnit || 0) * rfq.quantity)}
      </p>
      <button
        type="submit"
        disabled={busy}
        className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#2563EB] text-sm font-semibold text-white cursor-pointer"
      >
        <Send className="h-4 w-4" />
        {busy ? 'Submitting...' : 'Send Quotation'}
      </button>
    </form>
  );
}

function ReplyForm({ enquiry, onDone }: { enquiry: Enquiry; onDone: () => void }) {
  const { toast } = useApp();
  const [reply, setReply] = useState(enquiry.reply ?? '');
  const [status, setStatus] = useState<Enquiry['status']>('responded');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.replyEnquiry(enquiry.id, reply, status);
      toast('Reply saved and buyer notified.', 'success');
      onDone();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Unable to reply.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3.5">
      <div>
        <label htmlFor="rep-status" className="block text-xs font-medium mb-1">Status</label>
        <select
          id="rep-status"
          value={status}
          onChange={(e) => setStatus(e.target.value as Enquiry['status'])}
          className="h-10 w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3 text-sm"
        >
          <option value="in_progress">In Progress</option>
          <option value="responded">Responded</option>
          <option value="closed">Closed</option>
        </select>
      </div>
      <div>
        <label htmlFor="rep-text" className="block text-xs font-medium mb-1">Response message</label>
        <textarea
          id="rep-text"
          rows={4}
          required
          value={reply}
          onChange={(e) => setReply(e.target.value)}
          placeholder="Confirm availability, MOQ, and dispatch schedule..."
          className="w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] p-3 text-sm"
        />
      </div>
      <button
        type="submit"
        disabled={busy}
        className="h-11 w-full rounded-xl bg-[#2563EB] text-sm font-semibold text-white cursor-pointer"
      >
        {busy ? 'Sending...' : 'Send Reply'}
      </button>
    </form>
  );
}
