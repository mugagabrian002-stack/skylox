import { Link } from "@tanstack/react-router";
import { ArrowRight, Download } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import HealthIdCard from "@/components/health/HealthIdCard";
import QrCode from "@/components/health/QrCode";
import StarOfLife from "@/components/health/StarOfLife";

// Shown right after the ID card form is saved: the unique card, its QR code,
// and the way back into the form.
export default function ProfileSaved({ profile, scanUrl, onEdit }) {
  const { t } = useI18n();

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
      link.download = `${profile.health_id}-qr.png`;
      link.click();
    } catch {
      toast.error(t("card.downloadFailed"));
    }
  };

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-2xl border border-primary/20 bg-card p-5 sm:p-6">
        <StarOfLife className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 opacity-[0.07]" />
        <div className="relative flex items-start gap-4">
          <span className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white shadow-sm ring-1 ring-[#D70000]/15">
            <StarOfLife className="h-7 w-7" />
          </span>
          <div>
            <h2 className="font-heading text-2xl tracking-tight">{t("id.readyTitle")}</h2>
            <p className="mt-1 max-w-lg text-sm leading-relaxed text-muted-foreground">
              {t("id.readyBody")}
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <HealthIdCard
          name={profile.full_name}
          healthId={profile.health_id}
          bloodGroup={profile.blood_group === "unknown" ? "—" : profile.blood_group}
          verified={Boolean(profile.verified)}
          qrValue={scanUrl}
          qrSlot={
            <div className="flex h-[148px] w-[148px] items-center justify-center rounded-xl border border-dashed border-slate-300 p-3 text-center text-[0.55rem] font-semibold uppercase leading-tight tracking-[0.12em] text-slate-500">
              {t("id.noQr")}
            </div>
          }
        />

        <div className="rounded-2xl border border-border bg-card p-5">
          {scanUrl ? (
            <div className="flex items-center gap-4">
              <div className="rounded-xl bg-white p-2.5 shadow-sm ring-1 ring-black/10">
                <QrCode value={scanUrl} size={128} color="#000000" />
              </div>
              <div className="min-w-0">
                <p className="text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                  {t("card.idLabel")}
                </p>
                <p className="font-mono text-sm font-semibold">{profile.health_id}</p>
                <button
                  type="button"
                  onClick={download}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-semibold transition-colors hover:bg-muted"
                >
                  <Download className="h-3.5 w-3.5" />
                  {t("card.download")}
                </button>
              </div>
            </div>
          ) : (
            <p className="text-sm leading-relaxed text-muted-foreground">{t("id.readyNoQr")}</p>
          )}
          <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
            {profile.public_emergency_enabled ? t("card.qrNote") : t("id.readyNoQr")}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Link
          to="/dashboard"
          className="group inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
        >
          {t("id.toDashboard")}
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
        <button
          type="button"
          onClick={onEdit}
          className="inline-flex items-center rounded-full border border-border px-5 py-2.5 text-sm font-semibold transition-colors hover:bg-muted"
        >
          {t("id.edit")}
        </button>
      </div>
    </div>
  );
}