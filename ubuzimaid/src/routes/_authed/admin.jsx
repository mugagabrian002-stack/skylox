import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Building2, ClipboardList, CreditCard, BadgeCheck, UserCog } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/lib/AuthContext";
import { useI18n } from "@/lib/i18n";
import { formatDateTime } from "@/lib/format";
import { isNationalAdmin } from "@/lib/super-admin";
import { adminOverview, createFacility, reviewClinicianAccess } from "@/lib/server-fns";
import PageHeader from "@/components/app/PageHeader";
import SectionCard from "@/components/ui-kit/SectionCard";
import StatCard from "@/components/ui-kit/StatCard";
import EmptyState from "@/components/ui-kit/EmptyState";
import SegmentedTabs from "@/components/ui-kit/SegmentedTabs";
import ClinicianReview from "@/components/admin/ClinicianReview";
import FacilitiesPanel from "@/components/admin/FacilitiesPanel";
import CardsAuditPanel from "@/components/admin/CardsAuditPanel";
import FacilityAdmins from "@/components/admin/FacilityAdmins";
import InviteLinkBuilder from "@/components/admin/InviteLinkBuilder";
import FacilityDetailDialog from "@/components/admin/FacilityDetailDialog";
import CredentialReview from "@/components/admin/CredentialReview";

export const Route = createFileRoute("/_authed/admin")({
  head: () => ({ meta: [{ title: "Administration · Ubuzima ID" }] }),
  component: AdminPage
});

function AdminPage() {
  const { user } = useAuth();
  const { t } = useI18n();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [tab, setTab] = useState("overview");
  const [facility, setFacility] = useState(null);
  const [form, setForm] = useState({ name: "", type: "clinic", district: "", code: "", is_demo: true });
  const [creating, setCreating] = useState(false);

  const load = async () => {
    try {
      const result = await adminOverview();
      setData(result);
      setError("");
    } catch (err) {
      setError(err.message || "Could not load administration data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user) return;
    load();
  }, [user?.id]);

  const review = async (id, status) => {
    setBusyId(id);
    try {
      const result = await reviewClinicianAccess({ data: { id, status } });
      if (result.status === "ok") {
        toast.success(t("admin.reviewed"));
        await load();
      } else {
        toast.error(t("admin.reviewFailed"));
      }
    } catch (error) {
      toast.error(error?.message || t("admin.reviewFailed"));
    } finally {
      setBusyId(null);
    }
  };

  const addFacility = async (event) => {
    event.preventDefault();
    setCreating(true);
    try {
      const result = await createFacility({ data: form });
      if (result.status === "ok") {
        toast.success(t("admin.created"));
        setForm({ name: "", type: "clinic", district: "", code: "", is_demo: true });
        await load();
      } else {
        toast.error(t("admin.createFailed"));
      }
    } catch (error) {
      toast.error(error?.message || t("admin.createFailed"));
    } finally {
      setCreating(false);
    }
  };

  if (user && !isNationalAdmin(user)) {
    return (
      <div className="space-y-6">
        <PageHeader title={t("admin.title")} subtitle={t("admin.subtitle")} />
        <p className="rounded-2xl border border-border bg-card px-5 py-10 text-center text-sm text-muted-foreground">
          {t("lookup.notAuthorizedBody")}
        </p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-12 animate-pulse rounded-2xl bg-muted" />
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="h-20 animate-pulse rounded-2xl bg-muted" />
          ))}
        </div>
        <div className="h-64 animate-pulse rounded-2xl bg-muted" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="space-y-6">
        <PageHeader title={t("admin.title")} subtitle={t("admin.subtitle")} />
        <p className="rounded-2xl border border-destructive/30 bg-destructive/5 px-5 py-8 text-center text-sm leading-relaxed text-destructive">
          {error || "Could not load administration data."}
        </p>
      </div>
    );
  }

  const pending = data.applications.filter((item) => item.status === "pending");

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader title={t("admin.title")} subtitle={t("admin.subtitle")} />

      <SegmentedTabs
        value={tab}
        onSelect={setTab}
        items={[
          { key: "overview", label: t("admin.tabOverview") },
          { key: "clinicians", label: t("admin.tabClinicians"), count: data.applications.length },
          { key: "facilities", label: t("admin.tabFacilities"), count: data.facilities.length },
          { key: "cards", label: t("admin.tabCards"), count: data.cards.length },
          { key: "credentials", label: "Credentials" },
          { key: "admins", label: t("admin.tabAdmins") }
        ]}
      />

      {tab === "overview" && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
            <StatCard icon={UserCog} label={t("admin.mProfiles")} value={data.metrics.profiles} />
            <StatCard icon={BadgeCheck} label={t("admin.mVerified")} value={data.metrics.verifiedProfiles} />
            <StatCard
              icon={CreditCard}
              label={t("admin.mCards")}
              value={data.metrics.cards}
              onClick={() => setTab("cards")}
            />
            <StatCard
              icon={CreditCard}
              label={t("admin.mActive")}
              value={data.metrics.activeCards}
              tone="primary"
              onClick={() => setTab("cards")}
            />
            <StatCard
              icon={ClipboardList}
              label={t("admin.mPending")}
              value={data.metrics.pendingApplications}
              tone={pending.length ? "primary" : "default"}
              onClick={() => setTab("clinicians")}
            />
            <StatCard
              icon={Building2}
              label={t("admin.mFacilities")}
              value={data.metrics.facilities}
              onClick={() => setTab("facilities")}
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-2 lg:gap-6">
            <SectionCard
              title={t("admin.pending")}
              subtitle={t("admin.subtitle")}
              action={
                <button
                  type="button"
                  onClick={() => setTab("clinicians")}
                  className="rounded-full border border-border px-3 py-1.5 text-xs font-semibold transition-colors hover:bg-muted"
                >
                  {t("admin.openQueue")}
                </button>
              }
              bodyClassName="p-3 sm:p-4"
            >
              {pending.length === 0 ? (
                <EmptyState title={t("admin.none")} className="border-0" />
              ) : (
                <ul className="space-y-1.5">
                  {pending.slice(0, 4).map((request) => (
                    <li
                      key={request.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-border px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{request.fullName}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {request.facility || "—"} · {t(`role.${request.roleTitle}`)}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full bg-secondary/30 px-2 py-0.5 text-[0.58rem] font-semibold uppercase tracking-wide text-secondary-foreground">
                        {t("status.pending")}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </SectionCard>

            <SectionCard
              title={t("admin.recent")}
              action={
                <button
                  type="button"
                  onClick={() => setTab("cards")}
                  className="rounded-full border border-border px-3 py-1.5 text-xs font-semibold transition-colors hover:bg-muted"
                >
                  {t("dash.viewAll")}
                </button>
              }
              bodyClassName="p-3 sm:p-4"
            >
              {data.logs.length === 0 ? (
                <EmptyState title={t("admin.noAudit")} className="border-0" />
              ) : (
                <ul className="space-y-1.5">
                  {data.logs.slice(0, 5).map((log) => (
                    <li key={log.id} className="rounded-xl border border-border px-3.5 py-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[0.62rem] font-semibold uppercase tracking-wide">
                          {t(`access.action.${log.action}`)}
                        </span>
                        <span className="shrink-0 text-[0.65rem] text-muted-foreground">
                          {formatDateTime(log.createdAt)}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-muted-foreground">
                        {log.profile || "—"}
                        {log.facility ? ` · ${log.facility}` : ""}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </SectionCard>
          </div>

          <p className="rounded-2xl border border-border bg-muted/40 px-4 py-3 text-xs leading-relaxed text-muted-foreground">
            {t("admin.disclaimer")}
          </p>
        </div>
      )}

      {tab === "clinicians" && (
        <div className="space-y-4">
          <InviteLinkBuilder facilities={data.facilities} kind="clinician" />
          <ClinicianReview applications={data.applications} onReview={review} busyId={busyId} />
        </div>
      )}

      {tab === "facilities" && (
        <FacilitiesPanel
          facilities={data.facilities}
          form={form}
          setForm={setForm}
          onCreate={addFacility}
          creating={creating}
          onOpen={setFacility}
        />
      )}

      {tab === "cards" && <CardsAuditPanel cards={data.cards} logs={data.logs} />}

      {tab === "credentials" && <CredentialReview />}

      {tab === "admins" && (
        <div className="space-y-4">
          <FacilityAdmins facilities={data.facilities} />
          <InviteLinkBuilder facilities={data.facilities} kind="facility_admin" />
        </div>
      )}

      <FacilityDetailDialog facility={facility} onOpenChange={(open) => !open && setFacility(null)} />
    </div>
  );
}