"use client";

import {
  Archive,
  RotateCcw,
  Save,
  Send,
  Trash2,
  Wand2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  createCatalogItemAction,
  deleteCatalogItemAction,
  transitionCatalogItemAction,
  updateCatalogItemAction,
} from "@/app/admin/actions";
import { parseDelimitedList, toSlug } from "@/lib/validation/admin";
import {
  DestructiveButton,
  OutlineButton,
  PrimaryButton,
  SecondaryButton,
} from "@/components/ui/button";
import { Badge } from "@/components/ui/feedback";
import { Checkbox, Select, Textarea, TextInput } from "@/components/ui/input";
import { Dialog } from "@/components/ui/overlay";
import { Card } from "@/components/ui/surface";
import { useToast } from "@/components/ui/toast";

export interface TaxonomyOption {
  id: string;
  name: string;
}

export interface CatalogFormInitialData {
  id?: string;
  title: string;
  slug: string;
  alternativeTitles: string[];
  shortDescription: string;
  description: string;
  contentType: "ANIME" | "MANGA" | "NOVEL" | "GAME";
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  pricingModel: "FREE" | "PAID" | "FREE_TO_PLAY" | "FREEMIUM" | "SUBSCRIPTION" | "MIXED";
  registrationRequired: "NOT_REQUIRED" | "OPTIONAL" | "REQUIRED";
  playMode: "SINGLE_PLAYER" | "MULTIPLAYER" | "BOTH" | null;
  verificationStatus: "ILLUSTRATIVE" | "PENDING" | "VERIFIED" | "NEEDS_REVIEW";
  monogram: string;
  accent: "indigo" | "violet" | "cyan" | "mint" | "gold";
  subcategory: string;
  supportedLanguages: string[];
  features: string[];
  limitations: string[];
  coverImageUrl: string | null;
  bannerImageUrl: string | null;
  primaryExternalUrl: string | null;
  officialWebsiteUrl: string | null;
  releaseDate: string | null;
  publicationDate: string | null;
  categoryIds: string[];
  tagIds: string[];
  genreIds: string[];
  platformIds: string[];
}

export interface CatalogFormProps {
  mode: "create" | "edit";
  initialData: CatalogFormInitialData;
  categories: TaxonomyOption[];
  tags: TaxonomyOption[];
  genres: TaxonomyOption[];
  platforms: TaxonomyOption[];
}

function toggleId(list: string[], id: string): string[] {
  return list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
}

export function CatalogForm({
  mode,
  initialData,
  categories,
  tags,
  genres,
  platforms,
}: CatalogFormProps) {
  const router = useRouter();
  const { push } = useToast();

  const [title, setTitle] = useState(initialData.title);
  const [slug, setSlug] = useState(initialData.slug);
  const [altTitles, setAltTitles] = useState(initialData.alternativeTitles.join(", "));
  const [shortDescription, setShortDescription] = useState(initialData.shortDescription);
  const [description, setDescription] = useState(initialData.description);
  const [contentType, setContentType] = useState(initialData.contentType);
  const [status, setStatus] = useState(initialData.status);
  const [pricingModel, setPricingModel] = useState(initialData.pricingModel);
  const [registrationRequired, setRegistrationRequired] = useState(
    initialData.registrationRequired,
  );
  const [playMode, setPlayMode] = useState<string>(initialData.playMode ?? "");
  const [verificationStatus, setVerificationStatus] = useState(
    initialData.verificationStatus,
  );
  const [monogram, setMonogram] = useState(initialData.monogram);
  const [accent, setAccent] = useState(initialData.accent);
  const [subcategory, setSubcategory] = useState(initialData.subcategory);
  const [languages, setLanguages] = useState(initialData.supportedLanguages.join(", "));
  const [features, setFeatures] = useState(initialData.features.join("\n"));
  const [limitations, setLimitations] = useState(initialData.limitations.join("\n"));
  const [coverImageUrl, setCoverImageUrl] = useState(initialData.coverImageUrl ?? "");
  const [bannerImageUrl, setBannerImageUrl] = useState(initialData.bannerImageUrl ?? "");
  const [primaryExternalUrl, setPrimaryExternalUrl] = useState(
    initialData.primaryExternalUrl ?? "",
  );
  const [officialWebsiteUrl, setOfficialWebsiteUrl] = useState(
    initialData.officialWebsiteUrl ?? "",
  );
  const [releaseDate, setReleaseDate] = useState(initialData.releaseDate ?? "");
  const [publicationDate, setPublicationDate] = useState(initialData.publicationDate ?? "");

  const [categoryIds, setCategoryIds] = useState<string[]>(initialData.categoryIds);
  const [tagIds, setTagIds] = useState<string[]>(initialData.tagIds);
  const [genreIds, setGenreIds] = useState<string[]>(initialData.genreIds);
  const [platformIds, setPlatformIds] = useState<string[]>(initialData.platformIds);

  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [confirmSlug, setConfirmSlug] = useState("");
  const [deleting, setDeleting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setFieldErrors({});
    setSaving(true);

    const payload = {
      ...(mode === "edit" && initialData.id ? { id: initialData.id } : {}),
      title,
      slug,
      alternativeTitles: parseDelimitedList(altTitles, 20),
      shortDescription,
      description,
      contentType,
      status,
      pricingModel,
      registrationRequired,
      playMode: contentType === "GAME" && playMode ? playMode : null,
      verificationStatus,
      monogram,
      accent,
      subcategory,
      supportedLanguages: parseDelimitedList(languages, 30),
      features: parseDelimitedList(features, 20),
      limitations: parseDelimitedList(limitations, 20),
      coverImageUrl: coverImageUrl.trim() || null,
      bannerImageUrl: bannerImageUrl.trim() || null,
      primaryExternalUrl: primaryExternalUrl.trim() || null,
      officialWebsiteUrl: officialWebsiteUrl.trim() || null,
      releaseDate: releaseDate || null,
      publicationDate: publicationDate || null,
      categoryIds,
      tagIds,
      genreIds,
      platformIds,
    };

    try {
      const res =
        mode === "create"
          ? await createCatalogItemAction(payload)
          : await updateCatalogItemAction(payload);

      if (!res.ok) {
        setFormError(res.error);
        if (res.fieldErrors) setFieldErrors(res.fieldErrors);
        push({ title: "Save failed", description: res.error, variant: "error" });
        return;
      }

      push({ title: mode === "create" ? "Entry created" : "Entry saved", description: res.message, variant: "success" });
      if (mode === "create") {
        router.push(`/admin/catalog/${res.data.id}`);
      } else {
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleLifecycle(transition: "publish" | "unpublish" | "archive" | "restore") {
    if (!initialData.id) return;
    setSaving(true);
    try {
      const res = await transitionCatalogItemAction({
        id: initialData.id,
        transition,
      });
      if (!res.ok) {
        push({ title: "Update failed", description: res.error, variant: "error" });
        return;
      }
      setStatus(res.data.status as CatalogFormInitialData["status"]);
      push({ title: "Status updated", description: res.message, variant: "success" });
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!initialData.id) return;
    setDeleting(true);
    try {
      const res = await deleteCatalogItemAction({
        id: initialData.id,
        confirmSlug: confirmSlug.trim(),
      });
      if (!res.ok) {
        push({ title: "Delete blocked", description: res.error, variant: "error" });
        return;
      }
      push({ title: "Entry deleted", description: res.message, variant: "info" });
      setDeleteOpen(false);
      router.push("/admin/catalog");
      router.refresh();
    } finally {
      setDeleting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="cyan">{contentType}</Badge>
            <Badge
              variant={
                status === "PUBLISHED"
                  ? "mint"
                  : status === "ARCHIVED"
                    ? "neutral"
                    : "warning"
              }
            >
              {status}
            </Badge>
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-text-primary">
            {mode === "create" ? "Create Catalog Entry" : `Edit: ${initialData.title}`}
          </h1>
        </div>

        <div className="flex flex-wrap gap-2">
          {mode === "edit" && initialData.id && (
            <>
              {status !== "PUBLISHED" && (
                <SecondaryButton
                  type="button"
                  disabled={saving}
                  leftIcon={<Send className="h-4 w-4" />}
                  onClick={() => handleLifecycle("publish")}
                >
                  Publish
                </SecondaryButton>
              )}
              {status === "ARCHIVED" ? (
                <OutlineButton
                  type="button"
                  disabled={saving}
                  leftIcon={<RotateCcw className="h-4 w-4" />}
                  onClick={() => handleLifecycle("restore")}
                >
                  Restore
                </OutlineButton>
              ) : (
                <OutlineButton
                  type="button"
                  disabled={saving}
                  leftIcon={<Archive className="h-4 w-4" />}
                  onClick={() => handleLifecycle("archive")}
                >
                  Archive
                </OutlineButton>
              )}
              <DestructiveButton
                type="button"
                disabled={saving}
                leftIcon={<Trash2 className="h-4 w-4" />}
                onClick={() => {
                  setConfirmSlug("");
                  setDeleteOpen(true);
                }}
              >
                Delete
              </DestructiveButton>
            </>
          )}
          <PrimaryButton
            type="submit"
            isLoading={saving}
            leftIcon={<Save className="h-4 w-4" />}
          >
            {mode === "create" ? "Create entry" : "Save changes"}
          </PrimaryButton>
        </div>
      </div>

      {formError && (
        <div
          role="alert"
          className="rounded-lg border border-status-error/40 bg-status-error-soft px-4 py-3 text-sm text-status-error"
        >
          {formError}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Core Fields */}
        <div className="space-y-6 lg:col-span-2">
          <Card className="space-y-4 p-5 sm:p-6">
            <h2 className="font-display text-lg font-semibold text-text-primary">
              Core Information
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <TextInput
                label="Title"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                error={fieldErrors.title?.[0]}
              />
              <TextInput
                label="Slug"
                required
                value={slug}
                onChange={(e) => setSlug(e.target.value.toLowerCase())}
                error={fieldErrors.slug?.[0]}
                rightSlot={
                  <button
                    type="button"
                    aria-label="Generate slug from title"
                    title="Generate slug from title"
                    onClick={() => setSlug(toSlug(title))}
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded text-text-muted hover:bg-surface-elevated hover:text-accent-cyan"
                  >
                    <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                }
              />
            </div>

            <TextInput
              label="Alternative titles"
              helperText="Comma- or newline-separated alternate names."
              value={altTitles}
              onChange={(e) => setAltTitles(e.target.value)}
            />

            <Textarea
              label="Short description"
              required
              rows={2}
              value={shortDescription}
              onChange={(e) => setShortDescription(e.target.value)}
              error={fieldErrors.shortDescription?.[0]}
            />

            <Textarea
              label="Full description (plain text — never rendered as raw HTML)"
              required
              rows={5}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              error={fieldErrors.description?.[0]}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <TextInput
                label="Primary external destination"
                type="url"
                placeholder="https://official-example.org"
                value={primaryExternalUrl}
                onChange={(e) => setPrimaryExternalUrl(e.target.value)}
                error={fieldErrors.primaryExternalUrl?.[0]}
              />
              <TextInput
                label="Official website URL"
                type="url"
                placeholder="https://official-example.org"
                value={officialWebsiteUrl}
                onChange={(e) => setOfficialWebsiteUrl(e.target.value)}
                error={fieldErrors.officialWebsiteUrl?.[0]}
              />
            </div>
          </Card>

          <Card className="space-y-4 p-5 sm:p-6">
            <h2 className="font-display text-lg font-semibold text-text-primary">
              Artwork & Metadata
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <TextInput
                label="Cover artwork URL"
                placeholder="/images/... or https://..."
                helperText="Validated URL only; direct binary uploads require S3 setup."
                value={coverImageUrl}
                onChange={(e) => setCoverImageUrl(e.target.value)}
                error={fieldErrors.coverImageUrl?.[0]}
              />
              <TextInput
                label="Banner artwork URL"
                placeholder="/images/... or https://..."
                value={bannerImageUrl}
                onChange={(e) => setBannerImageUrl(e.target.value)}
                error={fieldErrors.bannerImageUrl?.[0]}
              />
            </div>
            <TextInput
              label="Supported languages"
              helperText="Comma-separated (e.g. English, Japanese)."
              value={languages}
              onChange={(e) => setLanguages(e.target.value)}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Textarea
                label="Key features (one per line)"
                rows={3}
                value={features}
                onChange={(e) => setFeatures(e.target.value)}
              />
              <Textarea
                label="Known limitations (one per line)"
                rows={3}
                value={limitations}
                onChange={(e) => setLimitations(e.target.value)}
              />
            </div>
          </Card>
        </div>

        {/* Sidebar Controls */}
        <div className="space-y-6">
          <Card className="space-y-4 p-5">
            <h2 className="font-display text-base font-semibold text-text-primary">
              Type & Publishing
            </h2>
            <Select
              label="Content type"
              value={contentType}
              onChange={(e) => setContentType(e.target.value as CatalogFormInitialData["contentType"])}
              options={[
                { value: "ANIME", label: "Anime" },
                { value: "MANGA", label: "Manga / Manhwa / Manhua" },
                { value: "NOVEL", label: "Light / Web Novel" },
                { value: "GAME", label: "Game / Gaming Platform" },
              ]}
            />
            <TextInput
              label="Subcategory"
              required
              placeholder={
                contentType === "GAME"
                  ? "e.g. Action RPG"
                  : contentType === "MANGA"
                    ? "e.g. Manga Platform"
                    : contentType === "NOVEL"
                      ? "e.g. Web Novel Reader"
                      : "e.g. Anime Discovery Tool"
              }
              value={subcategory}
              onChange={(e) => setSubcategory(e.target.value)}
              error={fieldErrors.subcategory?.[0]}
            />
            <Select
              label="Publication status"
              value={status}
              onChange={(e) => setStatus(e.target.value as CatalogFormInitialData["status"])}
              options={[
                { value: "DRAFT", label: "Draft" },
                { value: "PUBLISHED", label: "Published" },
                { value: "ARCHIVED", label: "Archived" },
              ]}
            />
            <Select
              label="Verification status"
              value={verificationStatus}
              onChange={(e) =>
                setVerificationStatus(
                  e.target.value as CatalogFormInitialData["verificationStatus"],
                )
              }
              options={[
                { value: "PENDING", label: "Pending review" },
                { value: "VERIFIED", label: "Verified official" },
                { value: "NEEDS_REVIEW", label: "Needs review" },
                { value: "ILLUSTRATIVE", label: "Illustrative" },
              ]}
            />
            <Select
              label="Pricing model"
              value={pricingModel}
              onChange={(e) =>
                setPricingModel(e.target.value as CatalogFormInitialData["pricingModel"])
              }
              options={[
                { value: "FREE", label: "Free" },
                { value: "FREEMIUM", label: "Freemium" },
                { value: "FREE_TO_PLAY", label: "Free to Play" },
                { value: "SUBSCRIPTION", label: "Subscription" },
                { value: "PAID", label: "Paid" },
                { value: "MIXED", label: "Mixed" },
              ]}
            />
            <Select
              label="Registration requirement"
              value={registrationRequired}
              onChange={(e) =>
                setRegistrationRequired(
                  e.target.value as CatalogFormInitialData["registrationRequired"],
                )
              }
              options={[
                { value: "NOT_REQUIRED", label: "Not required" },
                { value: "OPTIONAL", label: "Optional" },
                { value: "REQUIRED", label: "Required" },
              ]}
            />

            {/* Type-specific metadata fields */}
            {contentType === "GAME" && (
              <Select
                label="Play mode (Game metadata)"
                value={playMode}
                onChange={(e) => setPlayMode(e.target.value)}
                options={[
                  { value: "", label: "Not specified" },
                  { value: "SINGLE_PLAYER", label: "Single-player" },
                  { value: "MULTIPLAYER", label: "Multiplayer" },
                  { value: "BOTH", label: "Single & Multiplayer" },
                ]}
              />
            )}

            {(contentType === "ANIME" || contentType === "GAME") && (
              <TextInput
                label="Release date"
                type="date"
                value={releaseDate}
                onChange={(e) => setReleaseDate(e.target.value)}
              />
            )}

            {(contentType === "MANGA" || contentType === "NOVEL") && (
              <TextInput
                label="Publication date"
                type="date"
                value={publicationDate}
                onChange={(e) => setPublicationDate(e.target.value)}
              />
            )}

            <div className="grid grid-cols-2 gap-3">
              <TextInput
                label="Monogram"
                maxLength={4}
                value={monogram}
                onChange={(e) => setMonogram(e.target.value.toUpperCase())}
              />
              <Select
                label="Accent"
                value={accent}
                onChange={(e) => setAccent(e.target.value as CatalogFormInitialData["accent"])}
                options={[
                  { value: "indigo", label: "Indigo" },
                  { value: "violet", label: "Violet" },
                  { value: "cyan", label: "Cyan" },
                  { value: "mint", label: "Mint" },
                  { value: "gold", label: "Gold" },
                ]}
              />
            </div>
          </Card>

          {/* Taxonomy Checkboxes */}
          <Card className="space-y-4 p-5">
            <h2 className="font-display text-base font-semibold text-text-primary">
              Taxonomy Links
            </h2>
            {[
              { label: "Categories", options: categories, value: categoryIds, set: setCategoryIds },
              { label: "Platforms", options: platforms, value: platformIds, set: setPlatformIds },
              { label: "Genres", options: genres, value: genreIds, set: setGenreIds },
              { label: "Tags", options: tags, value: tagIds, set: setTagIds },
            ].map((group) => (
              <div key={group.label} className="space-y-2">
                <p className="text-xs font-medium text-text-secondary">
                  {group.label} ({group.value.length})
                </p>
                {group.options.length === 0 ? (
                  <p className="text-xs text-text-muted">None created yet.</p>
                ) : (
                  <div className="max-h-36 space-y-1.5 overflow-y-auto rounded-md border border-border-subtle bg-bg-secondary p-2.5">
                    {group.options.map((opt) => (
                      <Checkbox
                        key={opt.id}
                        label={opt.name}
                        checked={group.value.includes(opt.id)}
                        onChange={() => group.set((prev) => toggleId(prev, opt.id))}
                      />
                    ))}
                  </div>
                )}
              </div>
            ))}
          </Card>
        </div>
      </div>

      {/* Slug-confirmed permanent delete safeguard */}
      <Dialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Permanently delete catalog entry"
        description="This removes the entry, its taxonomy links, collection links, and editorial placements. Type the exact slug to confirm."
        size="sm"
        footer={
          <>
            <OutlineButton onClick={() => setDeleteOpen(false)} disabled={deleting}>
              Cancel
            </OutlineButton>
            <DestructiveButton
              isLoading={deleting}
              disabled={confirmSlug.trim() !== initialData.slug}
              onClick={handleDelete}
            >
              Delete permanently
            </DestructiveButton>
          </>
        }
      >
        <div className="space-y-3">
          <p className="text-xs text-text-secondary">
            Type <code className="font-mono font-semibold text-text-primary">{initialData.slug}</code>{" "}
            below to unlock permanent deletion:
          </p>
          <TextInput
            label="Confirm slug"
            placeholder={initialData.slug}
            value={confirmSlug}
            onChange={(e) => setConfirmSlug(e.target.value)}
          />
        </div>
      </Dialog>
    </form>
  );
}
