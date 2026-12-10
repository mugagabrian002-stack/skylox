import { useState } from "react";
import { Download, Loader2, Printer, QrCode as QrIcon } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { createMyCardQr, revealMyCardQr } from "@/lib/server-fns";
import HealthIdCard from "@/components/health/HealthIdCard";
import QrCode from "@/components/health/QrCode";
import PrintableCard from "@/components/health/PrintableCard";

// The card and its real scan code. The code is minted by the server and kept in
// memory only: it is never stored in the browser or in the database. A printed
// card's code stops working when the card is revoked; the patient's own code
// works while emergency sharing stays on.
export default function CardQrPanel({ profile, card }) {
  const { t } = useI18n();
  const [scanUrl, setScanUrl] = useState("");
  const [busy, setBusy] = useState(false);

  const serial = card?.serial || profile.health_id;

  const reveal = async () => {
    setBusy(true);
    try {
      const result = card ? await revealMyCardQr() : await createMyCardQr();
      if (result.status === "ok") {
        setScanUrl(`${window.location.origin}/e/${result.token}`);
      } else if (result.status === "consent_required") {
        toast.error(t("card.consentRequired"));
      } else if (result.status === "no_card" || result.status === "no_profile") {
        toast.error(t("card.noActive"));
      } else {
        toast.error(t("card.qrFailed"));
      }
    } catch (error) {
      toast.error(error?.message || t("card.qrFailed"));
    } finally {
      setBusy(false);
    }
  };

  const download = async () => {
    try {
      const QRCode = (await import("qrcode")).default;
      const dataUrl = await QRCode.toDataURL(scanUrl, {
        width: 720,
        margin: 2,
        color: { dark: "#000000", light: "#ffffff" }
      });
      const link = document.createElement("a");
      link.href = dataUrl;
      link.download = `${serial || "ubuzima"}-qr.png`;
      link.click();
    } catch {
      toast.error(t("card.downloadFailed"));
    }
  };

  return (
    <div className="space-y-4">
      <HealthIdCard
        name={profile.full_name}
        healthId={profile.health_id}
        bloodGroup={profile.blood_group === "unknown" ? "—" : profile.blood_group}
        verified={Boolean(profile.verified)}
        qrValue={scanUrl}
        qrSlot={
          <button
            type="button"
            onClick={reveal}
            disabled={busy}
            className="flex h-[148px] w-[148px] flex-col items-center justify-center gap-1.5 rounded-xl bg-[#D70000] text-white transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {busy ? (
              <Loader2 className="h-6 w-6 animate-spin" />
            ) : (
              <QrIcon className="h-6 w-6" />
            )}
            <span className="px-2 text-center text-[0.55rem] font-semibold uppercase leading-tight tracking-[0.1em]">
              {t("card.showQr")}
            </span>
          </button>
        }
      />

      {!card && (
        <p className="px-1 text-xs leading-relaxed text-muted-foreground">{t("card.digitalNote")}</p>
      )}

      {scanUrl && (
        <div className="rounded-2xl border border-border bg-card p-4">
          <div className="flex flex-col items-center gap-4 sm:flex-row">
            <div className="rounded-xl bg-white p-2.5 shadow-sm">
              <QrCode value={scanUrl} size={148} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                {card ? t("card.serialLabel") : t("card.idLabel")}
              </p>
              <p className="font-mono text-sm font-semibold">{serial || "—"}</p>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{t("card.qrNote")}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={download}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-semibold transition-colors hover:bg-muted"
                >
                  <Download className="h-3.5 w-3.5" />
                  {t("card.download")}
                </button>
                {card && (
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-semibold transition-colors hover:bg-muted"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    {t("card.print")}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {scanUrl && card && (
        <div className="hidden print:block">
          <PrintableCard
            name={profile.full_name}
            healthId={profile.health_id}
            serial={serial}
            scanUrl={scanUrl}
            facilityName=""
          />
        </div>
      )}
    </div>
  );
}