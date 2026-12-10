import { motion } from "framer-motion";
import { Activity, Droplets, PhoneCall } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import HealthIdCard from "@/components/health/HealthIdCard";

// What the card looks like, with a sample emergency summary beside it. The card
// here is a sample only; the real code is minted on the patient's dashboard.
export default function ScanPreview() {
  const { t } = useI18n();

  const chips = [
    { icon: Droplets, label: t("card.blood"), value: "O+" },
    { icon: Activity, label: t("scan.allergies"), value: "Penicillin" },
    { icon: PhoneCall, label: t("scan.contacts"), value: "+250 78 ••• 412" }
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
      className="relative mx-auto w-full max-w-[22rem]"
    >
      <div className="rounded-[1.9rem] border border-border bg-card p-3 shadow-sm sm:p-4">
        <HealthIdCard
          name="Uwase Marie"
          healthId="UBZ-RW-8F2K-91QD"
          bloodGroup="O+"
          verified
        />
      </div>

      <div className="mt-3 rounded-2xl border border-border bg-card p-3">
        <p className="text-[0.58rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          {t("hero.previewSub")}
        </p>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {chips.map((chip) => (
            <div key={chip.label} className="rounded-xl bg-muted/70 px-2 py-2">
              <chip.icon className="h-3.5 w-3.5 text-primary" />
              <p className="mt-1 text-[0.55rem] uppercase tracking-[0.1em] text-muted-foreground">
                {chip.label}
              </p>
              <p className="truncate text-[0.72rem] font-semibold">{chip.value}</p>
            </div>
          ))}
        </div>
        <p className="mt-2 text-[0.65rem] leading-relaxed text-muted-foreground">
          {t("data.note")}
        </p>
      </div>
    </motion.div>
  );
}