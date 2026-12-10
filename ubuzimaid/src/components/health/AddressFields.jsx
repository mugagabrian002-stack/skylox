import { useEffect, useState } from "react";
import { Database } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import {
  listCells,
  listDistricts,
  listProvinces,
  listSectors,
  listVillages
} from "@/lib/profile-server-fns";
import AddressSelect from "@/components/health/AddressSelect";

const LEVELS = ["province", "district", "sector", "cell", "village"];

export default function AddressFields({ value, onChange }) {
  const { t } = useI18n();
  const [provinces, setProvinces] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [sectors, setSectors] = useState([]);
  const [cells, setCells] = useState([]);
  const [villages, setVillages] = useState([]);
  const [loading, setLoading] = useState("");

  useEffect(() => {
    listProvinces()
      .then((rows) => setProvinces(rows ?? []))
      .catch(() => setProvinces([]));
  }, []);

  useEffect(() => {
    setDistricts([]);
    setSectors([]);
    setCells([]);
    setVillages([]);
    if (!value.province_id) return;
    setLoading("district");
    listDistricts({ data: { province_id: value.province_id } })
      .then((rows) => setDistricts(rows ?? []))
      .catch(() => setDistricts([]))
      .finally(() => setLoading(""));
  }, [value.province_id]);

  useEffect(() => {
    setSectors([]);
    setCells([]);
    setVillages([]);
    if (!value.district_id) return;
    setLoading("sector");
    listSectors({ data: { district_id: value.district_id } })
      .then((rows) => setSectors(rows ?? []))
      .catch(() => setSectors([]))
      .finally(() => setLoading(""));
  }, [value.district_id]);

  useEffect(() => {
    setCells([]);
    setVillages([]);
    if (!value.sector_id) return;
    setLoading("cell");
    listCells({ data: { sector_id: value.sector_id } })
      .then((rows) => setCells(rows ?? []))
      .catch(() => setCells([]))
      .finally(() => setLoading(""));
  }, [value.sector_id]);

  useEffect(() => {
    setVillages([]);
    if (!value.cell_id) return;
    setLoading("village");
    listVillages({ data: { cell_id: value.cell_id } })
      .then((rows) => setVillages(rows ?? []))
      .catch(() => setVillages([]))
      .finally(() => setLoading(""));
  }, [value.cell_id]);

  // Picking a parent clears everything below it, so a stale child can never be
  // saved against the wrong district.
  const pick = (level, option) => {
    const patch = {};
    const start = LEVELS.indexOf(level);
    for (let index = start; index < LEVELS.length; index += 1) {
      patch[`${LEVELS[index]}_id`] = "";
      patch[`${LEVELS[index]}_name`] = "";
    }
    patch[`${level}_id`] = option.id;
    patch[`${level}_name`] = option.name;
    onChange(patch);
  };

  return (
    <div className="space-y-3">
      <div className="grid gap-4 sm:grid-cols-2">
        <AddressSelect
          label={t("addr.province")}
          value={value.province_id}
          options={provinces}
          placeholder={t("addr.select")}
          emptyHint={t("addr.notFound")}
          onChange={(option) => pick("province", option)}
        />
        <AddressSelect
          label={t("addr.district")}
          value={value.district_id}
          options={districts}
          disabled={!value.province_id}
          loading={loading === "district"}
          placeholder={t("addr.select")}
          emptyHint={t("addr.notFound")}
          onChange={(option) => pick("district", option)}
        />
        <AddressSelect
          label={t("addr.sector")}
          value={value.sector_id}
          options={sectors}
          disabled={!value.district_id}
          loading={loading === "sector"}
          placeholder={t("addr.select")}
          emptyHint={t("addr.notFound")}
          onChange={(option) => pick("sector", option)}
        />
        <AddressSelect
          label={t("addr.cell")}
          value={value.cell_id}
          options={cells}
          disabled={!value.sector_id}
          loading={loading === "cell"}
          placeholder={t("addr.select")}
          emptyHint={t("addr.notFound")}
          onChange={(option) => pick("cell", option)}
        />
        <AddressSelect
          label={t("addr.village")}
          value={value.village_id}
          options={villages}
          disabled={!value.cell_id}
          loading={loading === "village"}
          placeholder={t("addr.select")}
          emptyHint={t("addr.notFound")}
          onChange={(option) => pick("village", option)}
        />
      </div>
      <p className="flex items-start gap-2 text-[0.7rem] leading-relaxed text-muted-foreground">
        <Database className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
        {t("addr.source")}
      </p>
    </div>
  );
}