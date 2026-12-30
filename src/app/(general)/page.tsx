import type { Metadata } from "next";
import { CategoryExplorer } from "@/components/home/category-explorer";
import { CollectionsPreview } from "@/components/home/collections-preview";
import { DiscoveryPromo } from "@/components/home/discovery-promo";
import { FeaturedDiscoveries } from "@/components/home/featured-discoveries";
import { FinalCta } from "@/components/home/final-cta";
import { HeroSection } from "@/components/home/hero-section";
import { QuickDiscovery } from "@/components/home/quick-discovery";
import { RecommendationsSection } from "@/components/home/recommendations-section";
import { TrendingSection } from "@/components/home/trending-section";
import { getCurrentUser } from "@/lib/auth/session";
import { getHomeRecommendations } from "@/server/recommendations/recommendation-service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    absolute: "OtakuAtlas — Discover Your Next World",
  },
  description:
    "Discover anime, manga, novels, games and entertainment platforms with OtakuAtlas. Explore new interests and find your next favourite destination.",
  openGraph: {
    title: "OtakuAtlas — Discover Your Next World",
    description:
      "Discover anime, manga, novels, games and entertainment platforms with OtakuAtlas. Explore new interests and find your next favourite destination.",
    type: "website",
    siteName: "OtakuAtlas",
  },
  twitter: {
    card: "summary_large_image",
    title: "OtakuAtlas — Discover Your Next World",
    description:
      "Discover anime, manga, novels, games and entertainment platforms with OtakuAtlas. Explore new interests and find your next favourite destination.",
  },
};

export default async function HomePage() {
  const user = await getCurrentUser();
  const recommendations = await getHomeRecommendations(user?.id ?? null);

  return (
    <>
      <HeroSection />
      <QuickDiscovery />
      <RecommendationsSection bundle={recommendations} />
      <FeaturedDiscoveries />
      <TrendingSection />
      <CategoryExplorer />
      <DiscoveryPromo />
      <CollectionsPreview />
      <FinalCta />
    </>
  );
}
