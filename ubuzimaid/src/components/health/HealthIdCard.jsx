import { BadgeCheck } from "lucide-react";
import QrCode from "@/components/health/QrCode";
import StarOfLife from "@/components/health/StarOfLife";
import { cn } from "@/lib/utils";

const BRAND_RED = "#D70000";
const BRAND_DEEP = "#A00000";
const BRAND_GOLD = "#C9A227";

function DecorativeQr({ cells = 21 }) {
  const inFinder = (x, y, ox, oy) => {
    if (x < ox || x > ox + 6 || y < oy || y > oy + 6) return false;
    const border = x === ox || x === ox + 6 || y === oy || y === oy + 6;
    const center = x >= ox + 2 && x <= ox + 4 && y >= oy + 2 && y <= oy + 4;
    return border || center;
  };

  const dots = [];
  for (let y = 0; y < cells; y += 1) {
    for (let x = 0; x < cells; x += 1) {
      const on =
        inFinder(x, y, 0, 0) ||
        inFinder(x, y, cells - 7, 0) ||
        inFinder(x, y, 0, cells - 7) ||
        (x * 7 + y * 13 + ((x * y) % 5)) % 3 === 0;
      dots.push(<span key={`${x}-${y}`} className={on ? "bg-[#151515]" : "bg-transparent"} />);
    }
  }

  return (
    <div
      className="grid h-[148px] w-[148px] overflow-hidden"
      style={{ gridTemplateColumns: `repeat(${cells}, 1fr)` }}
      aria-hidden="true"
    >
      {dots}
    </div>
  );
}

// The Ubuzima card: white face with the emblem, the scan code and the red
// footer. The code itself is never generated here; the caller hands in the
// real, short-lived scan URL or the button that mints it.
export default function HealthIdCard({
  name = "",
  healthId = "",
  bloodGroup = "",
  verified = false,
  qrValue = "",
  showQr = true,
  qrSlot = null,
  className = ""
}) {
  return (
    <div
      className={cn(
        "relative mx-auto w-full max-w-[320px] overflow-hidden rounded-[1.6rem] bg-white text-center shadow-[0_26px_60px_-26px_rgba(15,23,42,0.55)] ring-1 ring-black/10",
        className
      )}
    >
      <div
        className="pointer-events-none absolute inset-[3px] rounded-[1.45rem]"
        style={{ boxShadow: `inset 0 0 0 1px ${BRAND_GOLD}66` }}
      />

      <div className="relative px-5 pb-4 pt-3.5">
        <span className="mx-auto block h-2 w-2 rounded-full bg-slate-300 shadow-[inset_0_1px_2px_rgba(15,23,42,0.35)]" />

        <StarOfLife className="mx-auto mt-2.5 h-12 w-12 drop-shadow-sm" />

        <p
          className="mt-1.5 font-heading text-lg font-extrabold uppercase tracking-[0.14em]"
          style={{ color: BRAND_RED }}
        >
          Ubuzima ID
        </p>

        <div className="mt-1 flex items-center justify-center gap-2">
          <span className="h-px w-7" style={{ backgroundColor: `${BRAND_RED}59` }} />
          <p className="text-[0.55rem] font-semibold uppercase tracking-[0.22em] text-slate-900">
            Republic of Rwanda
          </p>
          <span className="h-px w-7" style={{ backgroundColor: `${BRAND_RED}59` }} />
        </div>

        <div className="relative mx-auto mt-4 w-fit rounded-2xl bg-white p-2 shadow-sm ring-1 ring-black/10">
          {qrValue ? (
            <>
              <QrCode value={qrValue} size={148} color="#000000" ecc="H" />
              <span className="absolute left-1/2 top-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-lg bg-white shadow-sm ring-1 ring-black/5">
                <StarOfLife className="h-6 w-6" />
              </span>
            </>
          ) : qrSlot ? (
            qrSlot
          ) : showQr ? (
            <DecorativeQr />
          ) : (
            <div className="flex h-[148px] w-[148px] items-center justify-center rounded-md border border-dashed border-slate-300 p-3 text-center text-[0.55rem] font-semibold uppercase leading-tight tracking-[0.12em] text-slate-500">
              Scan code is printed on your card
            </div>
          )}
        </div>

        {name && (
          <p className="mt-3 truncate font-heading text-sm font-semibold text-slate-900">{name}</p>
        )}
        {(healthId || bloodGroup || verified) && (
          <div className="mt-1 flex flex-wrap items-center justify-center gap-1.5">
            {healthId && (
              <span className="font-mono text-[0.62rem] tracking-[0.14em] text-slate-500">
                {healthId}
              </span>
            )}
            {bloodGroup && (
              <span
                className="rounded-full px-1.5 py-0.5 text-[0.55rem] font-bold"
                style={{ backgroundColor: `${BRAND_RED}14`, color: BRAND_DEEP }}
              >
                {bloodGroup}
              </span>
            )}
            {verified && (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 px-1.5 py-0.5 text-[0.55rem] font-semibold text-emerald-700">
                <BadgeCheck className="h-2.5 w-2.5" />
                Verified
              </span>
            )}
          </div>
        )}
      </div>

      <div className="relative">
        <svg
          viewBox="0 0 100 8"
          preserveAspectRatio="none"
          className="-mb-px block h-4 w-full"
          aria-hidden="true"
        >
          <path d="M0,8 C28,0 72,0 100,8 Z" fill={BRAND_RED} />
          <path d="M0,8 C28,0 72,0 100,8" fill="none" stroke={BRAND_GOLD} strokeWidth="0.7" />
        </svg>
        <div
          className="px-5 pb-5 pt-1.5 text-white"
          style={{ background: `linear-gradient(180deg, ${BRAND_RED} 0%, ${BRAND_DEEP} 100%)` }}
        >
          <p className="text-[0.78rem] font-bold leading-tight tracking-[0.01em]">
            Scan for Personal Health Record
          </p>
          <p className="mt-1 font-heading text-[0.68rem] font-medium italic text-white/90">
            Your Health, Our Priority
          </p>
        </div>
      </div>
    </div>
  );
}