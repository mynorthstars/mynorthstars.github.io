import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'NorthStar eCommerce' };

export default function EcommercePage() {
  return (
    <main>
      <p>NorthStars Group · الشركة الأم</p>
      <h1>NorthStar eCommerce</h1>
      <p>المتجر الإلكتروني (Yusof Product) — قيد الترحيل (المرحلة 3).</p>
      <p>
        <Link href="/">العودة إلى NorthStar Travel</Link>
      </p>
    </main>
  );
}
