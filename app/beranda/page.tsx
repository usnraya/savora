import { AppDownload } from "@/components/landing/app-download";
import { BrandPillars } from "@/components/landing/brand-pillars";
import { EcosystemDoors } from "@/components/landing/ecosystem-doors";
import { EducationalJourney } from "@/components/landing/educational-journey";
import { FaqSection } from "@/components/landing/faq-section";
import { FinalCta } from "@/components/landing/final-cta";
import { HelpSection } from "@/components/landing/help-section";
import { HeroSection } from "@/components/landing/hero-section";
import { PageShell } from "@/components/landing/page-shell";
import { ProtectionWorkflow } from "@/components/landing/protection-workflow";
import { SafeSpaceSection } from "@/components/landing/safe-space-section";
import { SdgSection } from "@/components/landing/sdg-section";

export const metadata = { title: "SAVORA — Safe to Learn. Brave to Speak. Ready to Rise.", description: "SAVORA adalah ekosistem digital yang menyatukan belajar, kesejahteraan digital, komunitas yang dimoderasi, dan perlindungan anak untuk pelajar SD, SMP, dan SMA. Prototipe dengan data fiktif." };

// SAVORA Website (/beranda): public landing page; "/" opens the App. Students open the App (/app); institutions use the Portal (/portal).
export default function Website() {
  return (
    <PageShell>
      <HeroSection />
      <EcosystemDoors />
      <BrandPillars />
      <SdgSection />
      <EducationalJourney />
      <AppDownload />
      <SafeSpaceSection />
      <ProtectionWorkflow />
      <FaqSection />
      <HelpSection />
      <FinalCta />
    </PageShell>
  );
}
