import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export function AnimatedCounter({ value, suffix = '' }: { value: number; suffix?: string }) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const start = performance.now();
    const duration = 650;
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(Math.round(value * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  return (
    <span className="tabular-nums">
      {display.toLocaleString('en-IN')}
      {suffix}
    </span>
  );
}

export function BottomSheet({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidthClass = 'max-w-lg',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidthClass?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 bg-[#0F172A]/50 backdrop-blur-xs"
            onClick={onClose}
            aria-hidden="true"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ y: 40, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 32, opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className={`relative z-10 flex max-h-[90dvh] w-full ${maxWidthClass} flex-col rounded-t-3xl sm:rounded-3xl border border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#111C2E] shadow-2xl overflow-hidden`}
          >
            <div className="flex justify-center pt-2.5 sm:hidden" aria-hidden="true">
              <span className="h-1.5 w-10 rounded-full bg-[#CBD5E1] dark:bg-[#334155]" />
            </div>
            <div className="flex items-start justify-between gap-4 border-b border-[#E2E8F0] dark:border-[#334155] px-5 py-4">
              <div className="min-w-0">
                <h2 className="font-display text-lg font-semibold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                  {title}
                </h2>
                {subtitle && (
                  <p className="mt-0.5 text-sm text-[#64748B] dark:text-[#94A3B8]">{subtitle}</p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={`Close ${title}`}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:bg-[#1E293B] dark:hover:text-[#F8FAFC] transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-5">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function ToastHost() {
  const { toasts, dismissToast } = useApp();
  return (
    <div
      className="pointer-events-none fixed left-4 right-4 bottom-24 sm:bottom-6 sm:left-auto sm:right-6 sm:w-96 z-50 flex flex-col gap-2"
      aria-live="polite"
    >
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.18 }}
            className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-[#E2E8F0] dark:border-[#334155] bg-white/95 dark:bg-[#111C2E]/95 backdrop-blur-md px-4 py-3 shadow-lg"
          >
            {t.tone === 'success' && <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-[#16A34A]" />}
            {t.tone === 'error' && <AlertCircle className="h-4.5 w-4.5 shrink-0 text-[#DC2626]" />}
            {t.tone === 'info' && <Info className="h-4.5 w-4.5 shrink-0 text-[#2563EB] dark:text-[#3B82F6]" />}
            <p className="flex-1 text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC]">{t.text}</p>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              aria-label="Dismiss notification"
              className="text-[#64748B] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-[#F8FAFC] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
