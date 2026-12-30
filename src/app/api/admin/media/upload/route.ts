import { NextResponse } from "next/server";
import { requireAdminActionSession } from "@/lib/auth/admin-access";
import { AuthError } from "@/lib/auth/session";
import {
  getMediaStorageProvider,
  validateImageUploadMeta,
} from "@/lib/storage/media-storage";

export const dynamic = "force-dynamic";

/**
 * Server-side upload boundary enforcing RBAC, MIME type allowlisting
 * (JPEG/PNG/WebP/AVIF — SVG blocked), and 5 MiB max size.
 * Never writes binary files to ephemeral serverless filesystem storage.
 */
export async function POST(request: Request) {
  try {
    await requireAdminActionSession("catalog:manage");

    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "MISSING_FILE", message: "Attach an image file under the 'file' field." },
        { status: 400 },
      );
    }

    const validation = validateImageUploadMeta({
      filename: file.name,
      mimeType: file.type,
      sizeBytes: file.size,
    });

    if (!validation.ok) {
      return NextResponse.json(
        { error: "INVALID_IMAGE", message: validation.error },
        { status: 400 },
      );
    }

    const provider = getMediaStorageProvider();
    if (!provider.configured) {
      return NextResponse.json(
        {
          error: "STORAGE_UNCONFIGURED",
          message:
            "File validation passed, but no S3-compatible object storage provider is configured. Use validated https:// or /images/... artwork URLs instead.",
        },
        { status: 501 },
      );
    }

    const buffer = new Uint8Array(await file.arrayBuffer());
    const uploaded = await provider.upload(buffer, {
      filename: validation.sanitizedFilename,
      mimeType: file.type,
      sizeBytes: file.size,
    });

    return NextResponse.json({ ok: true, asset: uploaded }, { status: 201 });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json(
        { error: error.code, message: error.message },
        { status: error.status },
      );
    }
    return NextResponse.json(
      { error: "UPLOAD_ERROR", message: "Unable to process image upload request." },
      { status: 500 },
    );
  }
}
