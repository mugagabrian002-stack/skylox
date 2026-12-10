import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle, Loader2, ShieldAlert } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { fetchEmergencyProfile } from "@/lib/server-fns";
import EmergencySummary from "@/components/scan/EmergencySummary";
import LanguageToggle from "@/components/site/LanguageToggle";
import BrandMark from "@/components/site/BrandMark";

export const Route = createFileRoute("/e/$token")({
  head: () => ({
    meta: [
      { title: "Emergency health summary · Ubuzima ID" },
      { name: "robots", content: "noindex, nofollow" }
    ]
  }),
  headers: () => ({ "cache-control": "no-store, no-cache, must-revalidate" }),
  component: ScanPage
});

function ScanPage() {
  const { token } = Route.useParams();
  const { t } = useI18n();
  const [state, setState] = useState({ status: "loading" });

  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      try {
        const result = await fetchEmergencyProfile({ data: { token } });
        if (!cancelled) setState(interpret(result.status, result.payload));
      } catch {
        if (!cancelled) setState({ status: "unavailable" });
      }
    };

    run();
    return () => {
      cancelled = true;
    };
  }, [token]);

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-20 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <BrandMark className="h-8 w-8 rounded-lg" />
            <div className="min-w-0 leading-tight">
              <p className="truncate font-heading text-sm font-bold tracking-tight">
                {t("brand.name")}
              </p>
              <p className="truncate text-[0.58rem] uppercase tracking-[0.16em] text-muted-foreground">
                {t("scan.emergencyCard")}
              </p>
            </div>
          </div>
          <LanguageToggle />
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-4 sm:py-6">
        {state.status === "loading" && (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card px-6 py-16 text-center">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">{t("scan.loading")}</p>
          </div>
        )}

        {state.status === "ok" && <EmergencySummary profile={state.profile} />}

        {state.status !== "loading" && state.status !== "ok" && (
          <div className="rounded-2xl border border-border bg-card px-5 py-12 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
              <ShieldAlert className="h-5 w-5" />
            </span>
            <h1 className="mt-4 font-heading text-xl font-bold tracking-tight">
              {t(`scan.${state.status}Title`)}
            </h1>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
              {t(`scan.${state.status}Body`)}
            </p>
            {state.status === "emergency" && (
              <p className="mx-auto mt-4 flex max-w-sm items-start gap-2 rounded-xl bg-destructive/10 px-3 py-2 text-left text-xs text-destructive">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                {t("scan.callNow")}
              </p>
            )}
            <a
              href="tel:112"
              className="mt-6 flex min-h-[2.9rem] items-center justify-center gap-2 rounded-xl bg-destructive px-4 py-3 text-sm font-semibold text-destructive-foreground transition-colors hover:bg-destructive/90"
            >
              {t("scan.call112")}
            </a>
            <Link
              to="/"
              className="mt-3 inline-flex items-center gap-2 rounded-full border border-border px-5 py-2.5 text-xs font-semibold transition-colors hover:bg-muted"
            >
              {t("scan.about")}
            </Link>
          </div>
        )}

        <p className="mt-5 pb-6 text-center text-[0.7rem] leading-relaxed text-muted-foreground">
          {t("scan.footer")}
        </p>
      </main>
    </div>
  );
}

function pick(source, keys) {
  for (const key of keys) {
    const value = source?.[key];
    if (value !== undefined && value !== null && value !== "") return value;
  }
  return "";
}

function interpret(status, payload) {
  const body = payload ?? {};
  const code = String(body.status ?? body.error ?? "").toLowerCase();

  if (status === 429 || code.includes("rate")) return { status: "rate" };
  if (code.includes("revok") || code.includes("lost")) return { status: "revoked" };
  if (code.includes("disabl")) return { status: "disabled" };
  if (status === 404 || code.includes("invalid") || code.includes("not_found")) {
    return { status: "invalid" };
  }
  if (status >= 500) return { status: "unavailable" };
  if (status !== 200 || !payload) return { status: "unavailable" };

  const source = body.profile ?? body.data ?? body;
  const contacts = pick(source, ["emergency_contacts", "contacts"]) || [];

  return {
    status: "ok",
    profile: {
      name: pick(source, ["display_name", "full_name", "name"]),
      healthId: pick(source, ["health_id", "public_id"]),
      bloodGroup: pick(source, ["blood_group", "bloodGroup"]),
      bloodGroupVerified: source.blood_group_verified === true,
      allergyStatus: pick(source, ["allergies_status", "allergy_status"]),
      allergies: pick(source, ["allergies", "allergy_details", "allergyDetails"]),
      alerts: pick(source, ["alerts", "medical_alerts", "alert_summary"]),
      medications: pick(source, ["medications", "medication_summary", "current_medications"]),
      contacts: Array.isArray(contacts) ? contacts : [],
      location: pick(source, ["location", "address_summary"]),
      lastVerified: pick(source, ["last_verified_at", "verified_at", "lastVerifiedAt"]),
      updatedAt: pick(source, ["updated_at", "updatedAt"]),
      verifiedBy: pick(source, ["verified_by", "verifiedBy"]),
      verified: source.verified === true
    }
  };
}