import { useCallback, useEffect, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Camera, ScanLine, Search, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/lib/AuthContext";
import { useI18n } from "@/lib/i18n";
import { getMyClinicianAccess, lookupPatient, resolveLookupQr } from "@/lib/server-fns";
import { isNationalAdmin } from "@/lib/super-admin";
import PageHeader from "@/components/app/PageHeader";
import QrScanner from "@/components/health/QrScanner";
import LookupResult from "@/components/lookup/LookupResult";

export const Route = createFileRoute("/_authed/lookup")({
  head: () => ({ meta: [{ title: "Patient lookup · Ubuzima ID" }] }),
  component: LookupPage
});

const PURPOSES = ["emergency", "consultation", "verification", "pharmacy", "other"];

const inputClass =
  "w-full rounded-xl border border-input bg-card px-3.5 py-2.5 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15";
const labelClass =
  "mb-1.5 block text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground";

function LookupPage() {
  const { user } = useAuth();
  const { t } = useI18n();
  const [access, setAccess] = useState(null);
  const [checking, setChecking] = useState(true);
  const [healthId, setHealthId] = useState("");
  const [purpose, setPurpose] = useState("consultation");
  const [reason, setReason] = useState("");
  // The camera starts as soon as an authorised user reaches the scan view.
  const [scanning, setScanning] = useState(true);
  const [busy, setBusy] = useState(false);
  const [errorKey, setErrorKey] = useState(null);
  const [result, setResult] = useState(null);
  const manualRef = useRef(null);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    (async () => {
      const application = await getMyClinicianAccess();
      if (cancelled) return;
      setAccess(application);
      setChecking(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  // Leaving the tab is leaving the scan view: the camera stops rather than
  // watching in the background.
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) setScanning(false);
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  const authorized = isNationalAdmin(user) || access?.status === "approved";

  const purposeRef = useRef(purpose);
  purposeRef.current = purpose;
  const reasonRef = useRef(reason);
  reasonRef.current = reason;

  const runLookup = async (rawId) => {
    const id = (rawId ?? healthId).trim();
    if (!id) return;
    setScanning(false);
    setBusy(true);
    setErrorKey(null);
    try {
      const response = await lookupPatient({
        data: { health_id: id, purpose, reason }
      });
      applyResult(response);
    } catch (error) {
      toast.error(error?.message || "Something went wrong");
    } finally {
      setBusy(false);
    }
  };

  // Both paths share one response handler, so a scan and a typed ID answer the
  // same way for every permission, consent and audit outcome.
  function applyResult(response) {
    if (response.status === "ok") {
      setResult(response);
      toast.success(t("lookup.logged"));
      return;
    }
    if (response.status === "not_found") setErrorKey("lookup.notFound");
    else if (response.status === "credential_pending") setErrorKey("lookup.credentialPending");
    else if (response.status === "invalid_qr") setErrorKey("lookup.qrInvalid");
    else if (response.status === "expired_qr") setErrorKey("lookup.qrExpired");
    else setErrorKey("lookup.notAuthorizedBody");
  }

  // A scan is only an identifier: the server resolves it, checks this user's
  // professional credential and logs the access exactly like a typed ID.
  const handleScan = useCallback(
    async (text) => {
      setScanning(false);
      const scanned = String(text ?? "").trim();
      const match = scanned.toUpperCase().match(/UBZ-RW-[A-Z0-9]{4}-[A-Z0-9]{4}/);
      setBusy(true);
      setErrorKey(null);
      try {
        if (match) {
          setHealthId(match[0]);
          applyResult(
            await lookupPatient({
              data: { health_id: match[0], purpose: purposeRef.current, reason: reasonRef.current }
            })
          );
          return;
        }
        applyResult(
          await resolveLookupQr({
            data: { code: scanned, purpose: purposeRef.current, reason: reasonRef.current }
          })
        );
      } catch (error) {
        toast.error(error?.message || "Something went wrong");
      } finally {
        setBusy(false);
      }
    },
    [t]
  );

  if (checking) {
    return (
      <div className="space-y-4">
        <div className="h-9 w-56 animate-pulse rounded-full bg-muted" />
        <div className="h-48 animate-pulse rounded-2xl bg-muted" />
      </div>
    );
  }

  if (!authorized) {
    return (
      <div className="space-y-5 sm:space-y-6">
        <PageHeader title={t("lookup.title")} subtitle={t("lookup.subtitle")} />
        <div className="rounded-2xl border border-border bg-card px-6 py-14 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-secondary/20 text-secondary-foreground">
            <ShieldAlert className="h-6 w-6" />
          </span>
          <h2 className="mt-5 font-heading text-2xl tracking-tight">
            {t("lookup.notAuthorizedTitle")}
          </h2>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
            {t("lookup.notAuthorizedBody")}
          </p>
          <Link
            to="/clinician"
            className="mt-7 inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            {t("lookup.notAuthorizedCta")}
          </Link>
        </div>
      </div>
    );
  }

  if (result) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setResult(null);
              setHealthId("");
              setReason("");
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-xs font-semibold transition-colors hover:bg-muted"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {t("lookup.back")}
          </button>
          <p className="text-xs text-muted-foreground">{t("lookup.logged")}</p>
        </div>
        <LookupResult
          profile={result.profile}
          cards={result.cards}
          facilityName={result.facilityName}
          onChanged={(profile) => setResult({ ...result, profile })}
        />
      </div>
    );
  }

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader title={t("lookup.title")} subtitle={t("lookup.subtitle")} />

      {errorKey && (
        <p
          role="alert"
          className="rounded-xl bg-destructive/10 px-3.5 py-2.5 text-xs leading-relaxed text-destructive"
        >
          {t(errorKey)}
        </p>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        <form
          className="order-2 space-y-4 rounded-2xl border border-border bg-card p-5 sm:p-6"
          onSubmit={(event) => {
            event.preventDefault();
            runLookup();
          }}
        >
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-muted text-foreground">
              <Search className="h-4 w-4" />
            </span>
            <p className="text-sm font-semibold">{t("lookup.optionManual")}</p>
          </div>

          <div>
            <label htmlFor="health-id" className={labelClass}>
              {t("lookup.idLabel")}
            </label>
            <input
              id="health-id"
              ref={manualRef}
              value={healthId}
              onFocus={() => setScanning(false)}
              onChange={(event) => setHealthId(event.target.value)}
              placeholder="UBZ-RW-XXXX-XXXX"
              autoComplete="off"
              className={`${inputClass} font-mono uppercase tracking-[0.12em]`}
            />
          </div>
          <div>
            <label htmlFor="purpose" className={labelClass}>
              {t("lookup.purpose")}
            </label>
            <select
              id="purpose"
              value={purpose}
              onChange={(event) => setPurpose(event.target.value)}
              className={inputClass}
            >
              {PURPOSES.map((item) => (
                <option key={item} value={item}>
                  {t(`purpose.${item}`)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="reason" className={labelClass}>
              {t("lookup.reason")} · {t("common.optional")}
            </label>
            <input
              id="reason"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              className={inputClass}
            />
          </div>

          <button
            type="submit"
            disabled={busy || !healthId.trim()}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
          >
            <Search className="h-4 w-4" />
            {busy ? t("common.loading") : t("lookup.button")}
          </button>
        </form>

        <div className="order-1 rounded-2xl border border-border bg-card p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="flex items-center gap-2 text-sm font-semibold">
                <ScanLine className="h-4 w-4 shrink-0 text-primary" />
                {t("lookup.optionScan")}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{t("camera.why")}</p>
            </div>
            <button
              type="button"
              onClick={() => setScanning((value) => !value)}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-border px-3 text-xs font-semibold transition-colors hover:bg-muted"
            >
              <Camera className="h-3.5 w-3.5" />
              {scanning ? t("lookup.stop") : t("camera.start")}
            </button>
          </div>

          <div className="mt-4">
            {scanning ? (
              <>
                <QrScanner onResult={handleScan} />
                <p className="mt-3 text-center text-xs leading-relaxed text-muted-foreground">
                  {t("lookup.scanning")}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setScanning(false);
                    manualRef.current?.focus();
                  }}
                  className="mt-2 w-full rounded-full py-2 text-xs font-semibold text-primary underline-offset-4 hover:underline"
                >
                  {t("lookup.switchManual")}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setScanning(true)}
                className="flex aspect-square w-full flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border bg-muted/40 transition-colors hover:bg-muted"
              >
                <ScanLine className="h-8 w-8 text-muted-foreground" />
                <span className="max-w-[16rem] px-4 text-center text-xs leading-relaxed text-muted-foreground">
                  {t("camera.paused")}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}