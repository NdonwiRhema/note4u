import { HeroSection } from '@/components/home/HeroSection';
import { ExampleNotePreview } from '@/components/home/ExampleNotePreview';
import { HowItWorks } from '@/components/home/HowItWorks';
import { ThemeShowcase } from '@/components/home/ThemeShowcase';
import { PricingPreview } from '@/components/home/PricingPreview';

export function HomePage() {
  return (
    <>
      <HeroSection />
      <ExampleNotePreview />
      <HowItWorks />
      <ThemeShowcase />
      <PricingPreview />
    </>
  );
}
