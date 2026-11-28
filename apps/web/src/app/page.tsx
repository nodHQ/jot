import type { Metadata } from "next";
import { publicOrigin } from "@/lib/post-metadata";
import { Footer, Header } from "@/components/shell";
import { Hero } from "@/components/landing/hero";
import { Demo } from "@/components/landing/demo";
import { Features } from "@/components/landing/features";
import { HowItWorks } from "@/components/landing/how-it-works";
import { Readers } from "@/components/landing/readers";
import { PublishingExamples } from "@/components/landing/publishing-examples";
import { Closing } from "@/components/landing/closing";

import { LandingTabTitle } from "@/components/landing/tab-title";

export async function generateMetadata(): Promise<Metadata> {
  const origin = await publicOrigin();
  const title = "Jot - paste the mess. publish the page.";
  const description =
    "Write and publish articles with a visual editor, Markdown support, and a page you can make your own.";
  const image = {
    url: new URL("/jot-social.png", origin).toString(),
    width: 1200,
    height: 630,
    alt: "Paste the mess. Publish the page. For notes that deserve a link, with Jot's illustrated pixel landscape.",
  };
  return {
    alternates: { canonical: origin },
    openGraph: {
      type: "website",
      siteName: "Jot",
      url: origin,
      title,
      description,
      images: [image],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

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
