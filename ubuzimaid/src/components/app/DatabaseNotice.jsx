import { useEffect, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { getDatabaseStatus } from "@/lib/server-fns";

export default function DatabaseNotice() {
  const { t } = useI18n();
  const [status, setStatus] = useState(null);

  useEffect(() => {
    let cancelled = false;
    getDatabaseStatus()
      .then((result) => {
        if (!cancelled) setStatus(result);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  if (!status || status.ok) return null;

  return (
    <div className="mx-auto w-full max-w-5xl px-5 pt-5 sm:px-8">
      <div className="flex items-start gap-2 rounded-2xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-xs leading-relaxed text-destructive">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
        <div>
          <p className="font-semibold">{t("db.title")}</p>
          <p className="mt-0.5 opacity-90">{status.message}</p>
        </div>
      </div>
    </div>
  );
}