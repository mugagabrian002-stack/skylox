import { useState } from "react";
import { Check, Search, X } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { formatDateTime } from "@/lib/format";
import SectionCard from "@/components/ui-kit/SectionCard";
import EmptyState from "@/components/ui-kit/EmptyState";
import ConfirmDialog from "@/components/ui-kit/ConfirmDialog";
import SegmentedTabs from "@/components/ui-kit/SegmentedTabs";

const STATUS_STYLES = {
  pending: "bg-secondary/30 text-secondary-foreground",
  approved: "bg-primary/10 text-primary",
  rejected: "bg-destructive/10 text-destructive"
};

export default function ClinicianReview({ applications, onReview, busyId }) {
  const { t } = useI18n();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [facilityFilter, setFacilityFilter] = useState("");
  const [sort, setSort] = useState("facility_asc");
  const [target, setTarget] = useState(null);

  const facilityNames = [...new Set(applications.map((item) => item.facility).filter(Boolean))].sort();

  const counts = {
    all: applications.length,
    pending: applications.filter((item) => item.status === "pending").length,
    approved: applications.filter((item) => item.status === "approved").length,
    rejected: applications.filter((item) => item.status === "rejected").length
  };

  const q = query.trim().toLowerCase();
  const filtered = applications.filter((item) => {
    const haystack = [item.fullName, item.email, item.facility, item.license]
      .join(" ")
      .toLowerCase();
    const inFacility = !facilityFilter || item.facility === facilityFilter;
    return inFacility && (status === "all" || item.status === status) && (!q || haystack.includes(q));
  });

  // Large teams are easier to manage grouped by hospital or clinic, so the
  // facility name is the default order and the person's name breaks ties.
  const sorted = [...filtered].sort((a, b) => {
    if (sort === "newest") return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
    if (sort === "name_asc") {
      return (a.fullName || a.email || "").localeCompare(b.fullName || b.email || "");
    }
    const byFacility = (a.facility || "").localeCompare(b.facility || "");
    if (byFacility !== 0) return sort === "facility_desc" ? -byFacility : byFacility;
    return (a.fullName || "").localeCompare(b.fullName || "");
  });

  const confirm = async () => {
    if (!target) return;
    await onReview(target.id, target.status);
    setTarget(null);
  };

  return (
    <div className="space-y-3">
      <SegmentedTabs
        value={status}
        onSelect={setStatus}
        items={[
          { key: "all", label: t("admin.filterAll"), count: counts.all },
          { key: "pending", label: t("status.pending"), count: counts.pending },
          { key: "approved", label: t("status.approved"), count: counts.approved },
          { key: "rejected", label: t("status.rejected"), count: counts.rejected }
        ]}
      />

      <SectionCard
        title={t("admin.cliniciansList")}
        bodyClassName="p-3 sm:p-4"
        action={
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
            <select
              value={sort}
              onChange={(event) => setSort(event.target.value)}
              className="w-full rounded-full border border-input bg-card px-3 py-2 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15 sm:w-40"
            >
              <option value="facility_asc">{t("admin.sortFacilityAsc")}</option>
              <option value="facility_desc">{t("admin.sortFacilityDesc")}</option>
              <option value="name_asc">{t("admin.sortNameAsc")}</option>
              <option value="newest">{t("admin.sortNewest")}</option>
            </select>
            <select
              value={facilityFilter}
              onChange={(event) => setFacilityFilter(event.target.value)}
              className="w-full rounded-full border border-input bg-card px-3 py-2 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15 sm:w-44"
            >
              <option value="">{t("admin.allFacilities")}</option>
              {facilityNames.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
            <label className="relative block w-full sm:w-56">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t("admin.search")}
                className="w-full rounded-full border border-input bg-card py-2 pl-9 pr-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
              />
            </label>
          </div>
        }
      >
        {sorted.length === 0 ? (
          <EmptyState
            title={applications.length === 0 ? t("admin.noClinicians") : t("admin.noMatches")}
            className="border-0"
          />
        ) : (
          <ul className="space-y-2">
            {sorted.map((request) => (
              <li
                key={request.id}
                className="rounded-2xl border border-border px-3.5 py-3 sm:flex sm:items-center sm:justify-between sm:gap-4"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-sm font-semibold">
                      {request.fullName || request.email}
                    </p>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[0.58rem] font-semibold uppercase tracking-wide ${
                        STATUS_STYLES[request.status] ?? STATUS_STYLES.pending
                      }`}
                    >
                      {t(`status.${request.status}`)}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                    {request.facility || "—"} · {t(`role.${request.roleTitle}`)}
                    {request.license ? ` · ${request.license}` : ""}
                  </p>
                  <p className="truncate text-[0.68rem] text-muted-foreground">
                    {request.email}
                    {request.createdAt ? ` · ${formatDateTime(request.createdAt)}` : ""}
                  </p>
                </div>

                {request.status === "pending" && (
                  <div className="mt-2.5 flex items-center gap-2 sm:mt-0">
                    <button
                      type="button"
                      onClick={() => setTarget({ ...request, status: "approved" })}
                      disabled={busyId === request.id}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground disabled:opacity-60 sm:flex-none"
                    >
                      <Check className="h-3.5 w-3.5" />
                      {t("admin.approve")}
                    </button>
                    <button
                      type="button"
                      onClick={() => setTarget({ ...request, status: "rejected" })}
                      disabled={busyId === request.id}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-border px-4 py-2 text-xs font-semibold transition-colors hover:bg-muted disabled:opacity-60 sm:flex-none"
                    >
                      <X className="h-3.5 w-3.5" />
                      {t("admin.reject")}
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </SectionCard>

      <ConfirmDialog
        open={Boolean(target)}
        onOpenChange={(open) => !open && setTarget(null)}
        title={
          target?.status === "approved"
            ? t("admin.confirmApproveTitle")
            : t("admin.confirmRejectTitle")
        }
        description={
          target?.status === "approved"
            ? t("admin.confirmApproveBody")
            : t("admin.confirmRejectBody")
        }
        confirmLabel={
          target?.status === "approved" ? t("admin.approve") : t("admin.reject")
        }
        destructive={target?.status !== "approved"}
        busy={Boolean(target) && busyId === target.id}
        onConfirm={confirm}
      />
    </div>
  );
}