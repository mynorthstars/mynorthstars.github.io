import { Instagram, Mail, MapPin, MessageCircle, Phone, UserRound } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

import { BUSINESSES, EMAILS } from '@northstars/branding';
import { localizePath, translate, type Locale } from '@northstars/i18n';

const WHATSAPP = 'https://wa.me/601157829925';
const INSTAGRAM = 'https://instagram.com/northstar1_travel';
const TRAVEL_EMAILS = EMAILS.travel;

const QUICK_LINKS = [
  { label: 'الرئيسية', href: '#top' },
  { label: 'وجهاتنا', href: '#destinations' },
  { label: 'باقات السفر', href: '#packages' },
  { label: 'لماذا نحن؟', href: '#why-us' },
  { label: 'احجز الآن', href: '#book' },
  { label: 'الأسئلة الشائعة', href: '#faq' },
  { label: 'دليل السفر', href: '/travel-guide/' },
  { label: 'المنتجات', href: '/ecommerce/' },
  { label: 'شراكات الأعمال', href: '/ventures/' },
  { label: 'عن المجموعة', href: '/group/' }
] as const;

const DESTINATION_LINKS = [
  { label: 'رحلات كوالالمبور', href: '#destinations' },
  { label: 'رحلات لنكاوي', href: '#destinations' },
  { label: 'رحلات بينانج', href: '#destinations' },
  { label: 'رحلات بورنيو', href: '#destinations' },
  { label: 'رحلات تايلاند', href: '#packages' },
  { label: 'رحلات إندونيسيا', href: '#packages' },
  { label: 'رحلات سنغافورة', href: '#packages' },
  { label: 'رحلات تركيا', href: '#packages' },
  { label: 'باقات ماليزيا', href: '#packages' }
] as const;

export function TravelFooter({ locale }: { locale: Locale }) {
  const t = (source: string) => translate(source, locale);
  const href = (value: string) => (value.startsWith('/') ? localizePath(value, locale) : value);

  return (
    <footer className="bg-ocean-900 pt-16 pb-8 text-sand-100">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-12 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {/* About */}
          <div>
            <div className="mb-4 flex items-center gap-2.5">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white p-1">
                {/* eslint-disable-next-line @next/next/no-img-element -- static export, unoptimised brand asset */}
                <img
                  src={BUSINESSES.travel.logo}
                  alt={t('شعار نورث ستار للسياحة')}
                  width={48}
                  height={48}
                  className="h-full w-full object-contain"
                />
              </span>
              <span className="font-display text-lg font-extrabold text-white">
                NorthStar Travel™
              </span>
            </div>
            <div className="flex items-center gap-3 mt-3">
              <Image
                src="/brand/alyafie-group-logo.png"
                alt="Alyafie Group logo"
                width={32}
                height={32}
                className="h-8 w-8 object-contain"
              />
              <div className="flex flex-col gap-0.5">
                <span className="text-xs font-bold text-white">Alyafie Group®</span>
                <a
                  href="https://northstars.my"
                  className="text-xs text-sand-100/70 underline underline-offset-2 hover:text-white"
                  dir="ltr"
                >
                  northstars.my
                </a>
              </div>
            </div>
            <p className="mb-3 text-sm leading-relaxed text-sand-100/60">
              {t(
                'وكالة سياحة فاخرة للمسافرين الناطقين بالعربية، مقرها كوالالمبور، تصمم رحلات مخصصة إلى ماليزيا وجنوب شرق آسيا وتركيا وأكثر.'
              )}
            </p>
            <p className="mb-4 text-sm text-sand-100/60" dir="ltr">
              @northstar1_travel
            </p>
            <div className="flex items-center gap-3">
              <a
                href={INSTAGRAM}
                target="_blank"
                rel="noopener"
                aria-label={t('انستغرام')}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/5 transition-colors hover:bg-gold-400 hover:text-ocean-900"
              >
                <Instagram className="h-4 w-4" aria-hidden="true" />
              </a>
              <a
                href={WHATSAPP}
                target="_blank"
                rel="noopener"
                aria-label={t('واتساب')}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/5 transition-colors hover:bg-gold-400 hover:text-ocean-900"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* Quick links */}
          <div>
            <h2 className="mb-4 font-display font-bold text-white">{t('روابط سريعة')}</h2>
            <ul className="space-y-2.5 text-sm text-sand-100/60">
              {QUICK_LINKS.map((link) => (
                <li key={link.label}>
                  {link.href.startsWith('#') ? (
                    <a href={link.href} className="transition-colors hover:text-gold-300">
                      {t(link.label)}
                    </a>
                  ) : (
                    <Link href={href(link.href)} className="transition-colors hover:text-gold-300">
                      {t(link.label)}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </div>

          {/* Destinations */}
          <div>
            <h2 className="mb-4 font-display font-bold text-white">{t('وجهات شهيرة')}</h2>
            <ul className="space-y-2.5 text-sm text-sand-100/60">
              {DESTINATION_LINKS.map((link) => (
                <li key={link.label}>
                  <a href={link.href} className="transition-colors hover:text-gold-300">
                    {t(link.label)}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h2 className="mb-4 font-display font-bold text-white">{t('تواصلوا معنا')}</h2>
            <ul className="mb-6 space-y-3 text-sm text-sand-100/60">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold-300" aria-hidden="true" />
                {t('الطابق 12، برج KLCC، جالان أمبانج، 50450 كوالالمبور، ماليزيا')}
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-gold-300" aria-hidden="true" />
                <a
                  href="tel:+601157829925"
                  dir="ltr"
                  className="transition-colors hover:text-gold-300"
                >
                  +60 11-5782 9925
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <MessageCircle className="h-4 w-4 shrink-0 text-gold-300" aria-hidden="true" />
                <a
                  href={WHATSAPP}
                  target="_blank"
                  rel="noopener"
                  dir="ltr"
                  className="transition-colors hover:text-gold-300"
                >
                  +60 11-5782 9925
                </a>{' '}
                ({t('واتساب')})
              </li>
              <li className="flex items-center gap-2.5">
                <UserRound className="h-4 w-4 shrink-0 text-gold-300" aria-hidden="true" />
                {t('عبدالرحمن العذاربي – مسؤول خدمة العملاء')}
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-gold-300" aria-hidden="true" />
                <a
                  href={`mailto:${TRAVEL_EMAILS.info}`}
                  dir="ltr"
                  className="transition-colors hover:text-gold-300"
                >
                  {TRAVEL_EMAILS.info}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-gold-300" aria-hidden="true" />
                <a
                  href={`mailto:${TRAVEL_EMAILS.sales}`}
                  dir="ltr"
                  className="transition-colors hover:text-gold-300"
                >
                  {TRAVEL_EMAILS.sales}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-gold-300" aria-hidden="true" />
                <a
                  href={`mailto:${TRAVEL_EMAILS.contact}`}
                  dir="ltr"
                  className="transition-colors hover:text-gold-300"
                >
                  {TRAVEL_EMAILS.contact}
                </a>
              </li>
            </ul>

            <div className="flex flex-wrap gap-2">
              <a
                href={WHATSAPP}
                target="_blank"
                rel="noopener"
                className="inline-flex items-center gap-2 rounded-full bg-gold-400 px-5 py-2.5 font-display text-sm font-bold text-ocean-900 transition-colors hover:bg-gold-500"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" /> {t('واتساب')}
              </a>
              <a
                href={`mailto:${TRAVEL_EMAILS.info}`}
                className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-5 py-2.5 font-display text-sm font-bold text-sand-100 transition-colors hover:bg-white/10"
              >
                <Mail className="h-4 w-4" aria-hidden="true" /> {t('راسلونا')}
              </a>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-sand-100/70">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center">
            <Image
              src="/brand/alyafie-group-logo.png"
              alt="Alyafie Group logo"
              width={24}
              height={24}
              className="h-6 w-6 object-contain"
            />
            <span className="text-xs font-bold text-white">Alyafie Group®</span>
            <a
              href="https://northstars.my"
              className="text-xs text-sand-100/70 underline underline-offset-2 hover:text-white"
              dir="ltr"
            >
              northstars.my
            </a>
          </div>
          <div className="flex gap-5">
            <Link href={href('/privacy/')} className="transition-colors hover:text-gold-300">
              {t('سياسة الخصوصية')}
            </Link>
            <Link href={href('/terms/')} className="transition-colors hover:text-gold-300">
              {t('الشروط والأحكام')}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
