import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'مجموعة نورث ستار' };

export default function GroupPage() {
  return (
    <main>
      <h1>NorthStars Group</h1>
      <p>الشركة الأم — الهيكل والشركات (قيد الترحيل).</p>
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
      </ul>
    </main>
  );
}
