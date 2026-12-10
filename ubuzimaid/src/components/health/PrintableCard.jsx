import { Printer } from "lucide-react";
import QrCode from "@/components/health/QrCode";
import StarOfLife from "@/components/health/StarOfLife";

const BRAND_RED = "#D70000";
const BRAND_DEEP = "#A00000";
const BRAND_GOLD = "#C9A227";

// CR80 (85.6 × 54 mm) PVC card. The QR carries only the opaque scan URL:
// no name, no health details, nothing that identifies the person in the URL.
export default function PrintableCard({ name, healthId, serial, scanUrl, facilityName, onDone }) {
  return (
    <div className="space-y-4">
      <div className="print-area flex flex-col items-center gap-4">
        <div className="relative w-[85.6mm] overflow-hidden rounded-[3.2mm] bg-white text-slate-900 shadow-2xl ring-1 ring-black/10">
          <div
            className="pointer-events-none absolute inset-[1mm] rounded-[2.4mm]"
            style={{ boxShadow: `inset 0 0 0 0.25mm ${BRAND_GOLD}66` }}
          />

          <div className="relative flex items-start gap-2.5 px-4 pt-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <StarOfLife className="h-[6.5mm] w-[6.5mm]" />
                <div>
                  <p
                    className="text-[8pt] font-extrabold uppercase leading-none tracking-[0.1em]"
                    style={{ color: BRAND_RED }}
                  >
                    Ubuzima ID
                  </p>
                  <p className="mt-0.5 text-[4.4pt] font-semibold uppercase tracking-[0.18em] text-slate-700">
                    Republic of Rwanda
                  </p>
                </div>
              </div>

              <p className="mt-2.5 truncate text-[11.5pt] font-bold leading-tight">{name}</p>
              <p className="font-mono text-[6.5pt] tracking-[0.1em] text-slate-600">{healthId}</p>
              <p className="mt-1.5 text-[4.6pt] uppercase tracking-[0.14em] text-slate-500">
                Card serial
              </p>
              <p className="font-mono text-[6pt] tracking-[0.08em] text-slate-800">{serial}</p>
            </div>

            <div className="relative shrink-0 rounded-[2mm] bg-white p-1 ring-1 ring-black/10">
              <QrCode value={scanUrl} size={124} color="#000000" ecc="H" />
              <span className="absolute left-1/2 top-1/2 flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded bg-white">
                <StarOfLife className="h-4 w-4" />
              </span>
            </div>
          </div>

          <div
            className="relative mt-2.5 px-4 py-1.5 text-center text-white"
            style={{ background: `linear-gradient(90deg, ${BRAND_RED} 0%, ${BRAND_DEEP} 100%)` }}
          >
            <p className="text-[6pt] font-bold tracking-[0.01em]">Scan for Personal Health Record</p>
            <p className="text-[4.8pt] font-medium italic text-white/90">Your Health, Our Priority</p>
          </div>
        </div>

        <div className="w-[85.6mm] rounded-[3.2mm] border border-border bg-card p-4 text-[6.5pt] leading-relaxed text-muted-foreground">
          <p className="text-[7pt] font-bold uppercase tracking-[0.18em] text-foreground">
            In case of emergency
          </p>
          <p className="mt-1.5">
            Scan the QR code on the front with any phone camera to open this person&apos;s
            emergency medical summary. No app or sign-in is needed.
          </p>
          <p className="mt-2">
            This card carries no diagnosis or medical history. If the QR code cannot be read,
            contact the emergency services.
          </p>
          <div className="mt-3 flex items-center justify-between text-[5.5pt] uppercase tracking-[0.14em]">
            <span>Issued by {facilityName || "health facility"}</span>
            <span>ubuzima-id</span>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <p className="max-w-sm text-xs leading-relaxed text-muted-foreground">
          Print at 100% on a CR80 card, or save as PDF and hand it to the card printer.
        </p>
        <div className="flex gap-2">
          {onDone && (
            <button
              type="button"
              onClick={onDone}
              className="rounded-full border border-border px-4 py-2 text-xs font-semibold transition-colors hover:bg-muted"
            >
              Done
            </button>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            <Printer className="h-3.5 w-3.5" />
            Print card
          </button>
        </div>
      </div>
    </div>
  );
}