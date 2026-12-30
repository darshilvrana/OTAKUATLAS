import type { Metadata } from "next";
import { BookmarksWorkspace } from "@/components/discovery/bookmarks-workspace";
import { PageHero } from "@/components/discovery/page-hero";
import { PageContainer, SectionContainer } from "@/components/layout/containers";

export const metadata: Metadata = {
  title: "Your Saved Worlds",
  description:
    "Manage your saved OtakuAtlas destinations locally in this browser. Optional accounts support cross-device sync once PostgreSQL is connected.",
  openGraph: {
    title: "Your Saved Worlds | OtakuAtlas",
    description:
      "Manage your saved OtakuAtlas destinations locally in this browser. Optional accounts support cross-device sync once PostgreSQL is connected.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Your Saved Worlds | OtakuAtlas",
    description:
      "Manage your saved OtakuAtlas destinations locally in this browser. Optional accounts support cross-device sync once PostgreSQL is connected.",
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
