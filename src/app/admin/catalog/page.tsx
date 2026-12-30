import { getDb } from "@/db";
import { sanitizeDbError } from "@/db/errors";
import { listAdminCatalogItems, listAdminTaxonomyBundle } from "@/db/queries/admin";
import { requireAdminPageSession } from "@/lib/auth/admin-access";
import { AdminAccessGate } from "@/components/admin/admin-access-gate";
import { CatalogTable } from "@/components/admin/catalog-table";
import { ErrorState } from "@/components/ui/feedback";

export const dynamic = "force-dynamic";

export default async function AdminCatalogPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const gate = await requireAdminPageSession("/admin/catalog", "catalog:manage");
  if (gate.state === "unconfigured") return <AdminAccessGate mode="unconfigured" />;
  if (gate.state === "forbidden") return <AdminAccessGate mode="forbidden" role={gate.session.user.role} />;

  const params = await searchParams;
  const pick = (k: string) => (typeof params[k] === "string" ? params[k] : undefined);

  let data;
  let taxonomy;
  try {
    const db = getDb();
    [data, taxonomy] = await Promise.all([
      listAdminCatalogItems(db, {
        query: pick("query") ?? "",
        contentType: pick("contentType") || undefined,
        status: pick("status") || undefined,
        categoryId: pick("categoryId") || undefined,
        publishedState: pick("publishedState") ?? "all",
        dateFrom: pick("dateFrom") || undefined,
        dateTo: pick("dateTo") || undefined,
        sort: pick("sort") ?? "updated_desc",
        page: pick("page") ?? 1,
        pageSize: 20,
      }),
      listAdminTaxonomyBundle(db),
    ]);
  } catch (error) {
    const safe = sanitizeDbError(error);
    return (
      <ErrorState
        title="Unable to load catalog records"
        description={`PostgreSQL query failed (${safe.code}). Verify migrations are applied.`}
      />
    );
  }

  return (
    <CatalogTable
      items={data.items}
      total={data.total}
      page={data.page}
      pageSize={data.pageSize}
      categories={taxonomy.categories.map((c) => ({ id: c.id, name: c.name }))}
      initialFilters={{
        query: data.filters.query,
        contentType: data.filters.contentType,
        status: data.filters.status,
        categoryId: data.filters.categoryId,
        publishedState: data.filters.publishedState,
        dateFrom: data.filters.dateFrom,
        dateTo: data.filters.dateTo,
        sort: data.filters.sort,
      }}
    />
  );
}
