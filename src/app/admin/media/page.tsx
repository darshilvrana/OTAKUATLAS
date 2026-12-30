import { requireAdminPageSession } from "@/lib/auth/admin-access";
import { isMediaStorageConfigured } from "@/lib/storage/media-storage";
import { AdminAccessGate } from "@/components/admin/admin-access-gate";
import { MediaManager } from "@/components/admin/media-manager";

export const dynamic = "force-dynamic";

export default async function AdminMediaPage() {
  const gate = await requireAdminPageSession("/admin/media", "catalog:manage");
  if (gate.state === "unconfigured") return <AdminAccessGate mode="unconfigured" />;
  if (gate.state === "forbidden") return <AdminAccessGate mode="forbidden" role={gate.session.user.role} />;

  return <MediaManager storageConfigured={isMediaStorageConfigured()} />;
}
