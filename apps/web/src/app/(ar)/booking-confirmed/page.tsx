import type { Metadata } from 'next';

import { PAGES, pageMetadata } from '@/lib/pages';

export const metadata: Metadata = pageMetadata('booking-confirmed', 'ar');

export default function BookingConfirmedPage() {
  const { Component } = PAGES['booking-confirmed'];
  return <Component locale="ar" />;
}
