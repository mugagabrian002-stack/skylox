import { useState } from "react";
import { Building2, ChevronRight, Plus, Search } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import SectionCard from "@/components/ui-kit/SectionCard";
import EmptyState from "@/components/ui-kit/EmptyState";

const FACILITY_TYPES = ["hospital", "health_center", "clinic", "pharmacy", "ambulance"];

const inputClass =
  "w-full rounded-xl border border-input bg-card px-3.5 py-2.5 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15";

export default function FacilitiesPanel({ facilities, form, setForm, onCreate, creating, onOpen }) {
  const { t } = useI18n();
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();
  const filtered = facilities.filter((facility) =>
    !q ? true : [facility.name, facility.district, facility.code].join(" ").toLowerCase().includes(q)
  );

  return (
    <div className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr] lg:gap-6">
      <SectionCard
        title={t("admin.facilityList")}
        subtitle={t("admin.facilityTap")}
        icon={Building2}
        bodyClassName="p-3 sm:p-4"
        action={
          <label className="relative block w-full sm:w-56">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t("admin.search")}
              className="w-full rounded-full border border-input bg-card py-2 pl-9 pr-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
            />
          </label>
        }
      >
        {filtered.length === 0 ? (
          <EmptyState title={t("admin.noFacilities")} className="border-0" />
        ) : (
          <ul className="max-h-[26rem] space-y-1.5 overflow-auto pr-1">
            {filtered.map((facility) => (
              <li key={facility.id}>
                <button
                  type="button"
                  onClick={() => onOpen?.(facility)}
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-border px-3.5 py-2.5 text-left transition-colors hover:border-primary/40 hover:bg-muted/60"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{facility.name}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {t(`facility.${facility.type}`)} · {facility.district || "—"}
                      {facility.code ? ` · ${facility.code}` : ""}
                    </p>
                  </div>
                  <span className="flex shrink-0 items-center gap-2">
                    {facility.isDemo && (
                      <span className="rounded-full bg-muted px-2 py-0.5 text-[0.58rem] font-semibold uppercase tracking-wide text-muted-foreground">
                        {t("admin.demo")}
                      </span>
                    )}
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>

      <SectionCard title={t("admin.addFacility")} icon={Plus}>
        <form onSubmit={onCreate} className="space-y-3">
          <input
            required
            value={form.name}
            onChange={(event) => setForm({ ...form, name: event.target.value })}
            placeholder={t("admin.facilityName")}
            className={inputClass}
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <select
              value={form.type}
              onChange={(event) => setForm({ ...form, type: event.target.value })}
              className={inputClass}
            >
              {FACILITY_TYPES.map((type) => (
                <option key={type} value={type}>
                  {t(`facility.${type}`)}
                </option>
              ))}
            </select>
            <input
              value={form.district}
              onChange={(event) => setForm({ ...form, district: event.target.value })}
              placeholder={t("field.district")}
              className={inputClass}
            />
          </div>
          <input
            value={form.code}
            onChange={(event) => setForm({ ...form, code: event.target.value })}
            placeholder={t("admin.code")}
            className={inputClass}
          />
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            <input
              type="checkbox"
              checked={form.is_demo}
              onChange={(event) => setForm({ ...form, is_demo: event.target.checked })}
              className="h-4 w-4 rounded border-input accent-primary"
            />
            {t("admin.demoLabel")}
          </label>
          <button
            type="submit"
            disabled={creating || form.name.trim().length < 2}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-primary px-5 py-2.5 text-xs font-semibold text-primary-foreground disabled:opacity-50"
          >
            <Building2 className="h-3.5 w-3.5" />
            {creating ? t("common.saving") : t("admin.create")}
          </button>
        </form>
      </SectionCard>
    </div>
  );
}