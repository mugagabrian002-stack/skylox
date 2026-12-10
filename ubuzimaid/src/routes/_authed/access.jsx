import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useAuth } from "@/lib/AuthContext";
import { useI18n } from "@/lib/i18n";
import { formatDateTime } from "@/lib/format";
import { listMyAccessLogs } from "@/lib/server-fns";
import PageHeader from "@/components/app/PageHeader";

export const Route = createFileRoute("/_authed/access")({
  head: () => ({ meta: [{ title: "Access history · Ubuzima ID" }] }),
  component: AccessPage
});

const ACTION_STYLES = {
  view: "bg-muted text-foreground",
  verify: "bg-primary/10 text-primary",
  update: "bg-chart-3/10 text-chart-3",
  issue: "bg-secondary/20 text-secondary-foreground",
  revoke: "bg-destructive/10 text-destructive",
  correction_request: "bg-accent text-accent-foreground"
};

function AccessPage() {
  const { user } = useAuth();
  const { t } = useI18n();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    (async () => {
      const result = await listMyAccessLogs({ data: { limit: 100 } });
      if (cancelled) return;
      setLogs(result);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader title={t("access.title")} subtitle={t("access.subtitle")} />

      <div className="rounded-2xl border border-border bg-card p-6">
        {loading ? (
          <div className="space-y-3">
            <div className="h-12 animate-pulse rounded-2xl bg-muted" />
            <div className="h-12 animate-pulse rounded-2xl bg-muted" />
            <div className="h-12 animate-pulse rounded-2xl bg-muted" />
          </div>
        ) : logs.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">{t("access.empty")}</p>
        ) : (
          <ul className="divide-y divide-border">
            {logs.map((log) => (
              <li key={log.id} className="flex flex-wrap items-start justify-between gap-3 py-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-1 text-[0.65rem] font-semibold uppercase tracking-wide ${
                        ACTION_STYLES[log.action] ?? ACTION_STYLES.view
                      }`}
                    >
                      {t(`access.action.${log.action}`)}
                    </span>
                    <span className="text-xs text-muted-foreground">{t(`purpose.${log.purpose}`)}</span>
                  </div>
                  <p className="mt-1.5 text-sm font-semibold">{log.facility || t("access.noFacility")}</p>
                  {log.reason && (
                    <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{log.reason}</p>
                  )}
                </div>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {formatDateTime(log.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}