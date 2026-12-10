import { Check, Search, ShieldCheck, X } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import SegmentedTabs from "@/components/ui-kit/SegmentedTabs";
import EmptyState from "@/components/ui-kit/EmptyState";

const MEMBERSHIP_STYLES = {
  pending: "bg-warning/15 text-warning",
  approved: "bg-success/12 text-success",
  rejected: "bg-destructive/10 text-destructive"
};

const CREDENTIAL_STYLES = {
  pending: "bg-warning/15 text-warning",
  verified: "bg-success/12 text-success",
  rejected: "bg-destructive/10 text-destructive",
  suspended: "bg-muted text-muted-foreground",
  none: "border border-dashed border-border text-muted-foreground"
};

// The staff list: a search field, status tabs with live counts and one row per
// person showing facility access and professional verification side by side.
// Nothing here is patient information.
export default function StaffDirectory({
  staff,
  counts,
  query,
  onQuery,
  filter,
  onFilter,
  onClear,
  loading,
  failed,
  onRetry,
  onReview,
  busyId
}) {
  const { t } = useI18n();

  const tabs = [
    { key: "all", label: t("staff.all"), count: counts.total },
    { key: "pending", label: t("status.pending"), count: counts.pending },
    { key: "approved", label: t("status.approved"), count: counts.approved },
    { key: "rejected", label: t("status.rejected"), count: counts.rejected }
  ];

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          value={query}
          onChange={(event) => onQuery(event.target.value)}
          placeholder={t("staff.searchPlaceholder")}
          aria-label={t("staff.searchPlaceholder")}
          className="h-12 w-full rounded-full border border-input bg-card pl-10 pr-24 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
        />
        {query ? (
          <button
            type="button"
            onClick={onClear}
            className="absolute right-1.5 top-1/2 inline-flex h-9 -translate-y-1/2 items-center gap-1 rounded-full px-3 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" />
            {t("staff.clear")}
          </button>
        ) : null}
      </div>

      <SegmentedTabs items={tabs} value={filter} onChange={onFilter} />

      {failed ? (
        <div className="rounded-2xl border border-border bg-card px-5 py-8 text-center">
          <p className="text-sm text-muted-foreground">{t("staff.loadFailed")}</p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-4 inline-flex items-center gap-2 rounded-full border border-border px-5 py-2.5 text-sm font-semibold transition-colors hover:bg-muted"
          >
            {t("staff.retry")}
          </button>
        </div>
      ) : loading ? (
        <ul className="space-y-2" aria-busy="true">
          {Array.from({ length: 3 }).map((_, index) => (
            <li key={index} className="h-[4.75rem] animate-pulse rounded-2xl bg-muted" />
          ))}
        </ul>
      ) : staff.length === 0 ? (
        <EmptyState
          icon={Search}
          title={query ? t("staff.noMatch") : t("facility.noStaff")}
          body={query ? t("staff.noMatchHint") : undefined}
          action={
            query ? (
              <button
                type="button"
                onClick={onClear}
                className="inline-flex items-center gap-2 rounded-full border border-border px-5 py-2.5 text-sm font-semibold transition-colors hover:bg-muted"
              >
                {t("staff.clear")}
              </button>
            ) : null
          }
          className="border-0"
        />
      ) : (
        <ul className="space-y-2">
          {staff.map((member) => (
            <li
              key={member.id}
              className="rounded-2xl border border-border bg-card px-3.5 py-3 sm:px-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{member.fullName || member.email}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {t(`role.${member.roleTitle}`)}
                    {member.facilityName ? ` · ${member.facilityName}` : ""}
                  </p>
                  <p className="truncate text-[0.7rem] text-muted-foreground">{member.email}</p>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-1 text-[0.58rem] font-semibold uppercase tracking-wide",
                      MEMBERSHIP_STYLES[member.status] ?? MEMBERSHIP_STYLES.pending
                    )}
                  >
                    {t(`status.${member.status}`)}
                  </span>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[0.58rem] font-semibold uppercase tracking-wide",
                      CREDENTIAL_STYLES[member.credentialStatus] ?? CREDENTIAL_STYLES.none
                    )}
                  >
                    <ShieldCheck className="h-3 w-3" />
                    {t(`staff.credential.${member.credentialStatus}`)}
                  </span>
                </div>
              </div>

              {member.status === "pending" && (
                <div className="mt-2.5 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onReview(member.id, "approved")}
                    disabled={busyId === member.id}
                    className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-primary px-4 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60 sm:flex-none"
                  >
                    <Check className="h-3.5 w-3.5" />
                    {t("admin.approve")}
                  </button>
                  <button
                    type="button"
                    onClick={() => onReview(member.id, "rejected")}
                    disabled={busyId === member.id}
                    className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full border border-border px-4 text-xs font-semibold transition-colors hover:bg-muted disabled:opacity-60 sm:flex-none"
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
    </div>
  );
}