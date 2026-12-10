import { Link } from "@tanstack/react-router";
import { AlertCircle, CheckCircle2, CreditCard, Info, ShieldAlert } from "lucide-react";
import { useI18n } from "@/lib/i18n";

// Plain-language notices built from the profile the server already returned.
// Nothing here is stored or invented.
export default function Notices({ profile, activeCard, percent }) {
  const { t } = useI18n();
  const items = [];

  if (!profile.public_emergency_enabled) {
    items.push({
      tone: "alert",
      icon: ShieldAlert,
      text: t("dash.noticeConsent"),
      href: "/profile"
    });
  }
  if (percent < 100) {
    items.push({ tone: "info", icon: Info, text: t("dash.noticeProfile"), href: "/profile" });
  }
  if (!profile.verified) {
    items.push({ tone: "info", icon: AlertCircle, text: t("dash.noticeVerify") });
  }
  if (!activeCard) {
    items.push({ tone: "info", icon: CreditCard, text: t("dash.noticeCard") });
  }

  if (items.length === 0) {
    return (
      <div className="flex items-start gap-2.5 rounded-2xl border border-primary/20 bg-primary/[0.04] px-4 py-3">
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
        <p className="text-[0.8rem] leading-relaxed text-foreground">{t("dash.allGood")}</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <p className="text-[0.6rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
        {t("dash.notices")}
      </p>
      <ul className="space-y-2">
        {items.map((item) => (
          <li
            key={item.text}
            className={`flex items-start gap-2.5 rounded-2xl border px-4 py-3 ${
              item.tone === "alert"
                ? "border-destructive/25 bg-destructive/[0.04]"
                : "border-border bg-card"
            }`}
          >
            <item.icon
              className={`mt-0.5 h-4 w-4 shrink-0 ${
                item.tone === "alert" ? "text-destructive" : "text-muted-foreground"
              }`}
            />
            <div className="min-w-0 flex-1">
              <p className="text-[0.8rem] leading-relaxed">{item.text}</p>
              {item.href && (
                <Link
                  to={item.href}
                  className="mt-1 inline-block text-[0.75rem] font-semibold text-primary hover:underline"
                >
                  {t("dash.qaProfile")}
                </Link>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}