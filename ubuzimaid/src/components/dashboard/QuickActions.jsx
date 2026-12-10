import { Link } from "@tanstack/react-router";
import { BadgeCheck, History, Pencil, QrCode } from "lucide-react";
import { useI18n } from "@/lib/i18n";

const ACTIONS = [
  { key: "dash.qaCard", Icon: QrCode, href: "#my-card" },
  { key: "dash.qaProfile", Icon: Pencil, to: "/profile" },
  { key: "dash.qaAccess", Icon: History, to: "/access" },
  { key: "dash.qaClinician", Icon: BadgeCheck, to: "/clinician" }
];

export default function QuickActions() {
  const { t } = useI18n();

  return (
    <div>
      <p className="text-[0.6rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
        {t("dash.quick")}
      </p>
      <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {ACTIONS.map((action) => {
          const inner = (
            <>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <action.Icon className="h-4 w-4" />
              </span>
              <span className="mt-2.5 block text-left text-[0.8rem] font-semibold leading-tight">
                {t(action.key)}
              </span>
            </>
          );
          const className =
            "flex flex-col rounded-2xl border border-border bg-card p-3.5 transition-colors hover:border-primary/40";

          return action.href ? (
            <a key={action.key} href={action.href} className={className}>
              {inner}
            </a>
          ) : (
            <Link key={action.key} to={action.to} className={className}>
              {inner}
            </Link>
          );
        })}
      </div>
    </div>
  );
}