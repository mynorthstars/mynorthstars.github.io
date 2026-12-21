'use client';

import { useLanguage } from '@northstars/i18n/react';

import { GUEST_OPTIONS } from '@/booking/types';
import type { UseBooking } from '@/booking/use-booking';

export function StepDetails({ booking }: { booking: UseBooking }) {
  const { t } = useLanguage();
  const { state, minDate } = booking;

  return (
    <fieldset>
      <legend className="sr-only">{t('تفاصيل الرحلة')}</legend>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="wizDate" className="mb-2 block text-sm font-bold text-ocean-700">
            {t('تاريخ السفر')}
          </label>
          <input
            id="wizDate"
            type="date"
            required
            min={minDate}
            value={state.date}
            onChange={(event) => booking.set('date', event.target.value)}
            className="w-full rounded-xl border border-emerald-100 px-4 py-3 text-sm focus:border-emerald-400 focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="wizGuests" className="mb-2 block text-sm font-bold text-ocean-700">
            {t('عدد الضيوف')}
          </label>
          <select
            id="wizGuests"
            value={state.guestsIndex}
            onChange={(event) => booking.set('guestsIndex', Number(event.target.value))}
            className="w-full rounded-xl border border-emerald-100 px-4 py-3 text-sm focus:border-emerald-400 focus:outline-none"
          >
            {GUEST_OPTIONS.map((option, index) => (
              <option key={option} value={index}>
                {t(option)}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="wizNotes" className="mb-2 block text-sm font-bold text-ocean-700">
            {t('ملاحظات إضافية (اختياري)')}
          </label>
          <textarea
            id="wizNotes"
            rows={3}
            placeholder={t('أخبرونا عن رغباتكم الخاصة...')}
            value={state.notes}
            onChange={(event) => booking.set('notes', event.target.value)}
            className="w-full rounded-xl border border-emerald-100 px-4 py-3 text-sm focus:border-emerald-400 focus:outline-none"
          />
        </div>
      </div>
    </fieldset>
  );
}
