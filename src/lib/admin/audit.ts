import "server-only";
import type { OtakuAtlasDb } from "@/db/client";
import { auditLogs } from "@/db/schema";
import type { AuthenticatedUser } from "@/lib/auth/session";
import {
  sanitizeAuditMetadata,
  sanitizeAuditSummary,
} from "@/lib/validation/admin";

export type AuditEntityType =
  | "catalog_item"
  | "category"
  | "tag"
  | "genre"
  | "platform"
  | "collection"
  | "editorial_placement"
  | "media_asset";

export interface RecordAuditParams {
  actor: Pick<AuthenticatedUser, "id" | "role" | "name">;
  action: string;
  entityType: AuditEntityType;
  entityId: string;
  summary: string;
  metadata?: Record<string, unknown>;
}

/**
 * Inserts an append-only audit row using the active transaction or DB handle.
 * Strips sensitive keys and connection strings before persistence.
 */
export async function recordAuditLog(
  txOrDb: Pick<OtakuAtlasDb, "insert">,
  params: RecordAuditParams,
): Promise<void> {
  await txOrDb.insert(auditLogs).values({
    actorId: params.actor.id,
    actorRole: params.actor.role,
    actorLabel: params.actor.name.slice(0, 160),
    action: params.action.slice(0, 80),
    entityType: params.entityType,
    entityId: params.entityId.slice(0, 80),
    summary: sanitizeAuditSummary(params.summary),
    metadata: sanitizeAuditMetadata(params.metadata),
  });
}
