import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'NorthStar Ventures' };

export default function VenturesPage() {
  return (
    <main>
      <p>NorthStars Group · الشركة الأم</p>
      <h1>NorthStar Ventures</h1>
      <p>الاستثمار والأعمال (Yusof Business Partnership) — قيد الترحيل (المرحلة 3).</p>
      <p>
        <Link href="/">العودة إلى NorthStar Travel</Link>
      </p>
    </main>
  );
}
