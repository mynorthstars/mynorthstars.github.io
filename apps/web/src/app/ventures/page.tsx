import type { Metadata } from 'next';

import { BUSINESSES } from '@northstars/branding';

import { BusinessPageHeader } from '@/components/corporate/business-page-header';

export const metadata: Metadata = {
  title: BUSINESSES.ventures.name,
  description:
    'NorthStar Ventures – Yusof Business Partnership: تأسيس الشركات والاستشارات في ماليزيا.'
};

export default function VenturesPage() {
  return (
    <main id="workspace-content">
      <BusinessPageHeader
        business="ventures"
        nav={[{ label: 'الشراكة', href: '/ventures/' }]}
        cta={{ label: 'ابدأ شراكتك', href: '#business-body' }}
      />
      <section id="business-body" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <p className="font-display text-sm font-bold text-gold-600">
          NorthStars Group · الشركة الأم
        </p>
        <h1 className="mt-2 font-display text-3xl font-extrabold text-ocean-700 md:text-4xl">
          {BUSINESSES.ventures.name}
        </h1>
        <p className="mt-3 max-w-2xl text-ocean-500">
          الاستثمار والأعمال (Yusof Business Partnership) — يُرحَّل في المرحلة 3.
        </p>
      </section>
    </main>
  );
}
