import { Link } from "@tanstack/react-router";
import { useI18n } from "@/lib/i18n";
import BrandMark from "@/components/site/BrandMark";
import LanguageToggle from "@/components/site/LanguageToggle";

export default function SiteFooter() {
  const { t } = useI18n();

  return (
    <footer className="border-t border-border bg-card">
      <div className="mx-auto w-full max-w-6xl px-5 py-12 sm:px-6 sm:py-14">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <div className="flex items-center gap-2.5">
              <BrandMark className="h-9 w-9" />
              <div className="leading-tight">
                <p className="font-heading text-sm font-bold tracking-tight">{t("brand.name")}</p>
                <p className="text-[0.58rem] uppercase tracking-[0.18em] text-muted-foreground">
                  {t("brand.sub")}
                </p>
              </div>
            </div>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted-foreground">
              {t("footer.tagline")}
            </p>
            <div className="mt-5">
              <LanguageToggle />
            </div>
          </div>

          <div>
            <p className="text-[0.6rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              {t("footer.explore")}
            </p>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <a href="#how" className="text-muted-foreground transition-colors hover:text-foreground">
                  {t("nav.how")}
                </a>
              </li>
              <li>
                <a href="#card" className="text-muted-foreground transition-colors hover:text-foreground">
                  {t("nav.card")}
                </a>
              </li>
              <li>
                <a href="#privacy" className="text-muted-foreground transition-colors hover:text-foreground">
                  {t("nav.privacy")}
                </a>
              </li>
              <li>
                <a href="#faq" className="text-muted-foreground transition-colors hover:text-foreground">
                  {t("nav.faq")}
                </a>
              </li>
            </ul>
          </div>

          <div>
            <p className="text-[0.6rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              {t("footer.account")}
            </p>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link to="/register" className="text-muted-foreground transition-colors hover:text-foreground">
                  {t("nav.create")}
                </Link>
              </li>
              <li>
                <Link to="/login" className="text-muted-foreground transition-colors hover:text-foreground">
                  {t("nav.signin")}
                </Link>
              </li>
              <li>
                <Link to="/clinician" className="text-muted-foreground transition-colors hover:text-foreground">
                  {t("nav.clinicians")}
                </Link>
              </li>
              <li>
                <a href="tel:112" className="text-muted-foreground transition-colors hover:text-foreground">
                  {t("contact.emergencyCta")}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-border pt-5 text-[0.7rem] leading-relaxed text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-xl">{t("footer.disclaimer")}</p>
          <span className="shrink-0">{t("footer.rights")}</span>
        </div>
      </div>
    </footer>
  );
}