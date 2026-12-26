import type { Locale } from '@northstars/i18n';

import { PackagesSection } from '@/components/travel/packages-section';
import { TravelLayout } from '@/components/travel/travel-layout';
import { BookingWizard } from '@/components/travel/booking/booking-wizard';
import { DestinationsSection } from '@/components/travel/sections/destinations-section';
import { FaqSection } from '@/components/travel/sections/faq-section';
import { HeroSection } from '@/components/travel/sections/hero-section';
import { QuoteForm } from '@/components/travel/sections/quote-form';
import { ServicesSection } from '@/components/travel/sections/services-section';
import { TestimonialsSection } from '@/components/travel/sections/testimonials-section';
import { VideoTestimonialsSection } from '@/components/travel/sections/video-testimonials-section';
import { WaveDivider } from '@/components/travel/sections/wave-divider';
import { WhyUsSection } from '@/components/travel/sections/why-us-section';

export function TravelExperience({ locale }: { locale: Locale }) {
  return (
    <TravelLayout locale={locale}>
      <main id="top" className="scroll-mt-24">
        <HeroSection locale={locale} />
        <div aria-hidden="true" className="h-16 bg-sand-50 md:h-20" />
        <DestinationsSection locale={locale} />
        <ServicesSection locale={locale} />
        <WaveDivider />
        <PackagesSection locale={locale} />
        <WhyUsSection locale={locale} />
        <TestimonialsSection locale={locale} />
        <VideoTestimonialsSection locale={locale} />
        <WaveDivider reverse />
        <FaqSection locale={locale} />
        <QuoteForm locale={locale} />
        <BookingWizard />
      </main>
    </TravelLayout>
  );
}
