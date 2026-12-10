import { useEffect, useState } from "react";
import { Trash2, UserCog } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import {
  assignFacilityAdmin,
  listFacilityAdmins,
  removeFacilityAdmin
} from "@/lib/facility-admin-server-fns";
import ConfirmDialog from "@/components/ui-kit/ConfirmDialog";

const inputClass =
  "w-full rounded-xl border border-input bg-card px-3.5 py-2.5 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15";

export default function FacilityAdmins({ facilities }) {
  const { t } = useI18n();
  const [assignments, setAssignments] = useState([]);
  const [form, setForm] = useState({ email: "", facility_id: "" });
  const [busy, setBusy] = useState(false);
  const [removingId, setRemovingId] = useState(null);
  const [target, setTarget] = useState(null);

  const load = async () => {
    const result = await listFacilityAdmins();
    setAssignments(result.assignments ?? []);
  };

  useEffect(() => {
    load();
  }, []);

  const assign = async (event) => {
    event.preventDefault();
    if (!form.facility_id) {
      toast.error(t("admin.facilityMissing"));
      return;
    }
    setBusy(true);
    try {
      const result = await assignFacilityAdmin({ data: form });
      if (result.status === "ok") {
        toast.success(t("admin.assigned"));
        setForm({ email: "", facility_id: form.facility_id });
        await load();
      } else if (result.status === "user_not_found") {
        toast.error(t("admin.userNotFound"));
      } else {
        toast.error(t("admin.assignFailed"));
      }
    } catch (error) {
      toast.error(error?.message || t("admin.assignFailed"));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id) => {
    setRemovingId(id);
    try {
      const result = await removeFacilityAdmin({ data: { id } });
      if (result.status === "ok") {
        toast.success(t("admin.adminRemoved"));
        setTarget(null);
        await load();
      } else {
        toast.error(t("admin.adminRemoveFailed"));
      }
    } catch (error) {
      toast.error(error?.message || t("admin.adminRemoveFailed"));
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
      <h2 className="flex items-center gap-2 font-heading text-base font-semibold tracking-tight">
        <UserCog className="h-4 w-4 text-primary" />
        {t("admin.admins")}
      </h2>
      <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{t("admin.adminsHint")}</p>

      {assignments.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">{t("admin.noAdmins")}</p>
      ) : (
        <ul className="mt-4 space-y-2">
          {assignments.map((assignment) => (
            <li
              key={assignment.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border px-3.5 py-2.5"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">
                  {assignment.fullName || assignment.email}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {assignment.facilityName || "—"}
                  {assignment.email ? ` · ${assignment.email}` : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTarget(assignment)}
                disabled={removingId === assignment.id}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-semibold transition-colors hover:bg-muted disabled:opacity-60"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {t("admin.removeAdmin")}
              </button>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={assign} className="mt-5 space-y-3 border-t border-border pt-5">
        <input
          required
          type="email"
          value={form.email}
          onChange={(event) => setForm({ ...form, email: event.target.value })}
          placeholder={t("admin.adminEmail")}
          className={inputClass}
        />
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
        <button
          type="submit"
          disabled={busy || form.email.trim().length < 5}
          className="inline-flex items-center gap-1.5 rounded-full bg-primary px-5 py-2.5 text-xs font-semibold text-primary-foreground disabled:opacity-50"
        >
          <UserCog className="h-3.5 w-3.5" />
          {busy ? t("common.saving") : t("admin.assign")}
        </button>
      </form>

      <ConfirmDialog
        open={Boolean(target)}
        onOpenChange={(open) => !open && setTarget(null)}
        title={t("admin.confirmRemoveTitle")}
        description={t("admin.confirmRemoveBody")}
        confirmLabel={t("admin.removeAdmin")}
        destructive
        busy={Boolean(target) && removingId === target.id}
        onConfirm={() => target && remove(target.id)}
      />
    </div>
  );
}