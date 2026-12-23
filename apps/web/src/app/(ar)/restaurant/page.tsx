import type { Metadata } from 'next';

import { RestaurantExperience } from '@/experiences/restaurant-experience';
import { pageMetadata } from '@/lib/pages';

export const metadata: Metadata = pageMetadata('restaurant', 'ar');

export default function RestaurantPage() {
  return <RestaurantExperience locale="ar" />;
}
