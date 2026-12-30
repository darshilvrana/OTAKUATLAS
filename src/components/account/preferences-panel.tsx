"use client";

import { RotateCcw, Save, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  clearUserPreferencesAction,
  saveUserPreferencesAction,
} from "@/app/(general)/account/preferences-actions";
import type { ContentType } from "@/db/schema/enums";
import { OutlineButton, PrimaryButton } from "@/components/ui/button";
import { Checkbox, Switch } from "@/components/ui/input";
import { Card } from "@/components/ui/surface";
import { useToast } from "@/components/ui/toast";

export interface PreferenceOption {
  id: string;
  name: string;
}

export interface PreferencesPanelProps {
  initialPreferences: {
    personalizationEnabled: boolean;
    preferredContentTypes: ContentType[];
    preferredCategoryIds: string[];
    preferredGenreIds: string[];
    preferredTagIds: string[];
    preferredPlatformIds: string[];
  };
  options: {
    categories: PreferenceOption[];
    genres: PreferenceOption[];
    tags: PreferenceOption[];
    platforms: PreferenceOption[];
  };
}

const CONTENT_TYPE_OPTIONS: Array<{ value: ContentType; label: string }> = [
  { value: "ANIME", label: "Anime" },
  { value: "MANGA", label: "Manga / Manhwa" },
  { value: "NOVEL", label: "Light & Web Novels" },
  { value: "GAME", label: "Games" },
];

function toggleValue<T extends string>(list: T[], val: T): T[] {
  return list.includes(val) ? list.filter((item) => item !== val) : [...list, val];
}

export function PreferencesPanel({
  initialPreferences,
  options,
}: PreferencesPanelProps) {
  const router = useRouter();
  const { push } = useToast();

  const [enabled, setEnabled] = useState(initialPreferences.personalizationEnabled);
  const [contentTypes, setContentTypes] = useState<ContentType[]>(
    initialPreferences.preferredContentTypes,
  );
  const [categoryIds, setCategoryIds] = useState(initialPreferences.preferredCategoryIds);
  const [genreIds, setGenreIds] = useState(initialPreferences.preferredGenreIds);
  const [tagIds, setTagIds] = useState(initialPreferences.preferredTagIds);
  const [platformIds, setPlatformIds] = useState(initialPreferences.preferredPlatformIds);
  const [saving, setSaving] = useState(false);

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await saveUserPreferencesAction({
        personalizationEnabled: enabled,
        preferredContentTypes: contentTypes,
        preferredCategoryIds: categoryIds,
        preferredGenreIds: genreIds,
        preferredTagIds: tagIds,
        preferredPlatformIds: platformIds,
      });
      if (!res.ok) {
        push({ title: "Save failed", description: res.error, variant: "error" });
        return;
      }
      push({ title: "Preferences saved", description: res.message, variant: "success" });
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleClear() {
    setSaving(true);
    try {
      const res = await clearUserPreferencesAction();
      if (!res.ok) {
        push({ title: "Clear failed", description: res.error, variant: "error" });
        return;
      }
      setEnabled(true);
      setContentTypes([]);
      setCategoryIds([]);
      setGenreIds([]);
      setTagIds([]);
      setPlatformIds([]);
      push({ title: "Cleared", description: res.message, variant: "info" });
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="p-6">
      <form onSubmit={handleSave} className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-text-primary">
              <Sparkles className="h-4 w-4 text-accent-cyan" aria-hidden="true" />
              Discovery Preferences
            </h2>
            <p className="text-xs leading-relaxed text-text-secondary">
              Choose explicit interests for deterministic recommendations. No hidden
              profiling, sensitive inference, or external AI services are used.
            </p>
          </div>
        </div>

        <div className="rounded-lg border border-border-subtle bg-bg-secondary p-4">
          <Switch
            label="Enable personalized recommendations"
            description="When disabled, the homepage shows general editorial picks and recent additions only."
            checked={enabled}
            onCheckedChange={setEnabled}
          />
        </div>

        <div className="space-y-2.5">
          <p className="text-xs font-semibold text-text-secondary">Preferred mediums</p>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {CONTENT_TYPE_OPTIONS.map((opt) => (
              <div
                key={opt.value}
                className="rounded-md border border-border-subtle bg-bg-secondary px-3 py-2.5"
              >
                <Checkbox
                  label={opt.label}
                  checked={contentTypes.includes(opt.value)}
                  onChange={() => setContentTypes((prev) => toggleValue(prev, opt.value))}
                  disabled={!enabled || saving}
                />
              </div>
            ))}
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          {[
            { label: "Favourite categories", items: options.categories, state: categoryIds, setter: setCategoryIds },
            { label: "Preferred genres", items: options.genres, state: genreIds, setter: setGenreIds },
            { label: "Preferred tags", items: options.tags, state: tagIds, setter: setTagIds },
            { label: "Preferred platforms", items: options.platforms, state: platformIds, setter: setPlatformIds },
          ].map((group) => (
            <div key={group.label} className="space-y-2">
              <p className="text-xs font-semibold text-text-secondary">
                {group.label} ({group.state.length})
              </p>
              {group.items.length === 0 ? (
                <p className="rounded-md border border-dashed border-border px-3 py-3 text-xs text-text-muted">
                  No active options available in the catalog yet.
                </p>
              ) : (
                <div className="max-h-40 space-y-1.5 overflow-y-auto rounded-md border border-border-subtle bg-bg-secondary p-3">
                  {group.items.map((opt) => (
                    <Checkbox
                      key={opt.id}
                      label={opt.name}
                      checked={group.state.includes(opt.id)}
                      onChange={() => group.setter((prev) => toggleValue(prev, opt.id))}
                      disabled={!enabled || saving}
                    />
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-border-subtle pt-4">
          <PrimaryButton type="submit" isLoading={saving} leftIcon={<Save className="h-4 w-4" />}>
            Save preferences
          </PrimaryButton>
          <OutlineButton
            type="button"
            disabled={saving}
            onClick={handleClear}
            leftIcon={<RotateCcw className="h-4 w-4" />}
          >
            Clear all preferences
          </OutlineButton>
        </div>
      </form>
    </Card>
  );
}
