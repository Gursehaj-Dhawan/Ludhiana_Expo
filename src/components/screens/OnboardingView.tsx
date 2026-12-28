import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { AppLogo } from '../ui/AppLogo';
import { MediaVisual } from '../ui/MediaVisual';

const SLIDES = [
  {
    key: 'hero',
    headline: 'Explore Industries Anytime.',
    body: 'Step into Ludhiana’s permanent 24×7 digital exhibition halls featuring steel, bicycle, hosiery, automotive, and machinery manufacturers.',
  },
  {
    key: 'auto',
    headline: 'Discover Industrial Products.',
    body: 'Browse verified technical specifications, MOQ requirements, grades, and export capacities directly from factory catalogues.',
  },
  {
    key: 'machinery',
    headline: 'Connect. Collaborate. Grow.',
    body: 'Compare private supplier quotations, unlock verified manufacturer contacts after free login, and message sales teams directly.',
  },
];

export function OnboardingView() {
  const { markOnboardingComplete, openAuthSheet } = useApp();
  const [index, setIndex] = useState(0);
  const current = SLIDES[index];
  const isLast = index === SLIDES.length - 1;

  return (
    <div className="min-h-dvh bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F8FAFC] flex flex-col">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5">
        <div className="flex items-center gap-2.5 font-display text-lg font-bold tracking-tight">
          <AppLogo size={30} />
          LudhianaExpo
        </div>
        <button
          type="button"
          onClick={markOnboardingComplete}
          className="h-10 rounded-xl px-4 text-sm font-medium text-[#64748B] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-[#F8FAFC] cursor-pointer"
        >
          Skip
        </button>
      </header>

      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-5 pb-10">
        <AnimatePresence mode="wait">
          <motion.div
            key={current.key}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12"
          >
            <div className="lg:col-span-7 overflow-hidden rounded-3xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E] aspect-[4/3] lg:aspect-[16/10]">
              <MediaVisual
                imageKey={current.key}
                alt={current.headline}
                priority
                className="h-full w-full"
              />
            </div>

            <div className="lg:col-span-5 flex flex-col justify-center">
              <p className="text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA] mb-3">
                0{index + 1} / 03 · Industry Without Boundaries
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] leading-tight">
                {current.headline}
              </h1>
              <p className="mt-4 text-base leading-relaxed text-[#64748B] dark:text-[#94A3B8] max-w-prose">
                {current.body}
              </p>

              <div className="mt-8 flex items-center gap-2" aria-label="Onboarding progress">
                {SLIDES.map((s, i) => (
                  <button
                    key={s.key}
                    type="button"
                    aria-label={`Go to slide ${i + 1}`}
                    onClick={() => setIndex(i)}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      i === index
                        ? 'w-8 bg-[#2563EB] dark:bg-[#3B82F6]'
                        : 'w-2 bg-[#CBD5E1] dark:bg-[#334155]'
                    }`}
                  />
                ))}
              </div>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={() => {
                    if (isLast) markOnboardingComplete();
                    else setIndex((i) => i + 1);
                  }}
                  className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-6 text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors cursor-pointer"
                >
                  {isLast ? 'Explore Exhibition' : 'Next'}
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    markOnboardingComplete();
                    openAuthSheet({ mode: 'login' });
                  }}
                  className="flex h-12 items-center justify-center rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#111C2E] px-5 text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC] hover:border-[#2563EB] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Sign In
                </button>
              </div>
              <p className="mt-4 text-xs text-[#64748B] dark:text-[#94A3B8]">
                Continue as a guest anytime — no registration needed to browse halls or catalogues.
              </p>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
