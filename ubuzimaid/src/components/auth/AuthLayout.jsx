import BrandMark from "@/components/site/BrandMark";
import LanguageToggle from "@/components/site/LanguageToggle";
import { useI18n } from "@/lib/i18n";

// Full-screen shell shared by the auth pages; it sets its own color tokens so it stays readable under any theme.
export function AuthLayout({ icon: Icon, title, subtitle, footer, children }) {
  const { t } = useI18n();

  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 -top-24 h-64 overflow-hidden">
        <div className="mx-auto h-full w-[36rem] max-w-full rounded-full bg-primary/10 blur-3xl" />
      </div>

      <div className="relative mx-auto flex min-h-screen w-full max-w-md flex-col px-4 py-6 sm:py-10">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <BrandMark className="h-9 w-9" />
            <div className="leading-tight">
              <p className="font-heading text-sm font-bold tracking-tight">{t("brand.name")}</p>
              <p className="text-[0.6rem] uppercase tracking-[0.18em] text-muted-foreground">
                {t("brand.sub")}
              </p>
            </div>
          </div>
          <LanguageToggle />
        </div>

        <div className="flex flex-1 flex-col justify-center py-8">
          <div className="mb-6 text-center">
            <span className="mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/20">
              <Icon className="h-6 w-6" aria-hidden="true" />
            </span>
            <h1 className="font-heading text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
            {subtitle && (
              <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
                {subtitle}
              </p>
            )}
          </div>

          <div className="rounded-3xl border border-border/80 bg-card p-6 text-card-foreground shadow-xl shadow-primary/5 sm:p-7">
            {children}
          </div>

          {footer && <p className="mt-6 text-center text-sm text-muted-foreground">{footer}</p>}
        </div>
      </div>
    </div>
  );
}