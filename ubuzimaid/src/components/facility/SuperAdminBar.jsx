import { Link } from "@tanstack/react-router";
import { ShieldCheck } from "lucide-react";
import { useI18n } from "@/lib/i18n";

// The super admin has no hospital of their own: they open this page to work on
// one facility, and the national control centre to run all of them. This strip
// keeps that second door visible from here.
export default function SuperAdminBar() {
  const { t } = useI18n();

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-primary/25 bg-primary/5 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-2.5">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
        <div>
          <p className="text-sm font-semibold text-foreground">{t("facility.superAdmin")}</p>
          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
            {t("facility.superAdminBody")}
          </p>
        </div>
      </div>
      <Link
        to="/admin"
        className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
      >
        <ShieldCheck className="h-3.5 w-3.5" />
        {t("facility.superAdminCta")}
      </Link>
    </div>
  );
}