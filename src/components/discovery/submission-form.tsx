"use client";

import { AlertCircle, CheckCircle2, Info, RotateCcw, ShieldCheck } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { submitCatalogSuggestionAction } from "@/app/(general)/community-actions";
import { OutlineButton, PrimaryButton } from "@/components/ui/button";
import { Select, Textarea, TextInput } from "@/components/ui/input";
import { MOTION_DURATION, MOTION_EASE } from "@/lib/motion/config";
import {
  SUBMISSION_CATEGORIES,
  SUBMISSION_PLATFORM_TYPES,
  submissionSchema,
  type SubmissionFormValues,
} from "@/lib/validation/submission";

type FieldErrors = Partial<Record<keyof SubmissionFormValues, string>>;

interface FormValues {
  submissionKind: "NEW_ENTRY" | "CORRECTION" | "MISSING_METADATA" | "BROKEN_LINK";
  contentType: "ANIME" | "MANGA" | "NOVEL" | "GAME";
  name: string;
  officialUrl: string;
  category: string;
  platformType: string;
  description: string;
  additionalInfo: string;
}

const INITIAL_VALUES: FormValues = {
  submissionKind: "NEW_ENTRY",
  contentType: "ANIME",
  name: "",
  officialUrl: "",
  category: SUBMISSION_CATEGORIES[0],
  platformType: SUBMISSION_PLATFORM_TYPES[0],
  description: "",
  additionalInfo: "",
};

/**
 * Dual-mode community submission form:
 * - When PostgreSQL + auth are live and user is signed in: persists to
 *   `catalog_submissions` with `status = 'PENDING'` for moderation review.
 * - When PostgreSQL is unconfigured: clearly labeled local validation preview.
 */
export function SubmissionForm({
  isLiveDatabase = false,
  isAuthenticated = false,
}: {
  isLiveDatabase?: boolean;
  isAuthenticated?: boolean;
} = {}) {
  const [values, setValues] = useState<FormValues>(INITIAL_VALUES);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedMessage, setSubmittedMessage] = useState<string | null>(null);
  const [previewPayload, setPreviewPayload] =
    useState<SubmissionFormValues | null>(null);

  const update = <K extends keyof FormValues>(key: K, value: FormValues[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
    setFormError(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setFormError(null);
    setSubmittedMessage(null);
    setPreviewPayload(null);

    if (isLiveDatabase && isAuthenticated) {
      try {
        const res = await submitCatalogSuggestionAction({
          submissionKind: values.submissionKind,
          proposedTitle: values.name,
          contentType: values.contentType,
          officialUrl: values.officialUrl.trim() || null,
          categoryName: values.category,
          platformType: values.platformType,
          description: values.description,
          additionalInfo: values.additionalInfo.trim() || null,
        });
        if (!res.ok) {
          setFormError(res.error);
          return;
        }
        setSubmittedMessage(res.message);
        setValues(INITIAL_VALUES);
      } finally {
        setSubmitting(false);
      }
      return;
    }

    // Honest local validation preview when database is absent or visitor is signed out
    const parsed = submissionSchema.safeParse({
      name: values.name,
      officialUrl: values.officialUrl,
      category: values.category,
      platformType: values.platformType,
      description: values.description,
      additionalInfo: values.additionalInfo.trim() || undefined,
    });

    setSubmitting(false);
    if (!parsed.success) {
      const fieldErrors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0] as keyof SubmissionFormValues | undefined;
        if (field && !fieldErrors[field]) fieldErrors[field] = issue.message;
      }
      setErrors(fieldErrors);
      setFormError("Please review the highlighted fields before continuing.");
      return;
    }

    setErrors({});
    setPreviewPayload(parsed.data);
  };

  const handleReset = () => {
    setValues(INITIAL_VALUES);
    setErrors({});
    setFormError(null);
    setSubmittedMessage(null);
    setPreviewPayload(null);
  };

  return (
    <div className="space-y-6">
      {!isLiveDatabase ? (
        <div
          role="note"
          className="flex items-start gap-3 rounded-xl border border-accent-gold/35 bg-accent-gold-soft p-4 text-xs leading-relaxed text-text-secondary sm:text-sm"
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent-gold" aria-hidden="true" />
          <p>
            <strong className="font-semibold text-text-primary">
              Preview Mode — DATABASE_URL Not Configured.
            </strong>{" "}
            Validation runs in your browser only. Nothing is saved until PostgreSQL
            and authentication are connected.
          </p>
        </div>
      ) : !isAuthenticated ? (
        <div
          role="note"
          className="flex flex-col items-start justify-between gap-3 rounded-xl border border-accent-cyan/35 bg-accent-cyan-soft/40 p-4 text-xs text-text-secondary sm:flex-row sm:items-center sm:text-sm"
        >
          <p>
            <strong className="font-semibold text-text-primary">Sign in required to submit.</strong>{" "}
            You can validate fields locally, or sign in to persist your suggestion
            to our moderation queue.
          </p>
          <Link
            href="/login?next=/submit"
            className="inline-flex h-10 shrink-0 items-center justify-center rounded-md bg-brand-primary px-4 text-xs font-medium text-text-on-brand hover:bg-brand-primary-hover"
          >
            Sign in
          </Link>
        </div>
      ) : null}

      <form
        noValidate
        onSubmit={handleSubmit}
        className="space-y-5 rounded-2xl border border-border bg-surface-card p-6 shadow-subtle sm:p-8"
      >
        <AnimatePresence>
          {formError && (
            <motion.div
              role="alert"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: MOTION_DURATION.micro, ease: MOTION_EASE.standard }}
              className="flex items-start gap-2.5 rounded-lg border border-status-error/35 bg-status-error-soft p-3.5 text-xs text-status-error sm:text-sm"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{formError}</span>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="grid gap-5 md:grid-cols-2">
          <Select
            label="Submission type"
            value={values.submissionKind}
            onChange={(e) =>
              update("submissionKind", e.target.value as FormValues["submissionKind"])
            }
            options={[
              { value: "NEW_ENTRY", label: "Suggest a new destination" },
              { value: "CORRECTION", label: "Correction to an existing entry" },
              { value: "MISSING_METADATA", label: "Missing metadata / tags" },
              { value: "BROKEN_LINK", label: "Report a broken external link" },
            ]}
          />
          <Select
            label="Entertainment medium"
            value={values.contentType}
            onChange={(e) =>
              update("contentType", e.target.value as FormValues["contentType"])
            }
            options={[
              { value: "ANIME", label: "Anime" },
              { value: "MANGA", label: "Manga / Manhwa / Manhua" },
              { value: "NOVEL", label: "Light / Web Novel" },
              { value: "GAME", label: "Game / Gaming Platform" },
            ]}
          />
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <TextInput
            label="Website or platform name"
            required
            placeholder="e.g., Official Publisher Portal"
            value={values.name}
            onChange={(e) => update("name", e.target.value)}
            error={errors.name}
          />
          <TextInput
            label="Official URL"
            type="url"
            required={values.submissionKind === "NEW_ENTRY"}
            placeholder="https://example.com"
            helperText="HTTPS official destinations only. No login/paywall bypass sites."
            value={values.officialUrl}
            onChange={(e) => update("officialUrl", e.target.value)}
            error={errors.officialUrl}
          />
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <Select
            label="Category (General / SFW)"
            required
            value={values.category}
            onChange={(e) => update("category", e.target.value)}
            error={errors.category}
            options={SUBMISSION_CATEGORIES.map((c) => ({ value: c, label: c }))}
          />
          <Select
            label="Platform type"
            required
            value={values.platformType}
            onChange={(e) => update("platformType", e.target.value)}
            error={errors.platformType}
            options={SUBMISSION_PLATFORM_TYPES.map((p) => ({ value: p, label: p }))}
          />
        </div>

        <Textarea
          label="Description or correction details"
          required
          rows={4}
          placeholder="Describe what users can legitimately discover on this platform, or explain the correction..."
          value={values.description}
          onChange={(e) => update("description", e.target.value)}
          error={errors.description}
        />

        <Textarea
          label="Additional information (optional)"
          rows={3}
          placeholder="Supported languages, devices, or pricing model notes (avoid personal data)."
          value={values.additionalInfo}
          onChange={(e) => update("additionalInfo", e.target.value)}
          error={errors.additionalInfo}
        />

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-5">
          <p className="inline-flex items-center gap-1.5 text-xs text-text-muted">
            <ShieldCheck className="h-4 w-4 text-accent-mint" aria-hidden="true" />
            All submissions undergo human SFW moderation. Nothing publishes automatically.
          </p>

          <div className="flex w-full flex-col-reverse gap-2.5 sm:w-auto sm:flex-row">
            <OutlineButton
              type="button"
              onClick={handleReset}
              leftIcon={<RotateCcw className="h-4 w-4" />}
            >
              Reset
            </OutlineButton>
            <PrimaryButton type="submit" isLoading={submitting}>
              {isLiveDatabase && isAuthenticated
                ? "Submit for Moderation"
                : "Validate Preview (Not Sent)"}
            </PrimaryButton>
          </div>
        </div>
      </form>

      {submittedMessage && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-2xl border border-accent-mint/35 bg-accent-mint-soft p-6 text-sm text-text-primary"
        >
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-accent-mint" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-semibold">Queued for Moderation</p>
            <p className="text-xs text-text-secondary">{submittedMessage}</p>
            <Link href="/account" className="inline-block pt-1 text-xs font-medium text-accent-cyan hover:underline">
              Track status in your Account →
            </Link>
          </div>
        </div>
      )}

      {previewPayload && (
        <div
          role="status"
          className="space-y-2 rounded-2xl border border-accent-mint/35 bg-accent-mint-soft p-6 text-xs text-text-secondary"
        >
          <p className="font-semibold text-text-primary">
            Client-Side Validation Passed — Not Submitted
          </p>
          <p>
            Your input matches the submission schema for{" "}
            <strong className="text-text-primary">{previewPayload.name}</strong> (
            {previewPayload.category}). No record was saved over the network.
          </p>
        </div>
      )}
    </div>
  );
}
