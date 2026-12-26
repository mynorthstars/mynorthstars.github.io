import { ArrowLeft, ChevronDown, MapPin, MessageCircle, Star } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';

import { localizePath, translate, type Locale } from '@northstars/i18n';

import { pick, type FaqItem, type L10n } from '@/content/travel';
import { TravelLayout } from '@/components/travel/travel-layout';

export const WHATSAPP_URL = 'https://wa.me/601157829925';

export function HubShell({ locale, children }: { locale: Locale; children: ReactNode }) {
  return (
    <TravelLayout locale={locale}>
      <main className="bg-sand-50 pb-20">{children}</main>
    </TravelLayout>
  );
}

export function lt(value: L10n, locale: Locale): string {
  return pick(value, locale);
}

export interface Crumb {
  label: string;
  href?: string;
}

export function Breadcrumbs({ locale, items }: { locale: Locale; items: Crumb[] }) {
  const t = (s: string) => translate(s, locale);
  return (
    <nav aria-label={t('مسار التنقل')} className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
      <ol className="flex flex-wrap items-center gap-2 text-sm text-ocean-500">
        <li>
          <Link href={localizePath('/', locale)} className="hover:text-emerald-600">
            {t('الرئيسية')}
          </Link>
        </li>
        {items.map((item, i) => (
          <li key={i} className="flex items-center gap-2">
            <span aria-hidden="true" className="text-ocean-300">
              /
            </span>
            {item.href ? (
              <Link href={localizePath(item.href, locale)} className="hover:text-emerald-600">
                {item.label}
              </Link>
            ) : (
              <span aria-current="page" className="font-semibold text-ocean-700">
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function PageHero({
  image,
  eyebrow,
  title,
  subtitle
}: {
  image: string;
  eyebrow?: string;
  title: string;
  subtitle?: string;
}) {
  return (
    <section className="relative mt-4 overflow-hidden">
      <div className="relative h-64 w-full sm:h-80">
        <Image src={image} alt={title} fill priority sizes="100vw" className="object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-ocean-900/90 via-ocean-900/45 to-ocean-900/10" />
        <div className="absolute inset-x-0 bottom-0">
          <div className="mx-auto max-w-7xl px-4 pb-8 sm:px-6 lg:px-8">
            {eyebrow ? (
              <p className="mb-2 font-display text-sm font-bold text-gold-300">{eyebrow}</p>
            ) : null}
            <h1 className="font-display text-3xl font-extrabold text-white drop-shadow sm:text-4xl md:text-5xl">
              {title}
            </h1>
            {subtitle ? (
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-sand-100/90 sm:text-base">
                {subtitle}
              </p>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  children
}: {
  eyebrow?: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        {eyebrow ? (
          <p className="mb-2 flex items-center gap-2.5 font-display text-sm font-bold text-gold-600 before:inline-block before:h-0.5 before:w-7 before:bg-gold-400">
            {eyebrow}
          </p>
        ) : null}
        <h2 className="font-display text-2xl font-extrabold text-ocean-700 md:text-3xl">{title}</h2>
      </div>
      {children}
    </div>
  );
}

export function HubSection({
  children,
  className = '',
  id
}: {
  children: ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <section id={id} className={`mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 ${className}`}>
      {children}
    </section>
  );
}

export function FaqAccordion({ items, locale }: { items: readonly FaqItem[]; locale: Locale }) {
  if (!items.length) return null;
  return (
    <div className="space-y-3">
      {items.map((faq, i) => (
        <details key={i} className="group rounded-2xl border border-line-soft bg-white p-5">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display font-bold text-ocean-700">
            {lt(faq.q, locale)}
            <ChevronDown className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
          </summary>
          <p className="mt-3 leading-relaxed text-ocean-500">{lt(faq.a, locale)}</p>
        </details>
      ))}
    </div>
  );
}

export function Stars({ value }: { value: number }) {
  return (
    <span className="inline-flex items-center gap-0.5 text-gold-500" aria-label={`${value} / 5`}>
      {Array.from({ length: 5 }, (_, i) => (
        <Star
          key={i}
          className={`h-4 w-4 ${i < Math.round(value) ? 'fill-current' : 'opacity-30'}`}
          aria-hidden="true"
        />
      ))}
    </span>
  );
}

export function CtaButton({
  href,
  locale,
  variant = 'gold',
  children
}: {
  href: string;
  locale: Locale;
  variant?: 'gold' | 'outline';
  children: ReactNode;
}) {
  const external = /^https?:|^tel:|^mailto:/.test(href);
  const cls =
    variant === 'gold'
      ? 'inline-flex items-center gap-2 rounded-full bg-gold-400 px-5 py-2.5 font-display text-sm font-bold text-ocean-900 transition-colors hover:bg-gold-500'
      : 'inline-flex items-center gap-2 rounded-full border border-line bg-white px-5 py-2.5 font-display text-sm font-bold text-ocean-700 transition-colors hover:bg-sand-100';
  if (external) {
    return (
      <a
        href={href}
        target={href.startsWith('http') ? '_blank' : undefined}
        rel="noopener"
        className={cls}
      >
        {children}
      </a>
    );
  }
  return (
    <Link href={localizePath(href, locale)} className={cls}>
      {children}
    </Link>
  );
}

export function WhatsAppButton({ locale, message }: { locale: Locale; message: string }) {
  const t = (s: string) => translate(s, locale);
  const href = `${WHATSAPP_URL}?text=${encodeURIComponent(message)}`;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener"
      className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-5 py-2.5 font-display text-sm font-bold text-white transition-colors hover:bg-emerald-700"
    >
      <MessageCircle className="h-4 w-4" aria-hidden="true" />
      {t('تواصل عبر واتساب')}
    </a>
  );
}

export function MapPinLink({
  lat,
  lng,
  label,
  locale
}: {
  lat?: number;
  lng?: number;
  label: string;
  locale: Locale;
}) {
  if (lat === undefined || lng === undefined) return null;
  const t = (s: string) => translate(s, locale);
  return (
    <a
      href={`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`}
      target="_blank"
      rel="noopener"
      className="inline-flex items-center gap-2 font-display text-sm font-bold text-emerald-700 hover:text-emerald-800"
    >
      <MapPin className="h-4 w-4" aria-hidden="true" />
      {t('الموقع على الخريطة')}: {label}
    </a>
  );
}

export function MoreLink({ href, locale, label }: { href: string; locale: Locale; label: string }) {
  return (
    <Link
      href={localizePath(href, locale)}
      className="inline-flex items-center gap-1.5 font-display text-sm font-bold text-emerald-600 hover:text-emerald-800"
    >
      {label} <ArrowLeft className="h-4 w-4" aria-hidden="true" />
    </Link>
  );
}

/** Small card for a POI / hotel / article / offer in grids. */
export function ContentCard({
  href,
  locale,
  image,
  title,
  badge,
  description,
  meta
}: {
  href: string;
  locale: Locale;
  image: string;
  title: string;
  badge?: string;
  description?: string;
  meta?: string;
}) {
  return (
    <Link
      href={localizePath(href, locale)}
      className="group flex flex-col overflow-hidden rounded-2xl border border-line-soft bg-white shadow-soft transition-transform duration-300 hover:-translate-y-1"
    >
      <div className="relative h-44 overflow-hidden">
        <Image
          src={image}
          alt={title}
          fill
          sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
          className="object-cover transition-transform duration-700 group-hover:scale-110"
        />
        {badge ? (
          <span className="absolute start-3 top-3 rounded-full bg-gold-400 px-3 py-1 font-display text-xs font-bold text-ocean-900">
            {badge}
          </span>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="mb-1.5 font-display text-lg font-bold text-ocean-700 group-hover:text-emerald-700">
          {title}
        </h3>
        {description ? (
          <p className="mb-3 line-clamp-3 text-sm leading-relaxed text-ocean-500">{description}</p>
        ) : null}
        {meta ? <p className="mt-auto text-xs font-semibold text-ocean-500">{meta}</p> : null}
      </div>
    </Link>
  );
}
