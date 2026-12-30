"use client";

import {
  BookOpen,
  Compass,
  Gamepad2,
  Library,
  Sparkles,
  Tv,
} from "lucide-react";
import { useState } from "react";
import {
  PageContainer,
  SectionContainer,
} from "@/components/layout/containers";
import { Breadcrumbs } from "@/components/navigation/breadcrumbs";
import { ThemeToggle } from "@/components/navigation/theme-toggle";
import {
  Badge,
  Card,
  CategoryCard,
  Checkbox,
  CollectionCard,
  DestructiveButton,
  Dialog,
  DiscoveryCard,
  Divider,
  ElevatedCard,
  EmptyState,
  ErrorState,
  ExpandablePanel,
  FeaturedCard,
  GameCard,
  GhostButton,
  GlassCard,
  IconButton,
  InteractiveCard,
  LoadingState,
  OutlineButton,
  Panel,
  PlatformCard,
  Popover,
  PrimaryButton,
  Radio,
  SearchInput,
  SecondaryButton,
  SectionHeading,
  Select,
  Skeleton,
  StatusBadge,
  Switch,
  Tabs,
  Textarea,
  TextInput,
  Tooltip,
  useToast,
} from "@/components/ui";

const COLOR_SWATCHES = [
  { name: "Main Background", token: "--oa-bg-main", hex: "#0B1020", lightHex: "#F7F8FC", className: "bg-bg-main" },
  { name: "Secondary Background", token: "--oa-bg-secondary", hex: "#10182B", lightHex: "#EEF0F8", className: "bg-bg-secondary" },
  { name: "Card Surface", token: "--oa-surface-card", hex: "#151E35", lightHex: "#FFFFFF", className: "bg-surface-card" },
  { name: "Elevated Surface", token: "--oa-surface-elevated", hex: "#1C2945", lightHex: "#F0F2FA", className: "bg-surface-elevated" },
  { name: "Primary Brand", token: "--oa-brand-primary", hex: "#635BFF", lightHex: "#5148E5", className: "bg-brand-primary" },
  { name: "Secondary Brand", token: "--oa-brand-secondary", hex: "#A855F7", lightHex: "#9333EA", className: "bg-brand-secondary" },
  { name: "Accent Cyan", token: "--oa-accent-cyan", hex: "#22D3EE", lightHex: "#0891B2", className: "bg-accent-cyan" },
  { name: "Discovery Mint", token: "--oa-accent-mint", hex: "#34D399", lightHex: "#059669", className: "bg-accent-mint" },
  { name: "Premium Gold", token: "--oa-accent-gold", hex: "#F5C451", lightHex: "#B45309", className: "bg-accent-gold" },
  { name: "Status Error", token: "--oa-status-error", hex: "#FB7185", lightHex: "#E11D48", className: "bg-status-error" },
] as const;

export function DesignSystemShowcase() {
  const { push } = useToast();
  const [searchValue, setSearchValue] = useState("");
  const [switchEnabled, setSwitchEnabled] = useState(true);
  const [selectedRadio, setSelectedRadio] = useState("anime");
  const [dialogOpen, setDialogOpen] = useState(false);

  return (
    <div id="shell">
      {/* Compact Phase 1 Hero Banner (NOT the full Phase 2 homepage) */}
      <div className="oa-gradient-cosmic border-b border-border-subtle">
        <PageContainer className="py-12 sm:py-16">
          <Breadcrumbs
            items={[
              { label: "OtakuAtlas", href: "/" },
              { label: "Phase 1" },
              { label: "Design System & Shell" },
            ]}
          />

          <div className="mt-6 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="cyan" icon={<Sparkles className="h-3 w-3" />}>
                  Phase 1 · Design System
                </Badge>
                <StatusBadge status="beta" label="General · SFW" />
              </div>

              <h1 className="text-[length:var(--oa-text-display)] leading-[1.08] font-bold tracking-tight text-text-primary">
                Discover your{" "}
                <span className="oa-text-gradient-brand">next world.</span>
              </h1>

              <p className="max-w-xl text-sm leading-relaxed text-text-secondary sm:text-base">
                Official OtakuAtlas visual tokens, typography hierarchy,
                dark/light theme engine, reusable UI primitives, and responsive
                application shell. Full homepage and directory pages arrive in
                later phases.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <ThemeToggle compact={false} />
              <PrimaryButton onClick={() => setDialogOpen(true)}>
                Open Dialog
              </PrimaryButton>
              <OutlineButton
                onClick={() =>
                  push({
                    title: "OtakuAtlas Toast Active",
                    description:
                      "Theme-aware notification region with live ARIA status.",
                    variant: "success",
                  })
                }
              >
                Trigger Toast
              </OutlineButton>
            </div>
          </div>
        </PageContainer>
      </div>

      {/* Tokens & Gradients */}
      <SectionContainer id="tokens">
        <PageContainer className="space-y-8">
          <SectionHeading
            eyebrow="Official Palette"
            title="Colors, Gradients & Typography"
            description="Centralized CSS custom properties drive both Dark (default) and Light themes with zero hardcoded hex values inside components."
          />

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="oa-gradient-brand flex min-h-[112px] flex-col justify-end rounded-xl p-5 text-white shadow-card">
              <span className="font-mono text-[11px] tracking-[0.14em] uppercase opacity-90">
                Primary Brand Gradient
              </span>
              <span className="font-display text-lg font-semibold">
                Indigo → Violet → Cyan
              </span>
            </div>
            <div className="oa-gradient-cosmic flex min-h-[112px] flex-col justify-end rounded-xl border border-border-strong/70 p-5 shadow-card">
              <span className="font-mono text-[11px] tracking-[0.14em] text-text-secondary uppercase">
                Cosmic Background Gradient
              </span>
              <span className="font-display text-lg font-semibold text-text-primary">
                Deep Indigo Atmosphere
              </span>
            </div>
            <div className="oa-gradient-card flex min-h-[112px] flex-col justify-end rounded-xl border border-border-strong/70 p-5 shadow-card sm:col-span-2 lg:col-span-1">
              <span className="font-mono text-[11px] tracking-[0.14em] text-text-muted uppercase">
                Card Gradient
              </span>
              <span className="font-display text-lg font-semibold text-text-primary">
                Layered Surface Elevation
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
            {COLOR_SWATCHES.map((swatch) => (
              <Card key={swatch.token} padded={false} className="overflow-hidden">
                <div
                  className={`h-14 w-full border-b border-border-subtle ${swatch.className}`}
                />
                <div className="space-y-0.5 p-3">
                  <p className="truncate text-xs font-medium text-text-primary">
                    {swatch.name}
                  </p>
                  <p className="truncate font-mono text-[10px] text-text-muted">
                    {swatch.hex} / {swatch.lightHex}
                  </p>
                </div>
              </Card>
            ))}
          </div>

          <Panel className="space-y-4">
            <p className="font-mono text-[11px] tracking-[0.14em] text-accent-cyan uppercase">
              Typography Scale — Space Grotesk · Plus Jakarta Sans · JetBrains Mono
            </p>
            <div className="space-y-2.5">
              <p className="font-display text-[length:var(--oa-text-h1)] leading-tight font-bold text-text-primary">
                Display Heading — Atlas Worlds
              </p>
              <p className="font-display text-[length:var(--oa-text-h2)] font-semibold text-text-primary">
                Section Heading — Curated Discovery
              </p>
              <p className="max-w-2xl text-[15px] text-text-secondary">
                Body text in Plus Jakarta Sans balances futuristic character with
                high legibility across desktop monitors, tablets, and Capacitor
                Android WebViews.
              </p>
              <p className="oa-tabular font-mono text-xs text-text-muted">
                META · 4.8 / 5.0 · GENERAL · 2026-12-30 · CMD+K
              </p>
            </div>
          </Panel>
        </PageContainer>
      </SectionContainer>

      <PageContainer>
        <Divider label="UI Primitives" />
      </PageContainer>

      {/* Buttons, Inputs & Feedback */}
      <SectionContainer id="components">
        <PageContainer className="space-y-10">
          <SectionHeading
            eyebrow="Component Library"
            title="Buttons, Inputs, Surfaces & Feedback"
            description="Strictly typed, keyboard-accessible primitives adapted to OtakuAtlas tokens and ready for reuse across every upcoming phase."
          />

          <Tabs
            items={[
              {
                id: "controls",
                label: "Buttons & Badges",
                content: (
                  <Card className="space-y-6">
                    <div className="flex flex-wrap items-center gap-3">
                      <PrimaryButton>Primary</PrimaryButton>
                      <SecondaryButton>Secondary</SecondaryButton>
                      <OutlineButton>Outline</OutlineButton>
                      <GhostButton>Ghost</GhostButton>
                      <DestructiveButton>Destructive</DestructiveButton>
                      <PrimaryButton isLoading>Loading</PrimaryButton>
                      <Tooltip content="Explore worlds">
                        <IconButton
                          label="Explore worlds"
                          variant="secondary"
                          icon={<Compass className="h-4 w-4" />}
                        />
                      </Tooltip>
                    </div>
                    <Divider />
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="brand">Brand</Badge>
                      <Badge variant="violet">Atmosphere</Badge>
                      <Badge variant="cyan">Interactive</Badge>
                      <Badge variant="mint">Discovery</Badge>
                      <Badge variant="gold">Premium</Badge>
                      <StatusBadge status="verified" />
                      <StatusBadge status="online" />
                      <StatusBadge status="pending" />
                      <StatusBadge status="offline" />
                    </div>
                  </Card>
                ),
              },
              {
                id: "inputs",
                label: "Form Controls",
                content: (
                  <Card className="grid gap-5 md:grid-cols-2">
                    <SearchInput
                      label="Search Input"
                      value={searchValue}
                      onChange={(e) => setSearchValue(e.target.value)}
                      onClear={() => setSearchValue("")}
                      helperText="Clears instantly with keyboard or touch."
                    />
                    <TextInput
                      label="Platform Name"
                      placeholder="e.g., Official Publisher Portal"
                      required
                    />
                    <Select
                      label="Primary Category"
                      defaultValue="anime"
                      options={[
                        { value: "anime", label: "Anime" },
                        { value: "manga", label: "Manga" },
                        { value: "novels", label: "Novels" },
                        { value: "games", label: "Games" },
                      ]}
                    />
                    <TextInput
                      label="Error State Example"
                      defaultValue="javascript:alert(1)"
                      error="Only safe http:// or https:// external URLs are accepted."
                    />
                    <Textarea
                      label="Short Summary"
                      placeholder="Describe why this legitimate platform belongs in the directory..."
                      wrapperClassName="md:col-span-2"
                    />
                    <div className="space-y-3">
                      <Checkbox
                        label="General (SFW) Verified"
                        description="Suitable for the OtakuAtlas General edition."
                        defaultChecked
                      />
                      <Switch
                        label="Reduced Glow Mode"
                        description="Example accessible toggle switch."
                        checked={switchEnabled}
                        onCheckedChange={setSwitchEnabled}
                      />
                    </div>
                    <div className="space-y-2.5">
                      <Radio
                        name="specimen-cat"
                        value="anime"
                        label="Anime Platforms"
                        checked={selectedRadio === "anime"}
                        onChange={() => setSelectedRadio("anime")}
                      />
                      <Radio
                        name="specimen-cat"
                        value="manga"
                        label="Manga Publishers"
                        checked={selectedRadio === "manga"}
                        onChange={() => setSelectedRadio("manga")}
                      />
                    </div>
                  </Card>
                ),
              },
              {
                id: "states",
                label: "Surfaces & States",
                content: (
                  <div className="space-y-5">
                    <div className="grid gap-4 md:grid-cols-3">
                      <GlassCard>
                        <h3 className="font-display text-sm font-semibold text-text-primary">
                          GlassCard
                        </h3>
                        <p className="mt-1 text-xs text-text-secondary">
                          Translucent backdrop surface for floating panels and
                          headers.
                        </p>
                      </GlassCard>
                      <ElevatedCard>
                        <h3 className="font-display text-sm font-semibold text-text-primary">
                          ElevatedCard
                        </h3>
                        <p className="mt-1 text-xs text-text-secondary">
                          Uses the official card gradient for emphasis.
                        </p>
                      </ElevatedCard>
                      <InteractiveCard>
                        <h3 className="font-display text-sm font-semibold text-text-primary">
                          InteractiveCard
                        </h3>
                        <p className="mt-1 text-xs text-text-secondary">
                          Subtle lift and controlled indigo glow on hover.
                        </p>
                      </InteractiveCard>
                    </div>
                    <div className="grid gap-4 md:grid-cols-3">
                      <LoadingState
                        title="Syncing specimens"
                        description="Accessible status live-region spinner."
                      />
                      <EmptyState
                        title="No bookmarks yet"
                        description="Optional accounts arrive in Phase 7."
                        action={
                          <Popover
                            trigger={(props) => (
                              <SecondaryButton
                                size="sm"
                                aria-expanded={props["aria-expanded"]}
                                onClick={props.toggle}
                              >
                                Learn More
                              </SecondaryButton>
                            )}
                          >
                            <p className="text-xs leading-relaxed text-text-secondary">
                              Popover foundation closes cleanly with Escape or
                              outside click.
                            </p>
                          </Popover>
                        }
                      />
                      <ErrorState
                        title="Connection unavailable"
                        description="Reusable error presentation for future API states."
                      />
                    </div>
                    <Card className="space-y-3">
                      <Skeleton className="h-4 w-44" />
                      <Skeleton className="h-3 w-full" />
                      <Skeleton className="h-3 w-4/5" />
                    </Card>
                  </div>
                ),
              },
            ]}
          />

          <ExpandablePanel title="Architecture Note — Why this page is not the final homepage">
            Phase 1 implements the official design tokens, dark/light theme
            engine, reusable UI primitives, and global application shell. The
            complete homepage sections, rich editorial catalog, search backend,
            and Capacitor Android project belong to later roadmap phases.
          </ExpandablePanel>
        </PageContainer>
      </SectionContainer>

      <PageContainer>
        <Divider label="Discovery Foundations" />
      </PageContainer>

      {/* Discovery Card Foundations (Specimen Only) */}
      <SectionContainer>
        <PageContainer className="space-y-8">
          <SectionHeading
            eyebrow="Card Specimens"
            title="Discovery Card Foundations"
            description="Placeholder component specimens verifying layout, wrapping, badges, and theme adaptation — not live catalog listings."
          />

          <FeaturedCard
            eyebrow="FeaturedCard Foundation"
            title="A cohesive stage for future discovery spotlights"
            description="Built with the official cosmic gradient, brand top hairline, gold highlight badge, and responsive layout ready for Phase 2–3."
            action={
              <PrimaryButton onClick={() => setDialogOpen(true)}>
                Inspect Modal
              </PrimaryButton>
            }
          />

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <CategoryCard
              name="Anime"
              description="Licensed streaming directories and reference databases."
              countLabel="Specimen"
              icon={<Tv className="h-5 w-5" />}
            />
            <CategoryCard
              name="Manga"
              description="Official digital readers and publisher catalogs."
              countLabel="Specimen"
              icon={<BookOpen className="h-5 w-5" />}
            />
            <CategoryCard
              name="Novels"
              description="Legitimate light novel and web fiction storefronts."
              countLabel="Specimen"
              icon={<Library className="h-5 w-5" />}
            />
            <CategoryCard
              name="Games"
              description="Anime-inspired titles, studios, and community hubs."
              countLabel="Specimen"
              icon={<Gamepad2 className="h-5 w-5" />}
            />
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <DiscoveryCard
              title="Example Platform"
              category="DiscoveryCard"
              summary="Reusable listing card foundation validating typography, safe external link handling, status dots, and metadata rows."
              rating={4.8}
              tags={["Official", "Catalog", "Global"]}
              status="verified"
            />
            <PlatformCard
              name="Sample Service"
              type="PlatformCard Specimen"
              regions="Multi-region"
              pricingModel="Free / Paid"
              status="online"
            />
            <GameCard
              title="Sample Title"
              genre="Action RPG"
              platforms={["PC", "Console", "Mobile"]}
              rating={4.6}
            />
            <CollectionCard
              title="Starter Atlas List"
              curator="OtakuAtlas Editorial"
              itemCount={12}
              description="Specimen CollectionCard ready for curated General discovery bundles."
            />
          </div>
        </PageContainer>
      </SectionContainer>

      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title="OtakuAtlas Dialog Foundation"
        description="Accessible modal with Escape dismissal, scroll lock, and semantic ARIA roles."
        footer={
          <>
            <GhostButton onClick={() => setDialogOpen(false)}>Close</GhostButton>
            <PrimaryButton
              onClick={() => {
                setDialogOpen(false);
                push({
                  title: "Confirmed",
                  description: "Dialog interaction verified cleanly.",
                  variant: "success",
                });
              }}
            >
              Confirm
            </PrimaryButton>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-text-secondary">
          Try pressing <kbd className="rounded border border-border px-1.5 py-0.5 font-mono text-xs text-text-primary">Esc</kbd>, clicking outside this panel, or toggling Dark / Light / System mode from the header to inspect live token updates.
        </p>
      </Dialog>
    </div>
  );
}
