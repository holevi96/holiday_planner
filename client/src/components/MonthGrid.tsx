import { MONTH_NAMES, WEEKDAY_SHORT, iso, isWeekend, monthGrid } from "../lib/date";
import { TYPE_COLORS } from "../lib/types";
import type { BankHolidays, DayEntry } from "../lib/types";

export default function MonthGrid({
  year,
  month,
  dayMap,
  holidays,
  onSelect,
  size = "compact",
  selectMode = false,
  selection,
  onDayDown,
  onDayEnter,
}: {
  year: number;
  month: number;
  dayMap: Map<string, DayEntry>;
  holidays: BankHolidays;
  onSelect: (date: string) => void;
  size?: "compact" | "large";
  selectMode?: boolean;
  selection?: Set<string>;
  onDayDown?: (date: string) => void;
  onDayEnter?: (date: string) => void;
}) {
  const weeks = monthGrid(year, month);
  const large = size === "large";
  const cell = large ? "h-12 text-base" : "h-8 text-xs";

  return (
    <div className="bg-white rounded-xl border p-2">
      <div className="font-semibold text-sm px-1 mb-1">{MONTH_NAMES[month]}</div>
      <div className="grid grid-cols-7 gap-0.5 text-center text-[10px] text-slate-400 mb-0.5">
        {WEEKDAY_SHORT.map((w) => (
          <div key={w}>{w}</div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-0.5">
        {weeks.flat().map((day, i) => {
          if (day === null) return <div key={i} className={cell} />;
          const date = iso(year, month, day);
          const entry = dayMap.get(date);
          const bank = holidays[date];
          const weekend = isWeekend(year, month, day);
          const picked = selection?.has(date) ?? false;

          let bg = "transparent";
          let fg = weekend ? "#94a3b8" : "#0f172a";
          let ring = "";
          // Háttér = szabi-típus (ha van), különben munkaszüneti nap
          if (entry?.leaveType) {
            const c = TYPE_COLORS[entry.leaveType];
            bg = c.bg;
            fg = c.fg;
          } else if (bank) {
            bg = TYPE_COLORS.bank.bg;
            fg = TYPE_COLORS.bank.fg;
          } else if (entry?.work) {
            // csak munka, szabi nélkül
            bg = TYPE_COLORS.work.bg;
            fg = TYPE_COLORS.work.fg;
          }
          if (bank) ring = TYPE_COLORS.bank.dot;
          // Kijelölés erős kék gyűrűvel jelölve (felülírja a bank-gyűrűt)
          if (picked) ring = "#2563eb";

          return (
            <button
              key={i}
              data-date={date}
              onClick={() => {
                if (!selectMode) onSelect(date);
              }}
              onMouseDown={() => {
                if (selectMode) onDayDown?.(date);
              }}
              onMouseEnter={() => {
                if (selectMode) onDayEnter?.(date);
              }}
              onTouchStart={() => {
                if (selectMode) onDayDown?.(date);
              }}
              title={bank ? `${day}. — ${bank}` : `${day}.`}
              className={`${cell} rounded flex items-center justify-center font-medium relative overflow-hidden transition ${
                selectMode ? "cursor-crosshair" : "hover:ring-2 hover:ring-slate-300"
              } ${picked ? "scale-95" : ""}`}
              style={{
                background: bg,
                color: fg,
                boxShadow: picked
                  ? `inset 0 0 0 2px ${ring}`
                  : ring
                  ? `inset 0 0 0 1.5px ${ring}`
                  : undefined,
                touchAction: selectMode ? "none" : undefined,
              }}
            >
              {day}
              {/* Extra munka jelölő: lila sarok-háromszög (független a szabitól) */}
              {entry?.work && (
                <span
                  className="absolute bottom-0 left-0 w-0 h-0"
                  style={{
                    borderBottom: `${large ? 10 : 7}px solid ${TYPE_COLORS.work.dot}`,
                    borderRight: `${large ? 10 : 7}px solid transparent`,
                  }}
                />
              )}
              {entry?.note && (
                <span className="absolute top-0.5 right-0.5 w-1 h-1 rounded-full bg-slate-500/60" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
