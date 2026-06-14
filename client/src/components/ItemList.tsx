import { LEAVE_LABELS, TYPE_COLORS } from "../lib/types";
import type { DayEntry } from "../lib/types";

function Chip({ color, label }: { color: { bg: string; fg: string }; label: string }) {
  return (
    <span className="text-[11px] px-1.5 py-0.5 rounded-md font-medium" style={{ background: color.bg, color: color.fg }}>
      {label}
    </span>
  );
}

export default function ItemList({
  days,
  onSelect,
}: {
  days: DayEntry[];
  onSelect: (date: string) => void;
}) {
  // Csak az érdemi napok (van szabi VAGY munka), dátum szerint
  const items = days
    .filter((d) => d.leaveType || d.work)
    .sort((a, b) => a.date.localeCompare(b.date));

  if (items.length === 0) {
    return <p className="text-sm text-slate-400 p-4 text-center">Még nincs megjelölt nap. Kattints egy napra a naptárban.</p>;
  }

  return (
    <div className="space-y-1">
      {items.map((d) => (
        <button
          key={d.date}
          onClick={() => onSelect(d.date)}
          className="w-full flex items-center gap-3 text-left px-3 py-2 rounded-lg hover:bg-slate-50 border"
        >
          <span className="text-sm font-medium tabular-nums w-24 shrink-0">
            {new Date(d.date + "T00:00:00").toLocaleDateString("hu-HU", {
              month: "short",
              day: "numeric",
              weekday: "short",
            })}
          </span>
          <span className="flex gap-1 shrink-0">
            {d.leaveType && <Chip color={TYPE_COLORS[d.leaveType]} label={LEAVE_LABELS[d.leaveType]} />}
            {d.work && <Chip color={TYPE_COLORS.work} label="Munka +1" />}
          </span>
          <span className="text-sm text-slate-500 truncate">{d.note}</span>
        </button>
      ))}
    </div>
  );
}
