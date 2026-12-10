import { createFileRoute } from "@tanstack/react-router";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import Hero from "@/components/landing/Hero";
import HowItWorks from "@/components/landing/HowItWorks";
import Essentials from "@/components/landing/Essentials";
import Benefits from "@/components/landing/Benefits";
import Trust from "@/components/landing/Trust";
import Faq from "@/components/landing/Faq";
import Contact from "@/components/landing/Contact";
import CtaBand from "@/components/landing/CtaBand";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Ubuzima ID · Emergency health identification" },
      {
        name: "description",
        content:
          "Ubuzima ID is a secure emergency health identity: one card with a QR code that shows the medical details you chose to share, when seconds matter."
      }
    ]
  }),
  component: LandingPage
});

function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main>
        <Hero />
        <HowItWorks />
        <Essentials />
        <Benefits />
        <Trust />
        <Faq />
        <CtaBand />
        <Contact />
      </main>
      <SiteFooter />
    </div>
  );
}