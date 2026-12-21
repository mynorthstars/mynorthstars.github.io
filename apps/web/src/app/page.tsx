import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'NorthStar Travel' };

export default function TravelPage() {
  return (
    <main>
      <p>NorthStars Group · الشركة الأم</p>
      <h1>NorthStar Travel</h1>
      <p>السياحة والسفر — قيد الترحيل إلى الهيكل الجديد (المرحلة 4).</p>
      <nav aria-label="شركات المجموعة">
        <ul>
          <li>
            <Link href="/">NorthStar Travel</Link>
          </li>
          <li>
            <Link href="/ecommerce/">NorthStar eCommerce</Link>
          </li>
          <li>
            <Link href="/ventures/">NorthStar Ventures</Link>
          </li>
          <li>
            <Link href="/group/">NorthStars Group</Link>
          </li>
        </ul>
      </nav>
    </main>
  );
}
