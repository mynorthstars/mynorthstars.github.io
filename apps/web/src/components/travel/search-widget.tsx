'use client';

import { Calendar, ChevronDown, MapPin, MessageCircle, Package, Search, Users } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { translate, type Locale } from '@northstars/i18n';

const DESTINATIONS = [
  'كوالالمبور',
  'لنكاوي',
  'بينانج',
  'بورنيو',
  'تايلاند',
  'إندونيسيا',
  'سنغافورة',
  'تركيا',
  'جميع الوجهات'
] as const;
const GUESTS = ['2 بالغين', 'عائلة (2 بالغين + أطفال)', '4 بالغين', 'مجموعة (+6)'] as const;
const PACKAGE_TYPES = [
  '7 أيام / 6 ليالٍ',
  '8 أيام / 7 ليالٍ',
  '10 أيام / 9 ليالٍ',
  'باقة مخصصة'
] as const;

const WHATSAPP = 'https://wa.me/601157829925';

interface SearchQuery {
  dest: string;
  date: string;
  guests: string;
  type: string;
}

/**
 * Homepage search widget. Fields, defaults, mobile behaviour and URL state
 * mirror the legacy widget. Its final destination (the booking wizard) is
 * migrated in Phase 4.6, so until then a result summary with a WhatsApp
 * handoff is shown and the query stays in the URL for the next milestones.
 */
export function SearchWidget({ locale }: { locale: Locale }) {
  const t = (source: string) => translate(source, locale);

  const [dest, setDest] = useState<string>(DESTINATIONS[0] ?? '');
  const [date, setDate] = useState('');
  const [guests, setGuests] = useState<string>(GUESTS[0] ?? '');
  const [packageType, setPackageType] = useState<string>(PACKAGE_TYPES[0] ?? '');
  const [minDate, setMinDate] = useState('');
  const [expanded, setExpanded] = useState(false);
  const [error, setError] = useState('');
  const [query, setQuery] = useState<SearchQuery | null>(null);
  const summaryRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Client-only values: today's date and a shared query from the URL
    const today = new Date().toISOString().split('T')[0] ?? '';
    setMinDate(today);

    const params = new URLSearchParams(window.location.search);
    if (params.has('dest')) {
      const next: SearchQuery = {
        dest: params.get('dest') ?? '',
        date: params.get('date') ?? '',
        guests: params.get('guests') ?? GUESTS[0] ?? '',
        type: params.get('type') ?? PACKAGE_TYPES[0] ?? ''
      };
      setDest(next.dest);
      setDate(next.date);
      setGuests(next.guests);
      setPackageType(next.type);
      setQuery(next);
    }
  }, []);

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (date && minDate && date < minDate) {
      setError(t('لا يمكن اختيار تاريخ في الماضي.'));
      return;
    }
    setError('');

    const next: SearchQuery = { dest, date, guests, type: packageType };
    setQuery(next);

    const params = new URLSearchParams({ dest, guests, type: packageType });
    if (date) params.set('date', date);
    window.history.replaceState(null, '', '?' + params.toString() + window.location.hash);

    requestAnimationFrame(() =>
      summaryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    );
  }

  const whatsappMessage = query
    ? `${t('مرحبًا، أرغب بالاستفسار عن رحلة:')}\n• ${t('الوجهة')}: ${t(query.dest)}\n${query.date ? `• ${t('تاريخ السفر')}: ${query.date}\n` : ''}• ${t('الضيوف')}: ${t(query.guests)}\n• ${t('نوع الباقة')}: ${t(query.type)}`
    : '';

  return (
    <div>
      <form
        onSubmit={submit}
        className="grid grid-cols-1 items-stretch gap-3 rounded-2xl bg-white p-4 text-ink shadow-soft md:grid-cols-[1.3fr_1.3fr_1fr_1fr_auto] md:rounded-full md:p-3"
      >
        <div className="flex items-center gap-3 rounded-xl px-4 py-3 transition-colors hover:bg-emerald-50 md:rounded-full md:py-2">
          <MapPin className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
          <div className="w-full">
            <label htmlFor="destInput" className="block text-[11px] font-bold text-ocean-400">
              {t('الوجهة')}
            </label>
            <select
              id="destInput"
              value={dest}
              onChange={(event) => setDest(event.target.value)}
              className="w-full bg-transparent font-display text-sm font-semibold focus:outline-none"
            >
              {DESTINATIONS.map((option) => (
                <option key={option} value={option}>
                  {t(option)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-xl border-t border-emerald-100 px-4 py-3 pt-4 transition-colors hover:bg-emerald-50 md:rounded-full md:border-t-0 md:border-r md:py-2 md:pt-2">
          <Calendar className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
          <div className="w-full">
            <label htmlFor="dateInput" className="block text-[11px] font-bold text-ocean-400">
              {t('تاريخ السفر')}
            </label>
            <input
              id="dateInput"
              type="date"
              min={minDate}
              value={date}
              onChange={(event) => setDate(event.target.value)}
              className="w-full bg-transparent font-display text-sm font-semibold focus:outline-none"
            />
          </div>
        </div>

        <div
          className={
            'flex items-center gap-3 rounded-xl border-t border-emerald-100 px-4 py-3 pt-4 transition-colors hover:bg-emerald-50 md:rounded-full md:border-t-0 md:border-s md:py-2 md:pt-2 ' +
            (expanded ? '' : 'max-md:hidden')
          }
        >
          <Users className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
          <div className="w-full">
            <label htmlFor="guestsInput" className="block text-[11px] font-bold text-ocean-400">
              {t('الضيوف')}
            </label>
            <select
              id="guestsInput"
              value={guests}
              onChange={(event) => setGuests(event.target.value)}
              className="w-full bg-transparent font-display text-sm font-semibold focus:outline-none"
            >
              {GUESTS.map((option) => (
                <option key={option} value={option}>
                  {t(option)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div
          className={
            'flex items-center gap-3 rounded-xl border-t border-emerald-100 px-4 py-3 pt-4 transition-colors hover:bg-emerald-50 md:rounded-full md:border-t-0 md:border-s md:py-2 md:pt-2 ' +
            (expanded ? '' : 'max-md:hidden')
          }
        >
          <Package className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
          <div className="w-full">
            <label htmlFor="packageInput" className="block text-[11px] font-bold text-ocean-400">
              {t('نوع الباقة')}
            </label>
            <select
              id="packageInput"
              value={packageType}
              onChange={(event) => setPackageType(event.target.value)}
              className="w-full bg-transparent font-display text-sm font-semibold focus:outline-none"
            >
              {PACKAGE_TYPES.map((option) => (
                <option key={option} value={option}>
                  {t(option)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          aria-expanded={expanded}
          aria-controls="guestsInput packageInput"
          className="flex items-center justify-center gap-2 py-2 font-display text-sm font-bold text-emerald-700 md:hidden"
        >
          <ChevronDown
            className={'h-4 w-4 transition-transform ' + (expanded ? 'rotate-180' : '')}
            aria-hidden="true"
          />
          {t(expanded ? 'خيارات أقل' : 'خيارات أكثر')}
        </button>

        <button
          type="submit"
          className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3.5 font-display font-bold text-white transition-colors hover:bg-emerald-700 md:rounded-full"
        >
          <Search className="h-5 w-5" aria-hidden="true" />
          <span>{t('بحث')}</span>
        </button>
      </form>

      {error ? (
        <p
          role="alert"
          className="mt-3 rounded-xl bg-red-50 px-4 py-2 text-sm font-bold text-red-700"
        >
          {error}
        </p>
      ) : null}

      {query ? (
        <div
          ref={summaryRef}
          aria-live="polite"
          className="mt-3 rounded-2xl bg-white/95 p-4 text-ink shadow-soft"
        >
          <p className="font-display text-sm font-bold text-ocean-700">
            {t('نتيجة بحثكم:')} {t(query.dest)}
            {query.date ? ' · ' + query.date : ''} · {t(query.guests)} · {t(query.type)}
          </p>
          <p className="mt-1 text-xs text-ocean-400">
            {t('تظهر الباقات المطابقة بعد اكتمال ترحيل قسم الباقات.')}
          </p>
          <a
            href={WHATSAPP + '?text=' + encodeURIComponent(whatsappMessage)}
            target="_blank"
            rel="noopener"
            className="mt-3 inline-flex items-center gap-2 rounded-full bg-emerald-600 px-5 py-2.5 font-display text-sm font-bold text-white transition-colors hover:bg-emerald-700"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            {t('تابعوا البحث عبر واتساب')}
          </a>
        </div>
      ) : null}
    </div>
  );
}
