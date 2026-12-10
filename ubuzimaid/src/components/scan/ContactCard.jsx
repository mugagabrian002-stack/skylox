import { Phone } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { formatRwPhone, phoneHref } from "@/lib/profile-validation";

// One emergency contact on the public scan page. The Call button is a real
// tel: link, so the phone dialer opens and no call is pretended inside the page.
export default function ContactCard({ contact }) {
  const { t } = useI18n();
  const name = String(contact?.name ?? "").trim();
  const relationship = String(contact?.relationship ?? "").trim();
  const href = phoneHref(contact?.phone);

  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <p className="text-[0.95rem] font-semibold leading-tight">{name || t("common.notSet")}</p>
      {relationship && <p className="mt-0.5 text-xs text-muted-foreground">{relationship}</p>}
      {href ? (
        <>
          <p className="mt-2 font-mono text-base tracking-tight">{formatRwPhone(contact?.phone)}</p>
          <a
            href={`tel:${href}`}
            aria-label={`${t("scan.call")} ${name}`.trim()}
            className="mt-3 flex min-h-[2.75rem] items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
          >
            <Phone className="h-4 w-4" />
            {t("scan.call")}
          </a>
        </>
      ) : (
        <p className="mt-2 text-xs text-muted-foreground">{t("scan.noPhone")}</p>
      )}
    </div>
  );
}