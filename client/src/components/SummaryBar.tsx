import { TYPE_COLORS } from "../lib/types";
import type { Summary } from "../lib/types";

function Stat({ label, value, color }: { label: string; value: number | string; color?: string }) {
  return (
    <div className="flex flex-col items-center px-3 py-2 min-w-[72px]">
      <span className="text-2xl font-bold" style={color ? { color } : undefined}>
        {value}
      </span>
      <span className="text-xs text-slate-500 text-center">{label}</span>
    </div>
  );
}

export default function SummaryBar({ summary }: { summary: Summary }) {
  const low = summary.remaining <= 0;
  return (
    <div className="bg-white rounded-2xl shadow-sm border p-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-baseline gap-2">
          <span className="text-sm text-slate-500">Maradék szabi</span>
          <span className={`text-4xl font-extrabold ${low ? "text-red-600" : "text-emerald-600"}`}>
            {summary.remaining}
          </span>
          <span className="text-sm text-slate-400">/ {summary.total} nap</span>
        </div>
        <div className="flex flex-wrap divide-x">
          <Stat label="Induló" value={summary.startingDays} />
          <Stat label="Szerzett (+)" value={`+${summary.earned}`} color={TYPE_COLORS.work.fg} />
          <Stat label="Kötelező" value={summary.used.mandatory} color={TYPE_COLORS.mandatory.fg} />
          <Stat label="Kivett" value={summary.used.taken} color={TYPE_COLORS.taken.fg} />
          <Stat label="Tervezett" value={summary.used.planned} color={TYPE_COLORS.planned.fg} />
        </div>
      </div>
      <div className="mt-3 text-xs text-slate-500">
        Hétvégi munka: {summary.weekendWorkUsed}/{summary.weekendWorkLimit} ·{" "}
        Felhasznált összesen: {summary.used.total} nap
        {low && <span className="text-red-600 font-medium"> · Elfogyott a szabid!</span>}
      </div>
    </div>
  );
}
