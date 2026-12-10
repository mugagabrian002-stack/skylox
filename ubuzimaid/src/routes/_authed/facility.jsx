import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Building2, CheckCircle2, ClipboardList, ShieldCheck, Users } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/lib/AuthContext";
import { isNationalAdmin } from "@/lib/super-admin";
import { useI18n } from "@/lib/i18n";
import { reviewFacilityStaff, searchStaff } from "@/lib/facility-admin-server-fns";
import PageHeader from "@/components/app/PageHeader";
import SectionCard from "@/components/ui-kit/SectionCard";
import StatCard from "@/components/ui-kit/StatCard";
import StaffDirectory from "@/components/facility/StaffDirectory";
import SuperAdminBar from "@/components/facility/SuperAdminBar";
import InviteLinkBuilder from "@/components/admin/InviteLinkBuilder";

export const Route = createFileRoute("/_authed/facility")({
  head: () => ({ meta: [{ title: "Hospital administration · Ubuzima ID" }] }),
  component: FacilityPage
});

function FacilityPage() {
  const { user } = useAuth();
  const { t } = useI18n();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [facilityId, setFacilityId] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  // One call returns the counts and the rows for the current search, so a count
  // and the list below it can never disagree.
  useEffect(() => {
    if (!user) return undefined;
    let cancelled = false;
    const timer = setTimeout(
      async () => {
        setLoading(true);
        setFailed(false);
        try {
          const result = await searchStaff({
            data: { query, status: filter, facility_id: facilityId || undefined }
          });
          if (!cancelled) setData(result);
        } catch {
          if (!cancelled) setFailed(true);
        } finally {
          if (!cancelled) setLoading(false);
        }
      },
      query ? 300 : 0
    );
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [user?.id, query, filter, facilityId, reloadKey]);

  const review = async (id, status) => {
    setBusyId(id);
    try {
      const result = await reviewFacilityStaff({
        data: { id, status, facility_id: data?.facility?.id ?? (facilityId || undefined) }
      });
      if (result.status === "ok") {
        toast.success(t("admin.reviewed"));
        setReloadKey((value) => value + 1);
      } else {
        toast.error(t("admin.reviewFailed"));
      }
    } catch (error) {
      toast.error(error?.message || t("admin.reviewFailed"));
    } finally {
      setBusyId(null);
    }
  };

  if (!data && loading) {
    return (
      <div className="space-y-4">
        <div className="h-12 animate-pulse rounded-2xl bg-muted" />
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="h-20 animate-pulse rounded-2xl bg-muted" />
          ))}
        </div>
        <div className="h-48 animate-pulse rounded-2xl bg-muted" />
      </div>
    );
  }

  if (data?.status === "not_authorized") {
    return (
      <div className="space-y-6">
        <PageHeader title={t("facility.title")} subtitle={t("facility.subtitle")} />
        <div className="rounded-2xl border border-border bg-card px-5 py-10 text-center">
          <p className="text-sm text-muted-foreground">{t("facility.forbidden")}</p>
          <Link
            to="/clinician"
            className="mt-5 inline-flex items-center gap-2 rounded-full border border-border px-5 py-2.5 text-sm font-semibold transition-colors hover:bg-muted"
          >
            {t("nav.clinician")}
          </Link>
        </div>
      </div>
    );
  }

  const counts = data?.counts ?? {
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    credentialPending: 0,
    credentialVerified: 0
  };
  const national = isNationalAdmin(user);
  const facilities = data?.facilities ?? [];
  const facility = data?.facility ?? null;

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader title={t("facility.title")} subtitle={t("facility.subtitle")} />

      {national && <SuperAdminBar />}

      <div className="rounded-2xl border border-border bg-card p-5">
        <p className="text-[0.6rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          {facility ? t("facility.yours") : t("staff.allFacilities")}
        </p>
        <p className="mt-1.5 flex items-center gap-2 font-heading text-lg font-semibold tracking-tight">
          <Building2 className="h-4 w-4 shrink-0 text-primary" />
          <span className="truncate">{facility ? facility.name : t("staff.allFacilities")}</span>
        </p>
        {facility && (
          <p className="mt-0.5 text-xs text-muted-foreground">
            {t(`facility.${facility.type}`)}
            {facility.district ? ` · ${facility.district}` : ""}
          </p>
        )}
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          {national && !facility ? t("staff.nationalScope") : t("staff.facilityScope")}
        </p>

        {national && facilities.length > 0 && (
          <select
            value={facilityId}
            onChange={(event) => setFacilityId(event.target.value)}
            aria-label={t("staff.allFacilities")}
            className="mt-3 h-11 w-full rounded-full border border-input bg-card px-4 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15 sm:max-w-sm"
          >
            <option value="">{t("staff.allFacilities")}</option>
            {facilities.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        )}

        {facility && (
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            {t("facility.requestHint")}
          </p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <StatCard
          icon={Users}
          label={t("facility.staff")}
          value={counts.total}
          onClick={() => setFilter("all")}
          tone={filter === "all" ? "primary" : "default"}
        />
        <StatCard
          icon={ClipboardList}
          label={t("facility.pending")}
          value={counts.pending}
          onClick={() => setFilter("pending")}
          tone={filter === "pending" || counts.pending ? "primary" : "default"}
        />
        <StatCard
          icon={CheckCircle2}
          label={t("status.approved")}
          value={counts.approved}
          onClick={() => setFilter("approved")}
          tone={filter === "approved" ? "primary" : "default"}
        />
        <StatCard
          icon={ShieldCheck}
          label={t("staff.credentialPendingCount")}
          value={counts.credentialPending}
          hint={`${t("staff.credential.verified")}: ${counts.credentialVerified}`}
        />
      </div>

      <SectionCard
        title={t("facility.staff")}
        subtitle={t("staff.subtitle")}
        icon={Users}
        bodyClassName="p-3 sm:p-4"
      >
        <StaffDirectory
          staff={data?.staff ?? []}
          counts={counts}
          query={query}
          onQuery={setQuery}
          filter={filter}
          onFilter={setFilter}
          onClear={() => setQuery("")}
          loading={loading}
          failed={failed}
          onRetry={() => setReloadKey((value) => value + 1)}
          onReview={review}
          busyId={busyId}
        />
      </SectionCard>

      <InviteLinkBuilder
        key={facility?.id ?? "all"}
        facilities={facility ? [facility] : facilities}
        kind="clinician"
        defaultFacilityId={facility?.id ?? ""}
        titleKey="facility.inviteTitle"
        hintKey="facility.inviteHint"
      />
      <p className="-mt-2 px-1 text-xs leading-relaxed text-muted-foreground">
        {t("facility.inviteLimit")}
      </p>
    </div>
  );
}