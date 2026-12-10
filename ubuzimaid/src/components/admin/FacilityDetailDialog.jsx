import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { listStaffForFacility } from "@/lib/facility-admin-server-fns";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import InviteLinkBuilder from "@/components/admin/InviteLinkBuilder";

const STATUS_STYLES = {
  pending: "bg-secondary/30 text-secondary-foreground",
  approved: "bg-primary/10 text-primary",
  rejected: "bg-destructive/10 text-destructive"
};

// One facility, opened from the facility list: its staff, and a link to invite
// a new doctor, nurse or pharmacist to it.
export default function FacilityDetailDialog({ facility, onOpenChange }) {
  const { t } = useI18n();
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!facility) return undefined;
    let cancelled = false;
    setLoading(true);
    setStaff([]);
    listStaffForFacility({ data: { facility_id: facility.id } })
      .then((result) => !cancelled && setStaff(result.staff ?? []))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [facility?.id]);

  return (
    <Dialog open={Boolean(facility)} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        {facility && (
          <>
            <div>
              <DialogTitle className="font-heading text-base font-semibold tracking-tight">
                {facility.name}
              </DialogTitle>
              <p className="mt-1 text-xs text-muted-foreground">
                {t(`facility.${facility.type}`)}
                {facility.district ? ` · ${facility.district}` : ""}
                {facility.code ? ` · ${facility.code}` : ""}
              </p>
            </div>

            <div className="rounded-2xl border border-border p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                {t("admin.facilityStaff")}
              </p>
              {loading ? (
                <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {t("common.loading")}
                </p>
              ) : staff.length === 0 ? (
                <p className="mt-3 text-sm text-muted-foreground">{t("admin.facilityStaffEmpty")}</p>
              ) : (
                <ul className="mt-3 space-y-1.5">
                  {staff.map((member) => (
                    <li
                      key={member.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-border px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">
                          {member.fullName || member.email}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {t(`role.${member.roleTitle}`)}
                          {member.email ? ` · ${member.email}` : ""}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[0.58rem] font-semibold uppercase tracking-wide ${
                          STATUS_STYLES[member.status] ?? STATUS_STYLES.pending
                        }`}
                      >
                        {t(`status.${member.status}`)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <InviteLinkBuilder
              key={facility.id}
              facilities={[facility]}
              kind="clinician"
              defaultFacilityId={facility.id}
            />
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}