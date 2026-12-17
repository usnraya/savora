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

export const metadata = { title: "SAVORA — Belajar aman, tumbuh berani", description: "SAVORA: website, aplikasi siswa, dan portal institusi untuk pencegahan, perlindungan, dan intervensi. Prototipe dengan data fiktif." };

// SAVORA Website (/beranda): public landing page; "/" opens the App. Students open the App (/app); institutions use the Portal (/portal).
export default function Website() {
  return (
    <PageShell>
      <HeroSection />
      <EcosystemDoors />
      <BrandPillars />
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
