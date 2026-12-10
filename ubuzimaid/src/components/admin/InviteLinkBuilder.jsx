import { useEffect, useState } from "react";
import { Check, Copy, Link2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { createFacilityInvite } from "@/lib/facility-invite-server-fns";

const ROLES = [
  "doctor",
  "nurse",
  "midwife",
  "pharmacist",
  "emergency_responder",
  "lab_technician",
  "other"
];

const inputClass =
  "w-full rounded-xl border border-input bg-card px-3.5 py-2.5 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15";

function useCountdown(expiresAt) {
  const [left, setLeft] = useState(0);

  useEffect(() => {
    if (!expiresAt) return undefined;
    const tick = () => setLeft(Math.max(0, new Date(expiresAt).getTime() - Date.now()));
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [expiresAt]);

  const total = Math.ceil(left / 1000);
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

// Creates the one-time link the national administrator hands to a new health
// worker or hospital administrator. Mount with key={facilityId} to reset it.
export default function InviteLinkBuilder({
  facilities,
  kind = "facility_admin",
  defaultFacilityId = "",
  titleKey,
  hintKey
}) {
  const { t } = useI18n();
  const [form, setForm] = useState({
    facility_id: defaultFacilityId,
    email: "",
    role_title: "nurse"
  });
  const [busy, setBusy] = useState(false);
  const [invite, setInvite] = useState(null);
  const [copied, setCopied] = useState(false);
  const remaining = useCountdown(invite?.expiresAt);

  const staff = kind === "clinician";
  const fixed = facilities.find((facility) => facility.id === defaultFacilityId);

  const create = async (event) => {
    event.preventDefault();
    if (!form.facility_id) {
      toast.error(t("admin.invitePickFacility"));
      return;
    }
    setBusy(true);
    setCopied(false);
    try {
      const result = await createFacilityInvite({
        data: { ...form, kind: staff ? "clinician" : "facility_admin" }
      });
      if (result.status === "ok") setInvite(result);
      else toast.error(t("admin.inviteFailed"));
    } catch (error) {
      toast.error(error?.message || t("admin.inviteFailed"));
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${invite.path}`);
      setCopied(true);
      toast.success(t("admin.inviteCopied"));
    } catch {
      toast.error(t("admin.inviteFailed"));
    }
  };

  return (
    <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
      <h2 className="flex items-center gap-2 font-heading text-base font-semibold tracking-tight">
        <Link2 className="h-4 w-4 text-primary" />
        {t(titleKey ?? (staff ? "admin.inviteStaffTitle" : "admin.inviteTitle"))}
      </h2>
      <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
        {t(hintKey ?? (staff ? "admin.inviteStaffHint" : "admin.inviteHint"))}
      </p>

      <form onSubmit={create} className="mt-4 space-y-3">
        {fixed ? (
          <p className="rounded-xl border border-border bg-muted/40 px-3.5 py-2.5 text-sm font-semibold">
            {fixed.name}
          </p>
        ) : (
          <select
            value={form.facility_id}
            onChange={(event) => setForm({ ...form, facility_id: event.target.value })}
            className={inputClass}
          >
            <option value="">{t("admin.invitePickFacility")}</option>
            {facilities.map((facility) => (
              <option key={facility.id} value={facility.id}>
                {facility.name}
              </option>
            ))}
          </select>
        )}

        {staff && (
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
        )}

        <input
          type="email"
          value={form.email}
          onChange={(event) => setForm({ ...form, email: event.target.value })}
          placeholder={t("admin.inviteEmail")}
          className={inputClass}
        />
        <p className="text-xs leading-relaxed text-muted-foreground">{t("admin.inviteEmailHint")}</p>

        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center gap-1.5 rounded-full bg-primary px-5 py-2.5 text-xs font-semibold text-primary-foreground disabled:opacity-50"
        >
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Link2 className="h-3.5 w-3.5" />}
          {busy
            ? t("common.saving")
            : t(staff ? "admin.inviteStaffCreate" : "admin.inviteCreate")}
        </button>
      </form>

      {invite && (
        <div className="mt-5 rounded-2xl border border-primary/25 bg-accent/60 p-4">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">
            {t("admin.inviteReady")} · {invite.facilityName}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <input
              readOnly
              value={`${window.location.origin}${invite.path}`}
              className={`${inputClass} flex-1 font-mono text-xs`}
            />
            <button
              type="button"
              onClick={copy}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-2 text-xs font-semibold transition-colors hover:bg-muted"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? t("common.copied") : t("admin.inviteCopy")}
            </button>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            {t("admin.inviteExpiresIn")} {remaining} · {t("admin.inviteOnce")}
          </p>
        </div>
      )}
    </div>
  );
}