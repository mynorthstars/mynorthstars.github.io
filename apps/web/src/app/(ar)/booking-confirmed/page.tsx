import type { Metadata } from 'next';

import { pageMetadata } from '@/lib/pages';
import { BookingConfirmedExperience } from '@/experiences/booking-confirmed-experience';

export const metadata: Metadata = pageMetadata('booking-confirmed', 'ar');

export default function BookingConfirmedPage() {
  const Component = BookingConfirmedExperience;
  return <Component locale="ar" />;
}
