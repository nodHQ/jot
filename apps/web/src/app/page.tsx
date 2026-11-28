import { Footer, Header } from "@/components/shell";
import { Hero } from "@/components/landing/hero";
import { Demo } from "@/components/landing/demo";
import { Features } from "@/components/landing/features";
import { HowItWorks } from "@/components/landing/how-it-works";
import { Readers } from "@/components/landing/readers";
import { PublishingExamples } from "@/components/landing/publishing-examples";
import { Closing } from "@/components/landing/closing";

import { LandingTabTitle } from "@/components/landing/tab-title";

export default function Home() {
  return (
    <>
      <LandingTabTitle />
      <Header tone="sky" />
      <main className="overflow-x-clip">
        <Hero />
        <Demo />
        <HowItWorks />
        <PublishingExamples />
        <Features />
        <Readers />
        <Closing />
      </main>
      <Footer />
    </>
  );
}
