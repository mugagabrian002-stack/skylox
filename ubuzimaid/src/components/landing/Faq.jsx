import { useI18n } from "@/lib/i18n";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

const QUESTIONS = [1, 2, 3, 4, 5, 6];

export default function Faq() {
  const { t } = useI18n();

  return (
    <section id="faq" className="mx-auto w-full max-w-6xl px-5 py-14 sm:px-6 sm:py-20">
      <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-14">
        <div>
          <p className="text-[0.6rem] font-semibold uppercase tracking-[0.22em] text-primary">
            {t("faq.eyebrow")}
          </p>
          <h2 className="mt-3 font-heading text-2xl font-bold leading-tight tracking-tight sm:text-4xl">
            {t("faq.title")}
          </h2>
        </div>

        <Accordion type="single" collapsible className="rounded-2xl border border-border bg-card px-5">
          {QUESTIONS.map((n) => (
            <AccordionItem key={n} value={`q${n}`} className="last:border-b-0">
              <AccordionTrigger className="py-4 text-left text-sm font-semibold hover:no-underline">
                {t(`faq.q${n}`)}
              </AccordionTrigger>
              <AccordionContent className="pb-4 text-sm leading-relaxed text-muted-foreground">
                {t(`faq.a${n}`)}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}