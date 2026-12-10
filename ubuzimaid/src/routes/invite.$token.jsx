import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Building2, Loader2, ShieldCheck } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { useI18n } from "@/lib/i18n";
import { getFacilityInvite, redeemFacilityInvite } from "@/lib/facility-invite-server-fns";
import BrandMark from "@/components/site/BrandMark";
import LanguageToggle from "@/components/site/LanguageToggle";

export const Route = createFileRoute("/invite/$token")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Hospital invitation · Ubuzima ID" },
      { name: "robots", content: "noindex, nofollow" }
    ]
  }),
  component: InvitePage
});

const PROBLEM_KEYS = {
  invalid: "invite.invalid",
  used: "invite.used",
  expired: "invite.expired",
  wrong_email: "invite.wrongEmail"
};

function InvitePage() {
  const { token } = Route.useParams();
  const { t } = useI18n();
  const { isAuthenticated, isLoadingAuth, navigateToLogin } = useAuth();
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isLoadingAuth) return undefined;
    if (!isAuthenticated) {
      setLoading(false);
      return undefined;
    }
    let cancelled = false;
    getFacilityInvite({ data: { token } })
      .then((result) => !cancelled && setPreview(result))
      .catch((err) => !cancelled && setError(err?.message || ""))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [isLoadingAuth, isAuthenticated, token]);

  const activate = async () => {
    setBusy(true);
    setError("");
    try {
      const result = await redeemFacilityInvite({ data: { token } });
      if (result.status === "ok") setDone(result);
      else setPreview(result);
    } catch (err) {
      setError(err?.message || t("invite.failed"));
    } finally {
      setBusy(false);
    }
  };

  const problem = preview && preview.status !== "ok" ? preview.status : "";
  const staff = (done ?? preview)?.kind === "clinician";

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <BrandMark className="h-8 w-8 rounded-lg" />
            <p className="font-heading text-sm font-bold tracking-tight">{t("brand.name")}</p>
          </div>
          <LanguageToggle />
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-lg flex-1 items-center px-4 py-10">
        <div className="w-full rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-accent text-primary">
            {done ? <ShieldCheck className="h-5 w-5" /> : <Building2 className="h-5 w-5" />}
          </span>
          <h1 className="mt-4 font-heading text-xl font-bold tracking-tight">
            {t(staff ? "invite.staffTitle" : "invite.title")}
          </h1>

          {loading ? (
            <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              {t("common.loading")}
            </p>
          ) : done ? (
            <>
              <p className="mt-2 text-sm font-semibold text-foreground">
                {t(staff ? "invite.staffDone" : "invite.done")}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {done.facilityName} · {t(staff ? "invite.staffDoneBody" : "invite.doneBody")}
              </p>
              <Link
                to={staff ? "/lookup" : "/facility"}
                className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-primary px-5 py-2.5 text-xs font-semibold text-primary-foreground"
              >
                {t(staff ? "invite.goLookup" : "invite.goFacility")}
              </Link>
            </>
          ) : !isAuthenticated ? (
            <>
              <p className="mt-2 text-sm text-muted-foreground">{t("invite.signInBody")}</p>
              <div className="mt-5 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => navigateToLogin()}
                  className="inline-flex items-center gap-1.5 rounded-full bg-primary px-5 py-2.5 text-xs font-semibold text-primary-foreground"
                >
                  {t("invite.signIn")}
                </button>
                <Link
                  to="/register"
                  search={{ returnTo: `/invite/${token}` }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border px-5 py-2.5 text-xs font-semibold transition-colors hover:bg-muted"
                >
                  {t("invite.createAccount")}
                </Link>
              </div>
            </>
          ) : problem ? (
            <p className="mt-2 rounded-2xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
              {t(PROBLEM_KEYS[problem] ?? "invite.invalid")}
            </p>
          ) : preview ? (
            <>
              <p className="mt-2 text-sm text-muted-foreground">
                {t(staff ? "invite.staffSubtitle" : "invite.subtitle")}
              </p>
              <p className="mt-4 text-[0.6rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                {t("invite.facility")}
              </p>
              <p className="mt-1 font-heading text-base font-semibold">
                {preview.facilityName || t("common.notSet")}
              </p>
              <button
                type="button"
                onClick={activate}
                disabled={busy}
                className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-primary px-5 py-2.5 text-xs font-semibold text-primary-foreground disabled:opacity-50"
              >
                {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ShieldCheck className="h-3.5 w-3.5" />}
                {busy ? t("invite.activating") : t(staff ? "invite.staffActivate" : "invite.activate")}
              </button>
            </>
          ) : null}

          {error && (
            <p className="mt-4 rounded-2xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
              {error}
            </p>
          )}
        </div>
      </main>
    </div>
  );
}