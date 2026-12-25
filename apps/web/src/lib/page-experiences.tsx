import type { ComponentType } from 'react';

import type { Locale } from '@northstars/i18n';

import { BookingConfirmedExperience } from '@/experiences/booking-confirmed-experience';
import { EcommerceExperience } from '@/experiences/ecommerce-experience';
import { GroupExperience } from '@/experiences/group-experience';
import { HeritageExperience } from '@/experiences/heritage-experience';
import { PrivacyExperience, TermsExperience } from '@/experiences/legal-experience';
import { MedicalExperience } from '@/experiences/medical-experience';
import { RestaurantExperience } from '@/experiences/restaurant-experience';
import { StoreAccountExperience } from '@/experiences/store-account-experience';
import { StoreOrderExperience } from '@/experiences/store-order-experience';
import { TravelGuideExperience } from '@/experiences/travel-guide-experience';
import { TravelExperience } from '@/experiences/travel-experience';
import { VenturesExperience } from '@/experiences/ventures-experience';
import { CustomerProfileExperience } from '@/experiences/customer-profile-experience';

import type { PageKey } from './pages';

/**
 * Heavy page components, kept out of `pages.tsx`: routes that only need
 * titles/descriptions/JSON-LD must not bundle every experience.
 */
export const PAGE_COMPONENTS: Record<PageKey, ComponentType<{ locale: Locale }>> = {
  '': TravelExperience,
  medical: MedicalExperience,
  ecommerce: EcommerceExperience,
  ventures: VenturesExperience,
  group: GroupExperience,
  'booking-confirmed': BookingConfirmedExperience,
  privacy: PrivacyExperience,
  terms: TermsExperience,
  'travel-guide': TravelGuideExperience,
  'ecommerce/order': StoreOrderExperience,
  'ecommerce/account': StoreAccountExperience,
  'ecommerce/heritage': HeritageExperience,
  restaurant: RestaurantExperience,
  'customer-profile': CustomerProfileExperience
};
