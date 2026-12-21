import type { Metadata } from 'next';

import { BUSINESSES } from '@northstars/branding';

import { BusinessPageHeader } from '@/components/corporate/business-page-header';

export const metadata: Metadata = {
  title: BUSINESSES.ecommerce.name,
  description: 'NorthStar eCommerce – Yusof Product: حليب الصويا والمنتجات الحلال مع التوصيل.'
};

export default function EcommercePage() {
  return (
    <main id="workspace-content">
      <BusinessPageHeader
        business="ecommerce"
        nav={[{ label: 'المنتجات', href: '/ecommerce/' }]}
        cta={{ label: 'تسوّق الآن', href: '#business-body' }}
      />
      <section id="business-body" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <p className="font-display text-sm font-bold text-gold-600">
          NorthStars Group · الشركة الأم
        </p>
        <h1 className="mt-2 font-display text-3xl font-extrabold text-ocean-700 md:text-4xl">
          {BUSINESSES.ecommerce.name}
        </h1>
        <p className="mt-3 max-w-2xl text-ocean-500">
          المتجر الإلكتروني (Yusof Product) — يُرحَّل مع الدفع عبر Stripe والتوصيل في المرحلة 3.
        </p>
      </section>
    </main>
  );
}
