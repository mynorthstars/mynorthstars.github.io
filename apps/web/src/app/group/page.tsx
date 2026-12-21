import type { Metadata } from 'next';
import Link from 'next/link';

import { BUSINESSES, BUSINESS_ORDER } from '@northstars/branding';

export const metadata: Metadata = {
  title: 'مجموعة نورث ستار',
  description: 'NorthStars Group – الشركة الأم التي تضم NorthStar Travel و eCommerce و Ventures.'
};

export default function GroupPage() {
  return (
    <main className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <h1 className="font-display text-3xl font-extrabold text-ocean-700 md:text-4xl">
        NorthStars Group
      </h1>
      <p className="mt-3 max-w-2xl text-ocean-500">
        الشركة الأم التي تضم ثلاث شركات شقيقة، لكل منها هويتها وإيراداتها المستقلة.
      </p>

      <ul className="mt-10 grid list-none gap-4 sm:grid-cols-3">
        {BUSINESS_ORDER.map((key) => {
          const brand = BUSINESSES[key];
          return (
            <li key={key}>
              <Link
                href={brand.href}
                className="flex h-full flex-col rounded-2xl border border-emerald-100 bg-white p-6 transition-colors hover:border-emerald-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-400"
              >
                <span className="font-display text-lg font-bold text-ocean-700">{brand.name}</span>
                <span className="mt-1 text-sm text-ocean-500">{brand.descriptor}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
