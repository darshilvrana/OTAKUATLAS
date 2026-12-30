import type { Metadata } from "next";
import {
  Compass,
  Eye,
  HeartHandshake,
  Layers,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { PageCta } from "@/components/discovery/page-cta";
import { PageHero } from "@/components/discovery/page-hero";
import { PageContainer, SectionContainer } from "@/components/layout/containers";
import { Badge } from "@/components/ui/feedback";
import { SectionHeading } from "@/components/ui/surface";
import { HERO_MEDIA } from "@/lib/data/home";

export const metadata: Metadata = {
  title: "About",
  description:
    "Learn what OtakuAtlas is, our General SFW discovery principles, why we link to official destinations, and where the platform is heading.",
  openGraph: {
    title: "About OtakuAtlas | OtakuAtlas",
    description:
      "Learn what OtakuAtlas is, our General SFW discovery principles, why we link to official destinations, and where the platform is heading.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "About OtakuAtlas | OtakuAtlas",
    description:
      "Learn what OtakuAtlas is, our General SFW discovery principles, why we link to official destinations, and where the platform is heading.",
  },
};

const DISCOVERABLE = [
  "Official anime streaming services, trackers, and reference guides",
  "Licensed manga, manhwa, manhua, digital comic, and graphic novel platforms",
  "Web novel platforms, light novel imprints, and reading communities",
  "PC, mobile, browser, RPG, MMORPG, visual novel, and indie games",
  "Moderated SFW communities, art illustration hubs, and discovery tools",
] as const;

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Explore Without Friction",
    description:
      "Browse realms, categories, and editorial guides openly — accounts are optional and never block public discovery.",
  },
  {
    step: "02",
    title: "Compare Clearly",
    description:
      "Inspect structured attributes such as platform support, access model, and language coverage once verified data connects.",
  },
  {
    step: "03",
    title: "Visit Official Destinations",
    description:
      "OtakuAtlas points outward to legitimate official websites and stores. We do not host, stream, or scrape protected content.",
  },
] as const;

const PRINCIPLES = [
  {
    icon: Compass,
    title: "Discovery",
    description: "Highlight worthwhile destinations clearly instead of burying users under clutter.",
  },
  {
    icon: Eye,
    title: "Transparency",
    description: "Distinguish illustrative previews from verified listings and avoid fabricated metrics.",
  },
  {
    icon: Layers,
    title: "Accessibility",
    description: "Design keyboard-friendly, high-contrast, responsive experiences for every screen size.",
  },
  {
    icon: Users,
    title: "Community",
    description: "Encourage safe, respectful SFW discussion spaces and transparent community suggestions.",
  },
  {
    icon: ShieldCheck,
    title: "Responsible Recommendations",
    description: "Link strictly to lawful, official destinations — never piracy, malware, or paywall bypasses.",
  },
] as const;

export default function AboutPage() {
  return (
    <>
      <PageHero
        variant="manifesto"
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "About" }]}
        eyebrow="General Edition · SFW"
        eyebrowVariant="mint"
        title={
          <>
            An Atlas for Every{" "}
            <span className="oa-text-gradient-brand">Adventure.</span>
          </>
        }
        description="OtakuAtlas exists to make discovering entertainment destinations easier, more enjoyable and more inspiring."
        imageSrc={HERO_MEDIA.src}
        imageAlt={HERO_MEDIA.alt}
      />

      {/* Mission */}
      <SectionContainer>
        <PageContainer className="grid gap-8 lg:grid-cols-[1.2fr_1fr] lg:items-start">
          <div className="space-y-4">
            <Badge variant="cyan">Our Mission</Badge>
            <h2 className="text-[length:var(--oa-text-h1)] leading-tight font-bold text-text-primary">
              Helping fans navigate a vast entertainment universe responsibly.
            </h2>
            <p className="text-sm leading-relaxed text-text-secondary sm:text-base">
              Modern anime, manga, novel, and gaming ecosystems span dozens of
              official platforms, regional catalogs, apps, and communities.
              OtakuAtlas brings them into one calm, futuristic discovery
              directory — built purely to guide exploration rather than host
              media ourselves.
            </p>
            <p className="text-sm leading-relaxed text-text-secondary sm:text-base">
              The General edition is strictly safe-for-work. No adult categories
              or NSFW content appear anywhere inside this experience.
            </p>
          </div>

          <div className="rounded-2xl border border-border-strong/70 bg-surface-card p-6 shadow-subtle">
            <div className="flex items-center gap-2 text-accent-mint">
              <HeartHandshake className="h-5 w-5" aria-hidden="true" />
              <h3 className="font-display text-base font-semibold text-text-primary">
                What You Can Discover
              </h3>
            </div>
            <ul className="mt-4 space-y-2.5 text-sm text-text-secondary">
              {DISCOVERABLE.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <span
                    aria-hidden="true"
                    className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent-cyan"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </PageContainer>
      </SectionContainer>

      {/* How It Works */}
      <SectionContainer className="border-y border-border-subtle bg-bg-secondary/50">
        <PageContainer className="space-y-8">
          <SectionHeading
            eyebrow="How It Works"
            title="Simple, Direct & Official-First"
            description="Three guiding steps behind the OtakuAtlas discovery flow."
          />
          <div className="grid gap-5 md:grid-cols-3">
            {HOW_IT_WORKS.map((item) => (
              <div
                key={item.step}
                className="rounded-xl border border-border bg-surface-card p-6 shadow-subtle"
              >
                <span className="oa-tabular font-display text-3xl font-bold text-accent-cyan/60">
                  {item.step}
                </span>
                <h3 className="mt-3 font-display text-lg font-semibold text-text-primary">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-text-secondary">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </PageContainer>
      </SectionContainer>

      {/* Principles */}
      <SectionContainer id="principles" className="scroll-mt-20">
        <PageContainer className="space-y-8">
          <SectionHeading
            eyebrow="Our Principles"
            title="Values That Shape the Atlas"
            description="Practical standards applied across design, curation, and future engineering."
          />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {PRINCIPLES.map(({ icon: Icon, title, description }) => (
              <div
                key={title}
                className="rounded-xl border border-border bg-surface-card p-5 shadow-subtle"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-primary-soft text-accent-cyan">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 font-display text-base font-semibold text-text-primary">
                  {title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-text-secondary">
                  {description}
                </p>
              </div>
            ))}
          </div>
        </PageContainer>
      </SectionContainer>

      {/* Future Direction */}
      <SectionContainer className="border-t border-border-subtle bg-bg-secondary/45">
        <PageContainer>
          <div className="max-w-3xl space-y-4">
            <Badge variant="gold" icon={<Sparkles className="h-3 w-3" />}>
              Future Direction
            </Badge>
            <h2 className="text-[length:var(--oa-text-h2)] font-bold text-text-primary">
              Built in careful phases — never rushed.
            </h2>
            <p className="text-sm leading-relaxed text-text-secondary sm:text-base">
              Planned upcoming milestones include verified PostgreSQL-backed
              directory listings, full search and comparison tools, optional
              user accounts for cross-device bookmarks and collections, moderated
              submissions, and a Capacitor Android application sharing this same
              responsive General interface.
            </p>
            <p className="text-xs text-text-muted">
              Note: Contact details, legal privacy policy, and terms of service
              remain explicit placeholders until official publication details
              are confirmed.
            </p>
          </div>
        </PageContainer>
      </SectionContainer>

      <PageCta
        eyebrow="Start Exploring"
        title="Ready to map your next world?"
        description="Jump straight into the Explore hub or browse all twenty-two General categories."
        primaryLabel="Open Explore"
        primaryHref="/explore"
        secondaryLabel="Browse Categories"
        secondaryHref="/categories"
      />
    </>
  );
}
