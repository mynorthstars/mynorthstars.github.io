'use client';

import { useLanguage } from '@northstars/i18n/react';

import type { UseBooking } from '@/booking/use-booking';

export function StepContact({ booking }: { booking: UseBooking }) {
  const { t } = useLanguage();
  const { state } = booking;

  const fieldClass =
    'w-full rounded-xl border border-emerald-100 px-4 py-3 text-sm focus:border-emerald-400 focus:outline-none';

  return (
    <fieldset>
      <legend className="sr-only">{t('بيانات التواصل')}</legend>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="wizName" className="mb-2 block text-sm font-bold text-ocean-700">
            {t('الاسم الكامل')}
          </label>
          <input
            id="wizName"
            type="text"
            required
            autoComplete="name"
            placeholder={t('مثال: أحمد السالم')}
            value={state.name}
            onChange={(event) => booking.set('name', event.target.value)}
            className={fieldClass}
          />
        </div>
        <div>
          <label htmlFor="wizPhone" className="mb-2 block text-sm font-bold text-ocean-700">
            {t('رقم الجوال (واتساب)')}
          </label>
          <input
            id="wizPhone"
            type="tel"
            required
            autoComplete="tel"
            dir="ltr"
            placeholder="+966 5X XXX XXXX"
            value={state.phone}
            onChange={(event) => booking.set('phone', event.target.value)}
            className={fieldClass}
          />
        </div>
        <div>
          <label htmlFor="wizEmail" className="mb-2 block text-sm font-bold text-ocean-700">
            {t('البريد الإلكتروني')}
          </label>
          <input
            id="wizEmail"
            type="email"
            required
            autoComplete="email"
            dir="ltr"
            placeholder="name@example.com"
            value={state.email}
            onChange={(event) => booking.set('email', event.target.value)}
            className={fieldClass}
          />
        </div>
      </div>
    </fieldset>
  );
}
