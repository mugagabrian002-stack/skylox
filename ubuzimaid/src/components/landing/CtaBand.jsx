import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { useI18n } from "@/lib/i18n";

export default function CtaBand() {
  const { t } = useI18n();

  return (
    <section className="mx-auto w-full max-w-6xl px-5 pb-14 sm:px-6 sm:pb-20">
      <div className="rounded-2xl border border-border bg-card px-6 py-10 text-foreground sm:px-12 sm:py-14">
        <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-heading text-2xl font-bold leading-tight tracking-tight sm:text-3xl">
              {t("cta.title")}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
              {t("cta.lede")}
            </p>
          </div>
          <Link
            to="/register"
            className="group inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-full bg-primary px-6 py-3.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 sm:w-auto"
          >
            {t("cta.button")}
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </div>
    </section>
  );
}