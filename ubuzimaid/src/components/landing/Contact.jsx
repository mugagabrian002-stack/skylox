import { Link } from "@tanstack/react-router";
import { ArrowRight, BadgeCheck, PhoneCall, UserRound } from "lucide-react";
import { useI18n } from "@/lib/i18n";

export default function Contact() {
  const { t } = useI18n();

  return (
    <section id="contact" className="border-t border-border bg-muted/40">
      <div className="mx-auto w-full max-w-6xl px-5 py-14 sm:px-6 sm:py-20">
        <div className="max-w-2xl">
          <p className="text-[0.6rem] font-semibold uppercase tracking-[0.22em] text-primary">
            {t("contact.eyebrow")}
          </p>
          <h2 className="mt-3 font-heading text-2xl font-bold leading-tight tracking-tight sm:text-4xl">
            {t("contact.title")}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
            {t("contact.lede")}
          </p>
        </div>

        <div className="mt-8 grid gap-3 sm:mt-10 sm:grid-cols-3 sm:gap-4">
          <div className="flex flex-col rounded-2xl border border-border bg-card p-5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <UserRound className="h-5 w-5" />
            </span>
            <h3 className="mt-4 font-heading text-[0.95rem] font-semibold tracking-tight">
              {t("contact.accountTitle")}
            </h3>
            <p className="mt-1.5 flex-1 text-sm leading-relaxed text-muted-foreground">
              {t("contact.accountBody")}
            </p>
            <Link
              to="/login"
              className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
            >
              {t("contact.accountCta")}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="flex flex-col rounded-2xl border border-border bg-card p-5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <BadgeCheck className="h-5 w-5" />
            </span>
            <h3 className="mt-4 font-heading text-[0.95rem] font-semibold tracking-tight">
              {t("contact.clinicianTitle")}
            </h3>
            <p className="mt-1.5 flex-1 text-sm leading-relaxed text-muted-foreground">
              {t("contact.clinicianBody")}
            </p>
            <Link
              to="/clinician"
              className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
            >
              {t("contact.clinicianCta")}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="flex flex-col rounded-2xl border border-destructive/25 bg-card p-5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
              <PhoneCall className="h-5 w-5" />
            </span>
            <h3 className="mt-4 font-heading text-[0.95rem] font-semibold tracking-tight">
              {t("contact.emergencyTitle")}
            </h3>
            <p className="mt-1.5 flex-1 text-sm leading-relaxed text-muted-foreground">
              {t("contact.emergencyBody")}
            </p>
            <a
              href="tel:112"
              className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-destructive hover:underline"
            >
              {t("contact.emergencyCta")}
              <ArrowRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}