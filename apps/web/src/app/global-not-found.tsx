import type { Metadata } from 'next';

import { RootDocument } from '@/components/corporate/root-document';

export const metadata: Metadata = { title: 'الصفحة غير موجودة · NorthStars by Alyafie Group' };

export default function GlobalNotFound() {
  return (
    <RootDocument lang="ar" dir="rtl">
      <main className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
        <p className="font-display text-6xl font-black text-gold-400">404</p>
        <h1 className="mt-4 font-display text-3xl font-extrabold text-ocean-700">
          الصفحة غير موجودة
        </h1>
        <p className="mt-1 font-display text-lg font-bold text-ocean-500">
          Page not found · Halaman tidak dijumpai
        </p>
        <p className="mt-3 text-ocean-500">
          الرابط الذي تبحث عنه غير متوفر أو تم نقله.
          <span className="block text-sm text-ocean-400">
            The link you are looking for is unavailable or has moved.
          </span>
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <a
            href="/"
            className="rounded-full bg-gold-400 px-6 py-2.5 font-display text-sm font-bold text-ocean-900 transition-colors hover:bg-gold-500"
          >
            العودة للرئيسية / Home
          </a>
          <a
            href="/group/"
            className="rounded-full border border-emerald-200 bg-white px-6 py-2.5 font-display text-sm font-bold text-emerald-700 transition-colors hover:border-emerald-400"
          >
            نورث ستارز من مجموعة اليافعي / Group
          </a>
        </div>
      </main>
    </RootDocument>
  );
}
