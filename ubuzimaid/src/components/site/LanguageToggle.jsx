import { useI18n } from "@/lib/i18n";

const OPTIONS = [
  { code: "en", label: "EN" },
  { code: "rw", label: "RW" },
  { code: "fr", label: "FR" }
];

export default function LanguageToggle({ className = "" }) {
  const { lang, setLanguage, t } = useI18n();

  return (
    <div
      className={`inline-flex items-center rounded-full border border-border bg-card p-0.5 ${className}`}
      role="group"
      aria-label="Language"
    >
      {OPTIONS.map((option) => {
        const active = lang === option.code;
        return (
          <button
            key={option.code}
            type="button"
            onClick={() => setLanguage(option.code)}
            aria-pressed={active}
            aria-label={t(`lang.${option.code}`)}
            title={t(`lang.${option.code}`)}
            className={`rounded-full px-2.5 py-1 text-xs font-semibold transition-colors ${
              active
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}