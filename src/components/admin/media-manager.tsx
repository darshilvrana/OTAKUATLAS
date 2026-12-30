"use client";

import { AlertTriangle, CheckCircle2, Image as ImageIcon, ShieldCheck } from "lucide-react";
import { useState, type FormEvent } from "react";
import {
  ALLOWED_UPLOAD_IMAGE_MIME_TYPES,
  MAX_IMAGE_UPLOAD_BYTES,
  validateSafeImageUrl,
} from "@/lib/storage/media-storage";
import { PrimaryButton } from "@/components/ui/button";
import { Badge } from "@/components/ui/feedback";
import { TextInput } from "@/components/ui/input";
import { Card } from "@/components/ui/surface";

export function MediaManager({ storageConfigured }: { storageConfigured: boolean }) {
  const [urlInput, setUrlInput] = useState("/images/hero-atlas.jpg");
  const [validationResult, setValidationResult] = useState<
    null | { ok: true; value: string | null } | { ok: false; error: string }
  >(null);

  function handleValidate(e: FormEvent) {
    e.preventDefault();
    setValidationResult(validateSafeImageUrl(urlInput));
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={storageConfigured ? "mint" : "warning"}>
            {storageConfigured ? "Object Storage Connected" : "Safe URL Mode Only"}
          </Badge>
          <Badge variant="cyan" icon={<ShieldCheck className="h-3.5 w-3.5" />}>
            No Ephemeral Disk Uploads
          </Badge>
        </div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
          Media Management
        </h1>
        <p className="text-sm text-text-secondary">
          Validate artwork URLs safely before assigning them to catalog entries
          or collections.
        </p>
      </div>

      {!storageConfigured && (
        <Card className="flex items-start gap-3 border-status-warning/40 bg-status-warning-soft/50 p-5">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-status-warning" aria-hidden="true" />
          <div className="space-y-1 text-xs leading-relaxed text-text-primary">
            <p className="font-semibold">Binary object storage is not configured</p>
            <p className="text-text-secondary">
              The server upload endpoint (<code className="font-mono">POST /api/admin/media/upload</code>)
              enforces RBAC, MIME allowlisting (JPEG, PNG, WebP, AVIF — SVG blocked),
              and a 5 MiB limit, and cleanly returns <code className="font-mono">501 STORAGE_UNCONFIGURED</code>{" "}
              rather than writing files to ephemeral serverless disk. Connect an
              S3-compatible bucket (e.g., Cloudflare R2 / AWS S3) to enable uploads.
            </p>
          </div>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="space-y-4 p-5">
          <h2 className="font-display text-lg font-semibold text-text-primary">
            Artwork URL Validator
          </h2>
          <form onSubmit={handleValidate} className="space-y-3">
            <TextInput
              label="Artwork URL"
              placeholder="/images/... or https://..."
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
            />
            <PrimaryButton type="submit" leftIcon={<ImageIcon className="h-4 w-4" />}>
              Validate URL
            </PrimaryButton>
          </form>

          {validationResult && (
            <div
              role="status"
              className={`flex items-start gap-2 rounded-md border px-3.5 py-2.5 text-xs ${
                validationResult.ok
                  ? "border-accent-mint/40 bg-accent-mint-soft text-accent-mint"
                  : "border-status-error/40 bg-status-error-soft text-status-error"
              }`}
            >
              {validationResult.ok ? (
                <>
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Valid artwork URL: {validationResult.value ?? "(empty)"}</span>
                </>
              ) : (
                <span>{validationResult.error}</span>
              )}
            </div>
          )}
        </Card>

        <Card className="space-y-3 p-5">
          <h2 className="font-display text-lg font-semibold text-text-primary">
            Upload Security Policy
          </h2>
          <ul className="space-y-2 text-xs text-text-secondary">
            <li>
              <strong>Allowed upload MIME types:</strong>{" "}
              <code className="font-mono text-text-primary">
                {ALLOWED_UPLOAD_IMAGE_MIME_TYPES.join(", ")}
              </code>
            </li>
            <li>
              <strong>Blocked types:</strong> SVG and non-image MIME types (XSS protection on arbitrary uploads).
            </li>
            <li>
              <strong>Maximum file size:</strong>{" "}
              <code className="font-mono text-text-primary">
                {MAX_IMAGE_UPLOAD_BYTES / (1024 * 1024)} MiB
              </code>
            </li>
            <li>
              <strong>Allowed URL schemes:</strong> Site-relative{" "}
              <code className="font-mono">/images/...</code> or credential-free{" "}
              <code className="font-mono">https://</code> /{" "}
              <code className="font-mono">http://</code> URLs.
            </li>
          </ul>
        </Card>
      </div>
    </div>
  );
}
