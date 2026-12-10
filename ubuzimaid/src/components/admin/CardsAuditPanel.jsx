import { useState } from "react";
import { CreditCard, FileSearch, Search } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { formatDateTime } from "@/lib/format";
import SectionCard from "@/components/ui-kit/SectionCard";
import EmptyState from "@/components/ui-kit/EmptyState";

const CARD_STATUS = {
  active: "bg-primary/10 text-primary",
  revoked: "bg-destructive/10 text-destructive",
  lost: "bg-destructive/10 text-destructive",
  replaced: "bg-muted text-muted-foreground"
};

function SearchBox({ value, onChange, placeholder }) {
  return (
    <label className="relative block w-full sm:w-56">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="w-full rounded-full border border-input bg-card py-2 pl-9 pr-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
      />
    </label>
  );
}

export default function CardsAuditPanel({ cards, logs }) {
  const { t } = useI18n();
  const [cardQuery, setCardQuery] = useState("");
  const [logQuery, setLogQuery] = useState("");

  const cardsQuery = cardQuery.trim().toLowerCase();
  const filteredCards = cards.filter((card) =>
    !cardsQuery
      ? true
      : [card.serial, card.profile, card.status].join(" ").toLowerCase().includes(cardsQuery)
  );

  const logsQuery = logQuery.trim().toLowerCase();
  const filteredLogs = logs.filter((log) =>
    !logsQuery
      ? true
      : [log.action, log.profile, log.facility, log.reason, log.purpose]
          .join(" ")
          .toLowerCase()
          .includes(logsQuery)
  );

  return (
    <div className="grid gap-4 lg:grid-cols-2 lg:gap-6">
      <SectionCard
        title={t("admin.cards")}
        icon={CreditCard}
        bodyClassName="p-3 sm:p-4"
        action={
          <SearchBox
            value={cardQuery}
            onChange={setCardQuery}
            placeholder={t("admin.search")}
          />
        }
      >
        {filteredCards.length === 0 ? (
          <EmptyState title={t("admin.noCards")} className="border-0" />
        ) : (
          <ul className="max-h-[26rem] space-y-1.5 overflow-auto pr-1">
            {filteredCards.map((card) => (
              <li
                key={card.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-border px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate font-mono text-xs font-semibold">{card.serial || "—"}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {card.profile || "—"} · {formatDateTime(card.issuedAt)}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[0.58rem] font-semibold uppercase tracking-wide ${
                    CARD_STATUS[card.status] ?? CARD_STATUS.replaced
                  }`}
                >
                  {card.status || "—"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>

      <SectionCard
        title={t("admin.audit")}
        icon={FileSearch}
        bodyClassName="p-3 sm:p-4"
        action={
          <SearchBox value={logQuery} onChange={setLogQuery} placeholder={t("admin.search")} />
        }
      >
        {filteredLogs.length === 0 ? (
          <EmptyState title={t("admin.noAudit")} className="border-0" />
        ) : (
          <ul className="max-h-[26rem] space-y-1.5 overflow-auto pr-1">
            {filteredLogs.map((log) => (
              <li key={log.id} className="rounded-xl border border-border px-3.5 py-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[0.62rem] font-semibold uppercase tracking-wide">
                    {t(`access.action.${log.action}`)}
                  </span>
                  <span className="shrink-0 text-[0.65rem] text-muted-foreground">
                    {formatDateTime(log.createdAt)}
                  </span>
                </div>
                <p className="mt-0.5 truncate text-xs text-muted-foreground">
                  {log.profile || "—"}
                  {log.facility ? ` · ${log.facility}` : ""}
                  {log.reason ? ` · ${log.reason}` : ""}
                </p>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>
    </div>
  );
}