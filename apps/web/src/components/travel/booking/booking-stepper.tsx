'use client';

import { useLanguage } from '@northstars/i18n/react';

import type { BookingState, WizardStep } from '@/booking/types';

const STEPS = [
  { step: 1 as const, label: 'الباقة' },
  { step: 2 as const, label: 'التفاصيل' },
  { step: 3 as const, label: 'بياناتكم' },
  { step: 4 as const, label: 'المراجعة' }
];

export function BookingStepper({
  state,
  onJump
}: {
  state: BookingState;
  onJump: (step: WizardStep) => void;
}) {
  const { t } = useLanguage();

  return (
    <ol
      data-testid="booking-stepper"
      className="grid grid-cols-4 border-b border-line-soft text-center font-display text-xs font-bold select-none sm:text-sm"
    >
      {STEPS.map(({ step, label }) => {
        const active = state.step === step;
        const done = step < state.step;
        return (
          <li key={step}>
            <button
              type="button"
              onClick={() => onJump(step)}
              disabled={!done}
              aria-current={active ? 'step' : undefined}
              className={[
                'flex w-full flex-col items-center border-b-2 px-1 py-4 transition-colors sm:px-2',
                active
                  ? 'border-emerald-600 text-emerald-600'
                  : 'border-transparent text-ocean-500',
                done
                  ? 'cursor-pointer hover:border-emerald-500 hover:bg-sand-50 hover:text-ocean-800'
                  : 'cursor-default'
              ].join(' ')}
            >
              <span
                className={[
                  'mb-1.5 inline-flex h-7 w-7 items-center justify-center rounded-full',
                  active || done ? 'bg-emerald-600 text-white' : 'bg-emerald-50 text-emerald-600'
                ].join(' ')}
              >
                {done ? '✓' : step}
              </span>
              <span>{t(label)}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
