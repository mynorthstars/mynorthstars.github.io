'use client';

import { Calendar, ChevronDown, MapPin, Package, Search, Users } from 'lucide-react';
import { useEffect, useState } from 'react';

import { translate, type Locale } from '@northstars/i18n';

import { PACKAGE_TYPES } from '@/catalogue';
import { isPastTravelDate } from '@/lib/search';

import { useTravelSearch } from './search-context';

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
/** Package-type options come from the real catalogue (+ custom trip). */
const PACKAGE_TYPE_OPTIONS: readonly string[] = [...PACKAGE_TYPES, 'باقة مخصصة'];

/**
 * Homepage search widget. Fields and defaults mirror the legacy widget; the
 * package-type list is generated from the catalogue and the query is shared
 * with the packages section through the URL (see TravelSearchProvider).
 */
export function SearchWidget({ locale }: { locale: Locale }) {
  const t = (source: string) => translate(source, locale);
  const { query, date, setQuery, setDate } = useTravelSearch();

  const [dest, setDest] = useState<string>(DESTINATIONS[0] ?? '');
  const [guests, setGuests] = useState<string>(GUESTS[0] ?? '');
  const [packageType, setPackageType] = useState<string>(PACKAGE_TYPE_OPTIONS[0] ?? '');
  const [minDate, setMinDate] = useState('');
  const [expanded, setExpanded] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    // Client-only value: today's date in the local calendar (not UTC).
    const now = new Date();
    const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
    setMinDate(local.toISOString().split('T')[0] ?? '');
  }, []);

  // Prefill from a shared URL query (reload, back/forward, search from another section)
  useEffect(() => {
    if (!query) return;
    setDest(query.dest);
    setGuests(query.guests);
    setPackageType(query.type);
  }, [query]);

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPastTravelDate(date, minDate)) {
      setError(t('لا يمكن اختيار تاريخ في الماضي.'));
      return;
    }
    setError('');
    setQuery({ dest, guests, type: packageType });
    document.getElementById('packages')?.scrollIntoView({ behavior: 'smooth' });
  }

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
              {PACKAGE_TYPE_OPTIONS.map((option) => (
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
    </div>
  );
}
