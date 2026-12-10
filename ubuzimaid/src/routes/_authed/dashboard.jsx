import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Copy, IdCard, MessageSquare, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/lib/AuthContext";
import { useI18n } from "@/lib/i18n";
import { formatDateTime } from "@/lib/format";
import { getMyDashboard, reportLostCard, requestCorrection } from "@/lib/server-fns";
import CardQrPanel from "@/components/health/CardQrPanel";
import PageHeader from "@/components/app/PageHeader";
import SectionCard from "@/components/ui-kit/SectionCard";
import EmptyState from "@/components/ui-kit/EmptyState";
import ConfirmDialog from "@/components/ui-kit/ConfirmDialog";
import DashboardWelcome from "@/components/dashboard/DashboardWelcome";
import Notices from "@/components/dashboard/Notices";
import QuickActions from "@/components/dashboard/QuickActions";
import StatusColumn from "@/components/dashboard/StatusColumn";
import RedeemCode from "@/components/recovery/RedeemCode";

export const Route = createFileRoute("/_authed/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard · Ubuzima ID" }] }),
  component: DashboardPage
});

const CARD_STATUS = {
  active: "bg-primary/10 text-primary",
  lost: "bg-destructive/10 text-destructive",
  revoked: "bg-destructive/10 text-destructive",
  replaced: "bg-muted text-muted-foreground"
};

function DashboardPage() {
  const { user } = useAuth();
  const { t } = useI18n();
  const [data, setData] = useState({ profile: null, cards: [], logs: [] });
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [lostTarget, setLostTarget] = useState(null);
  const [revoking, setRevoking] = useState(false);

  const load = async () => {
    const result = await getMyDashboard();
    setData(result);
    setLoading(false);
  };

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    (async () => {
      const result = await getMyDashboard();
      if (cancelled) return;
      setData(result);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  const copyId = async () => {
    try {
      await navigator.clipboard.writeText(data.profile.health_id);
      toast.success(t("common.copied"));
    } catch {
      /* clipboard unavailable */
    }
  };

  const confirmReportLost = async () => {
    if (!lostTarget) return;
    setRevoking(true);
    try {
      const result = await reportLostCard({ data: { card_id: lostTarget.id } });
      if (result.status === "ok") {
        toast.success(t("card.reported"));
        setLostTarget(null);
        load();
      } else {
        toast.error(t("card.reportFailed"));
      }
    } finally {
      setRevoking(false);
    }
  };

  const sendCorrection = async (event) => {
    event.preventDefault();
    setSending(true);
    try {
      const result = await requestCorrection({ data: { message } });
      if (result.status === "ok") {
        toast.success(t("dash.correctionSent"));
        setMessage("");
      } else if (result.status === "not_enabled") {
        toast.error(t("dash.correctionNotEnabled"));
      } else {
        toast.error(t("dash.correctionFailed"));
      }
    } catch (error) {
      toast.error(error?.message || t("dash.correctionFailed"));
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-32 animate-pulse rounded-2xl bg-muted" />
        <div className="h-20 animate-pulse rounded-2xl bg-muted" />
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="h-72 animate-pulse rounded-2xl bg-muted" />
          <div className="h-72 animate-pulse rounded-2xl bg-muted" />
        </div>
      </div>
    );
  }

  const { profile, cards, logs } = data;

  if (data.error) {
    return (
      <div className="space-y-6">
        <PageHeader title={t("dash.title")} subtitle={t("dash.subtitle")} />
        <p className="rounded-2xl border border-destructive/30 bg-destructive/5 px-5 py-8 text-center text-sm leading-relaxed text-destructive">
          {data.error}
        </p>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="space-y-6">
        <PageHeader title={t("dash.title")} subtitle={t("dash.subtitle")} />
        <EmptyState
          icon={IdCard}
          title={t("dash.emptyTitle")}
          body={t("dash.emptyBody")}
          className="bg-card px-5 py-12"
          action={
            <Link
              to="/onboarding"
              className="group inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
            >
              {t("dash.emptyCta")}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          }
        />
        <div className="rounded-2xl border border-border bg-card p-5">
          <RedeemCode onRecovered={load} />
        </div>
      </div>
    );
  }

  const checks = [
    Boolean(profile.full_name),
    Boolean(profile.date_of_birth),
    Boolean(profile.phone),
    Boolean(profile.district),
    Boolean(profile.blood_group) && profile.blood_group !== "unknown",
    Boolean(profile.allergies_status) && profile.allergies_status !== "unknown",
    Boolean(profile.conditions),
    Boolean(profile.medications),
    (profile.emergency_contacts ?? []).length > 0
  ];
  const done = checks.filter(Boolean).length;
  const percent = Math.round((done / checks.length) * 100);
  const activeCard = cards.find((card) => card.status === "active");

  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardWelcome user={user} profile={profile} activeCard={activeCard} />

      <Notices profile={profile} activeCard={activeCard} percent={percent} />

      <QuickActions />

      <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr] lg:gap-6">
        <div id="my-card" className="space-y-3 scroll-mt-24">
          <CardQrPanel profile={profile} card={activeCard} />
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3">
            <p className="max-w-xs text-[0.75rem] leading-relaxed text-muted-foreground">
              {t("dash.cardHint")}
            </p>
            <button
              type="button"
              onClick={copyId}
              className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-semibold transition-colors hover:bg-muted"
            >
              <Copy className="h-3.5 w-3.5" />
              {t("common.copy")}
            </button>
          </div>
        </div>

        <StatusColumn profile={profile} percent={percent} done={done} total={checks.length} />
      </div>

      <SectionCard title={t("card.title")} subtitle={t("card.issuedByClinician")} bodyClassName="px-5 py-3">
        {cards.length === 0 ? (
          <p className="py-4 text-sm text-muted-foreground">{t("card.none")}</p>
        ) : (
          <ul className="divide-y divide-border">
            {cards.map((card) => (
              <li key={card.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <div className="min-w-0">
                  <p className="font-mono text-sm font-semibold">{card.serial || "—"}</p>
                  <p className="text-xs text-muted-foreground">
                    {t("card.issued")} {formatDateTime(card.issuedAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-1 text-[0.6rem] font-semibold uppercase tracking-wide ${
                      CARD_STATUS[card.status] ?? CARD_STATUS.replaced
                    }`}
                  >
                    {card.status || "—"}
                  </span>
                  {card.status === "active" && (
                    <button
                      type="button"
                      onClick={() => setLostTarget(card)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-destructive/40 px-3 py-1.5 text-xs font-semibold text-destructive transition-colors hover:bg-destructive/10"
                    >
                      <ShieldAlert className="h-3.5 w-3.5" />
                      {t("card.reportLost")}
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
        {activeCard && (
          <p className="pb-2 pt-1 text-xs leading-relaxed text-muted-foreground">{t("card.activeNote")}</p>
        )}
      </SectionCard>

      <div className="grid gap-4 lg:grid-cols-2 lg:gap-6">
        <SectionCard id="correction" title={t("dash.correction")} subtitle={t("dash.correctionHint")}>
          <form onSubmit={sendCorrection} className="space-y-3">
            <textarea
              rows={3}
              required
              minLength={5}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder={t("dash.correctionPlaceholder")}
              className="w-full rounded-xl border border-input bg-card px-3.5 py-2.5 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
            />
            <button
              type="submit"
              disabled={sending || message.trim().length < 5}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50 sm:w-auto"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              {sending ? t("common.saving") : t("dash.correctionSend")}
            </button>
          </form>
        </SectionCard>

        <SectionCard
          title={t("dash.recent")}
          bodyClassName="px-5 py-2"
          action={
            <Link to="/access" className="text-xs font-semibold text-primary hover:underline">
              {t("dash.viewAll")}
            </Link>
          }
        >
          {logs.length === 0 ? (
            <p className="py-4 text-sm text-muted-foreground">{t("dash.noAccess")}</p>
          ) : (
            <ul className="divide-y divide-border">
              {logs.map((log) => (
                <li key={log.id} className="flex items-center justify-between gap-4 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-[0.8rem] font-semibold">
                      {t(`access.action.${log.action}`)}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {log.reason || t(`purpose.${log.purpose}`)}
                    </p>
                  </div>
                  <span className="shrink-0 text-[0.7rem] text-muted-foreground">
                    {formatDateTime(log.createdAt)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>

      <ConfirmDialog
        open={Boolean(lostTarget)}
        onOpenChange={(open) => !open && setLostTarget(null)}
        title={t("card.reportLost")}
        description={t("card.reportLostConfirm")}
        confirmLabel={t("card.reportLost")}
        destructive
        busy={revoking}
        onConfirm={confirmReportLost}
      />
    </div>
  );
}