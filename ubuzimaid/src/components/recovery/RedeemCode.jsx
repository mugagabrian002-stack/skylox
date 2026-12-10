import { useState } from "react";
import { KeyRound, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { redeemRecoveryCode } from "@/lib/recovery-server-fns";

const MESSAGES = {
  invalid: "recovery.redeemInvalid",
  used: "recovery.redeemUsed",
  expired: "recovery.redeemExpired",
  has_profile: "recovery.redeemHasProfile"
};

// For someone who lost their old account: a new account can take the record
// back with the one-time code a super admin hands over in person.
export default function RedeemCode({ onRecovered }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [healthId, setHealthId] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      const result = await redeemRecoveryCode({ data: { health_id: healthId, code } });
      if (result.status === "ok") {
        toast.success(t("recovery.redeemOk"));
        onRecovered?.();
        return;
      }
      toast.error(t(MESSAGES[result.status] ?? "recovery.failed"));
    } catch (error) {
      toast.error(error?.message || t("recovery.failed"));
    } finally {
      setBusy(false);
    }
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-5 inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-xs font-semibold transition-colors hover:bg-muted"
      >
        <KeyRound className="h-3.5 w-3.5" />
        {t("recovery.redeemTitle")}
      </button>
    );
  }

  return (
    <form
      onSubmit={submit}
      className="mx-auto mt-6 max-w-md space-y-3 rounded-2xl border border-border bg-muted/40 p-4 text-left"
    >
      <p className="text-xs leading-relaxed text-muted-foreground">{t("recovery.redeemBody")}</p>
      <input
        value={healthId}
        onChange={(event) => setHealthId(event.target.value)}
        placeholder={t("recovery.redeemHealthId")}
        required
        className="h-11 w-full rounded-xl border border-input bg-card px-3.5 font-mono text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
      />
      <input
        value={code}
        onChange={(event) => setCode(event.target.value)}
        placeholder={t("recovery.redeemCode")}
        required
        className="h-11 w-full rounded-xl border border-input bg-card px-3.5 font-mono text-sm uppercase tracking-[0.12em] outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
      />
      <button
        type="submit"
        disabled={busy}
        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
      >
        {busy && <Loader2 className="h-4 w-4 animate-spin" />}
        {t("recovery.redeem")}
      </button>
    </form>
  );
}