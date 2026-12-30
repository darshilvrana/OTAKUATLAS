import type { Metadata } from "next";
import { BookmarksWorkspace } from "@/components/discovery/bookmarks-workspace";
import { PageHero } from "@/components/discovery/page-hero";
import { PageContainer, SectionContainer } from "@/components/layout/containers";

export const metadata: Metadata = {
  title: "Your Saved Worlds",
  description:
    "Preview your OtakuAtlas saved discoveries workspace. Local browser storage only in Phase 3 — optional cross-device sync arrives in Phase 7.",
  openGraph: {
    title: "Your Saved Worlds | OtakuAtlas",
    description:
      "Preview your OtakuAtlas saved discoveries workspace. Local browser storage only in Phase 3 — optional cross-device sync arrives in Phase 7.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Your Saved Worlds | OtakuAtlas",
    description:
      "Preview your OtakuAtlas saved discoveries workspace. Local browser storage only in Phase 3 — optional cross-device sync arrives in Phase 7.",
  },
};

export default function BookmarksPage() {
  return (
    <>
      <PageHero
        variant="archive"
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Bookmarks" },
        ]}
        eyebrow="Saved Library · Local Preview"
        eyebrowVariant="mint"
        title={
          <>
            Your Saved{" "}
            <span className="oa-text-gradient-brand">Worlds.</span>
          </>
        }
        description="Keep your favourite discoveries close."
      />

      <SectionContainer>
        <PageContainer>
          <BookmarksWorkspace />
        </PageContainer>
      </SectionContainer>
    </>
  );
}
