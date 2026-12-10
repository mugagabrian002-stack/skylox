import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { BadgeCheck, Clock, ScanLine } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/lib/AuthContext";
import { useI18n } from "@/lib/i18n";
import { getMyClinicianAccess, listFacilities, submitClinicianAccess } from "@/lib/server-fns";
import PageHeader from "@/components/app/PageHeader";

export const Route = createFileRoute("/_authed/clinician")({
  head: () => ({ meta: [{ title: "Clinician access · Ubuzima ID" }] }),
  component: ClinicianPage
});

const ROLES = ["doctor", "nurse", "midwife", "pharmacist", "emergency_responder", "lab_technician", "other"];

const inputClass =
  "w-full rounded-xl border border-input bg-card px-3.5 py-2.5 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15";
const labelClass =
  "mb-1.5 block text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground";

const STATUS_STYLES = {
  pending: "bg-secondary/20 text-secondary-foreground",
  approved: "bg-primary/10 text-primary",
  rejected: "bg-destructive/10 text-destructive"
};

function ClinicianPage() {
  const { user } = useAuth();
  const { t } = useI18n();
  const [application, setApplication] = useState(null);
  const [facilities, setFacilities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ facility_id: "", role_title: "doctor", license_number: "" });

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    (async () => {
      const [application, facilities] = await Promise.all([
        getMyClinicianAccess(),
        listFacilities()
      ]);
      if (cancelled) return;
      setApplication(application);
      setFacilities(facilities);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  const submit = async () => {
    const facility = facilities.find((item) => item.id === form.facility_id);
    if (!facility) {
      toast.error(t("clin.facility"));
      return;
    }
    setBusy(true);
    try {
      const result = await submitClinicianAccess({
        data: {
          facility_id: facility.id,
          role_title: form.role_title,
          license_number: form.license_number
        }
      });
      if (result.status === "ok") {
        setApplication(result.application);
        toast.success(t("clin.submitted"));
      } else if (result.status === "exists") {
        setApplication(result.application);
      } else {
        toast.error(t("clin.facility"));
      }
    } catch (error) {
      toast.error(error?.message || "Something went wrong");
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-9 w-56 animate-pulse rounded-full bg-muted" />
        <div className="h-40 animate-pulse rounded-2xl bg-muted" />
      </div>
    );
  }

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader title={t("clin.title")} subtitle={t("clin.subtitle")} />

      <div className="rounded-2xl border border-border bg-card p-6">
        <p className="text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          {t("clin.status")}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          {application ? (
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${
                STATUS_STYLES[application.status] ?? STATUS_STYLES.pending
              }`}
            >
              {application.status === "pending" ? (
                <Clock className="h-3.5 w-3.5" />
              ) : (
                <BadgeCheck className="h-3.5 w-3.5" />
              )}
              {t(`clin.${application.status}`)}
            </span>
          ) : (
            <span className="text-sm text-muted-foreground">{t("clin.none")}</span>
          )}
          {application?.facility_name && (
            <span className="text-xs text-muted-foreground">
              {application.facility_name} · {t(`role.${application.role_title}`)}
            </span>
          )}
        </div>

        {application?.status === "approved" && (
          <Link
            to="/lookup"
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            <ScanLine className="h-4 w-4" />
            {t("clin.openLookup")}
          </Link>
        )}
      </div>

      {!application && (
        <div className="space-y-4 rounded-2xl border border-border bg-card p-6">
          <div>
            <span className={labelClass}>{t("clin.facility")}</span>
            <select
              value={form.facility_id}
              onChange={(event) => setForm({ ...form, facility_id: event.target.value })}
              className={inputClass}
            >
              <option value="">{t("field.select")}</option>
              {facilities.map((facility) => (
                <option key={facility.id} value={facility.id}>
                  {facility.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <span className={labelClass}>{t("clin.roleTitle")}</span>
            <select
              value={form.role_title}
              onChange={(event) => setForm({ ...form, role_title: event.target.value })}
              className={inputClass}
            >
              {ROLES.map((role) => (
                <option key={role} value={role}>
                  {t(`role.${role}`)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <span className={labelClass}>{t("clin.license")}</span>
            <input
              value={form.license_number}
              onChange={(event) => setForm({ ...form, license_number: event.target.value })}
              className={inputClass}
            />
          </div>
          <button
            type="button"
            onClick={submit}
            disabled={busy}
            className="inline-flex items-center justify-center rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
          >
            {busy ? t("common.saving") : t("clin.submit")}
          </button>
        </div>
      )}
    </div>
  );
}