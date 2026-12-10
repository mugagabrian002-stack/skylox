import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { KeyRound, Loader2, LockKeyhole, Search } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/lib/AuthContext";
import { useI18n } from "@/lib/i18n";
import { isSuperAdmin } from "@/lib/super-admin";
import { formatDateTime } from "@/lib/format";
import {
  freezeProfileAccess,
  issueRecoveryCode,
  searchRecoveryProfiles
} from "@/lib/recovery-server-fns";
import PageHeader from "@/components/app/PageHeader";

export const Route = createFileRoute("/_authed/recovery")({
  head: () => ({ meta: [{ title: "Account recovery · Ubuzima ID" }] }),
  component: RecoveryPage
});

const CHIP = "rounded-full bg-muted px-2.5 py-1 text-[0.65rem] font-semibold text-muted-foreground";

function RecoveryPage() {
  const { user } = useAuth();
  const { t } = useI18n();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState(null);
  const [busy, setBusy] = useState("");
  const [issued, setIssued] = useState(null);

  if (!isSuperAdmin(user)) {
    return (
      <div className="rounded-2xl border border-border bg-card px-6 py-16 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
          <LockKeyhole className="h-6 w-6" />
        </span>
        <h1 className="mt-5 font-heading text-2xl tracking-tight">{t("recovery.forbidden")}</h1>
      </div>
    );
  }

  const search = async (event) => {
    event.preventDefault();
    setBusy("search");
    try {
      const result = await searchRecoveryProfiles({ data: { query } });
      setResults(result.results ?? []);
    } catch (error) {
      toast.error(error?.message || t("recovery.failed"));
    } finally {
      setBusy("");
    }
  };

  const freeze = async (profile) => {
    if (!window.confirm(t("recovery.freezeConfirm"))) return;
    setBusy(profile.id);
    try {
      const result = await freezeProfileAccess({ data: { profile_id: profile.id } });
      if (result.status !== "ok") throw new Error(t("recovery.failed"));
      toast.success(t("recovery.freezeDone"));
      setResults((rows) =>
        (rows ?? []).map((row) =>
          row.id === profile.id ? { ...row, emergencySharing: false, activeCards: 0 } : row
        )
      );
    } catch (error) {
      toast.error(error?.message || t("recovery.failed"));
    } finally {
      setBusy("");
    }
  };

  const issue = async (profile) => {
    setBusy(profile.id);
    try {
      const result = await issueRecoveryCode({ data: { profile_id: profile.id } });
      if (result.status !== "ok") throw new Error(t("recovery.failed"));
      setIssued(result);
    } catch (error) {
      toast.error(error?.message || t("recovery.failed"));
    } finally {
      setBusy("");
    }
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader title={t("recovery.title")} subtitle={t("recovery.subtitle")} />

      <form onSubmit={search} className="flex flex-wrap gap-2">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t("recovery.searchPlaceholder")}
          minLength={2}
          required
          className="h-11 min-w-0 flex-1 rounded-full border border-input bg-card px-4 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
        />
        <button
          type="submit"
          disabled={busy === "search"}
          className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
        >
          {busy === "search" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
          {t("recovery.search")}
        </button>
      </form>

      {issued && (
        <div className="rounded-2xl border border-secondary/50 bg-secondary/10 p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                {t("recovery.codeTitle")}
              </p>
              <p className="mt-2 font-mono text-2xl font-bold tracking-[0.16em]">{issued.code}</p>
              <p className="mt-2 text-xs text-muted-foreground">
                {issued.fullName} · {issued.healthId}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIssued(null)}
              className="rounded-full border border-border bg-card px-3 py-1.5 text-xs font-semibold"
            >
              {t("common.close")}
            </button>
          </div>
          <p className="mt-4 text-xs leading-relaxed text-foreground/80">{t("recovery.codeBody")}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {t("recovery.codeExpires")} {formatDateTime(issued.expiresAt)}
          </p>
        </div>
      )}

      {results && results.length === 0 && (
        <p className="rounded-2xl border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">
          {t("recovery.noResults")}
        </p>
      )}

      {results && results.length > 0 && (
        <ul className="space-y-3">
          {results.map((profile) => (
            <li key={profile.id} className="rounded-2xl border border-border bg-card p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="font-heading text-base font-semibold tracking-tight">{profile.fullName}</p>
                  <p className="font-mono text-xs text-muted-foreground">{profile.healthId}</p>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    <span className={CHIP}>
                      {profile.verified ? t("dash.verified") : t("dash.notVerified")}
                    </span>
                    <span className={CHIP}>
                      {profile.emergencySharing ? t("recovery.sharingOn") : t("recovery.sharingOff")}
                    </span>
                    <span className={CHIP}>
                      {t("recovery.cards")}: {profile.activeCards}
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => freeze(profile)}
                    disabled={busy === profile.id}
                    className="inline-flex items-center gap-1.5 rounded-full border border-destructive/40 px-4 py-2 text-xs font-semibold text-destructive transition-colors hover:bg-destructive/10 disabled:opacity-60"
                  >
                    {t("recovery.freeze")}
                  </button>
                  <button
                    type="button"
                    onClick={() => issue(profile)}
                    disabled={busy === profile.id}
                    className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
                  >
                    <KeyRound className="h-3.5 w-3.5" />
                    {t("recovery.code")}
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <p className="text-xs leading-relaxed text-muted-foreground">{t("recovery.note")}</p>
    </div>
  );
}