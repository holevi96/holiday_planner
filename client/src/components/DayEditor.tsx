import { useEffect, useState } from "react";
import { LEAVE_LABELS, TYPE_COLORS, WORK_LABEL } from "../lib/types";
import type { DayEntry, LeaveType } from "../lib/types";

const LEAVE_TYPES: LeaveType[] = ["mandatory", "taken", "planned"];

export default function DayEditor({
  date,
  entry,
  bankName,
  isCustomHoliday = false,
  onSave,
  onClear,
  onAddHoliday,
  onRemoveHoliday,
  onClose,
}: {
  date: string;
  entry: DayEntry | undefined;
  bankName?: string;
  isCustomHoliday?: boolean;
  onSave: (leaveType: LeaveType | null, work: boolean, note: string) => Promise<void>;
  onClear: () => Promise<void>;
  onAddHoliday: (name: string) => Promise<void>;
  onRemoveHoliday: () => Promise<void>;
  onClose: () => void;
}) {
  const [leaveType, setLeaveType] = useState<LeaveType | null>(entry?.leaveType ?? null);
  const [work, setWork] = useState<boolean>(entry?.work ?? false);
  const [note, setNote] = useState(entry?.note ?? "");
  const [holidayName, setHolidayName] = useState(isCustomHoliday ? bankName ?? "" : "");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const isBuiltinHoliday = !!bankName && !isCustomHoliday;

  useEffect(() => {
    function esc(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);

  const d = new Date(date + "T00:00:00");
  const pretty = d.toLocaleDateString("hu-HU", { year: "numeric", month: "long", day: "numeric", weekday: "long" });

  async function run(fn: () => Promise<void>) {
    setErr("");
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Hiba");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-end sm:items-center justify-center z-50 p-0 sm:p-4" onClick={onClose}>
      <div
        className="bg-white w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl shadow-xl p-5 max-h-[90vh] overflow-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between mb-1">
          <h3 className="font-semibold capitalize">{pretty}</h3>
          <button onClick={onClose} className="text-slate-400 text-xl leading-none">×</button>
        </div>
        {bankName && (
          <p className="text-sm mb-3 inline-flex items-center gap-1.5" style={{ color: TYPE_COLORS.bank.fg }}>
            <span className="w-2 h-2 rounded-full" style={{ background: TYPE_COLORS.bank.dot }} />
            Munkaszüneti nap: {bankName}
          </p>
        )}

        {/* Szabadság-típus (toggle-elhető: újra kattintva = nincs szabi) */}
        <div className="text-xs font-medium text-slate-500 mt-3 mb-1.5">Szabadság</div>
        <div className="grid grid-cols-3 gap-2">
          {LEAVE_TYPES.map((t) => {
            const c = TYPE_COLORS[t];
            const active = leaveType === t;
            return (
              <button
                key={t}
                onClick={() => setLeaveType(active ? null : t)}
                className="px-2 py-2 rounded-lg text-xs text-center border-2 transition"
                style={{
                  background: active ? c.bg : "transparent",
                  borderColor: active ? c.dot : "#e2e8f0",
                  color: active ? c.fg : "#475569",
                }}
              >
                <span className="block w-2.5 h-2.5 rounded-full mx-auto mb-1" style={{ background: c.dot }} />
                {LEAVE_LABELS[t]}
              </button>
            );
          })}
        </div>

        {/* Extra munka — FÜGGETLEN kapcsoló (egyszerre lehet szabival) */}
        <div className="text-xs font-medium text-slate-500 mt-4 mb-1.5">Munka</div>
        <button
          onClick={() => setWork(!work)}
          className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg border-2 transition"
          style={{
            background: work ? TYPE_COLORS.work.bg : "transparent",
            borderColor: work ? TYPE_COLORS.work.dot : "#e2e8f0",
            color: work ? TYPE_COLORS.work.fg : "#475569",
          }}
        >
          <span className="text-sm font-medium">
            <span className="inline-block w-2.5 h-2.5 rounded-full mr-1.5" style={{ background: TYPE_COLORS.work.dot }} />
            {WORK_LABEL}
          </span>
          <span
            className="w-10 h-6 rounded-full relative transition"
            style={{ background: work ? TYPE_COLORS.work.dot : "#cbd5e1" }}
          >
            <span
              className="absolute top-0.5 w-5 h-5 rounded-full bg-white transition-all"
              style={{ left: work ? "1.25rem" : "0.125rem" }}
            />
          </span>
        </button>
        {leaveType && work && (
          <p className="text-xs text-slate-500 mt-1.5">
            Kötelező/kivett szabi + munka ugyanazon a napon → kiegyenlítik egymást (−1 + 1 = 0).
          </p>
        )}
        {work && (bankName || false) && (
          <p className="text-xs text-slate-500 mt-1.5">Munkaszüneti napon dolgozol → +1 szabi, hétvégi limit nélkül.</p>
        )}
        <div className="mt-3" />


        <textarea
          placeholder="Jegyzet — mire megy a szabi? (pl. síelés, Horvátország…)"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={3}
          className="w-full px-3 py-2 border rounded-lg text-sm resize-none"
        />

        {/* Munkaszüneti nap kezelése (kézi felvétel / törlés) */}
        <div className="mt-4 pt-3 border-t">
          {isBuiltinHoliday ? (
            <p className="text-xs text-slate-500">
              Hivatalos munkaszüneti nap (<b>{bankName}</b>) — nem törölhető.
            </p>
          ) : isCustomHoliday ? (
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm inline-flex items-center gap-1.5" style={{ color: TYPE_COLORS.bank.fg }}>
                <span className="w-2 h-2 rounded-full" style={{ background: TYPE_COLORS.bank.dot }} />
                Saját munkaszüneti nap
              </span>
              <button
                onClick={() => run(onRemoveHoliday)}
                disabled={busy}
                className="text-sm px-3 py-1.5 border border-emerald-200 text-emerald-700 rounded-lg disabled:opacity-50"
              >
                Munkaszüneti nap törlése
              </button>
            </div>
          ) : (
            <div className="flex gap-2">
              <input
                placeholder="Munkaszüneti nap neve (pl. áthelyezett pihenőnap)"
                value={holidayName}
                onChange={(e) => setHolidayName(e.target.value)}
                className="flex-1 px-3 py-1.5 border rounded-lg text-sm"
              />
              <button
                onClick={() => run(() => onAddHoliday(holidayName.trim() || "Munkaszüneti nap"))}
                disabled={busy}
                className="text-sm px-3 py-1.5 rounded-lg disabled:opacity-50 whitespace-nowrap"
                style={{ background: TYPE_COLORS.bank.bg, color: TYPE_COLORS.bank.fg }}
              >
                + Munkaszüneti nap
              </button>
            </div>
          )}
        </div>

        {err && <p className="text-sm text-red-600 mt-2">{err}</p>}

        <div className="flex gap-2 mt-4">
          <button
            onClick={() => run(() => onSave(leaveType, work, note))}
            disabled={busy}
            className="flex-1 py-2 bg-slate-900 text-white rounded-lg font-medium disabled:opacity-50"
          >
            Mentés
          </button>
          {entry && (
            <button
              onClick={() => run(onClear)}
              disabled={busy}
              className="px-4 py-2 border border-red-200 text-red-600 rounded-lg disabled:opacity-50"
            >
              Törlés
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
