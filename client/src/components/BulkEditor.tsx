import { useEffect, useState } from "react";
import { LEAVE_LABELS, TYPE_COLORS, WORK_LABEL } from "../lib/types";
import type { LeaveType } from "../lib/types";

const LEAVE_TYPES: LeaveType[] = ["mandatory", "taken", "planned"];

export default function BulkEditor({
  count,
  onApply,
  onClearDays,
  onClose,
}: {
  count: number;
  onApply: (leaveType: LeaveType | null, work: boolean, note: string) => Promise<void>;
  onClearDays: () => Promise<void>;
  onClose: () => void;
}) {
  const [leaveType, setLeaveType] = useState<LeaveType | null>(null);
  const [work, setWork] = useState(false);
  const [note, setNote] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    function esc(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);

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
        <div className="flex items-start justify-between mb-3">
          <h3 className="font-semibold">{count} nap beállítása</h3>
          <button onClick={onClose} className="text-slate-400 text-xl leading-none">×</button>
        </div>

        <div className="text-xs font-medium text-slate-500 mb-1.5">Szabadság</div>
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
          <span className="w-10 h-6 rounded-full relative transition" style={{ background: work ? TYPE_COLORS.work.dot : "#cbd5e1" }}>
            <span className="absolute top-0.5 w-5 h-5 rounded-full bg-white transition-all" style={{ left: work ? "1.25rem" : "0.125rem" }} />
          </span>
        </button>

        <textarea
          placeholder="Közös jegyzet (pl. síelés) — minden kijelölt napra"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={2}
          className="w-full mt-3 px-3 py-2 border rounded-lg text-sm resize-none"
        />

        {err && <p className="text-sm text-red-600 mt-2">{err}</p>}

        <div className="flex gap-2 mt-4">
          <button
            onClick={() => run(() => onApply(leaveType, work, note))}
            disabled={busy || (!leaveType && !work && !note)}
            className="flex-1 py-2 bg-slate-900 text-white rounded-lg font-medium disabled:opacity-50"
          >
            Alkalmaz {count} napra
          </button>
          <button
            onClick={() => run(onClearDays)}
            disabled={busy}
            className="px-4 py-2 border border-red-200 text-red-600 rounded-lg disabled:opacity-50"
          >
            Ürítés
          </button>
        </div>
        <p className="text-xs text-slate-400 mt-2">Az „Alkalmaz" felülírja a kijelölt napokat. Az „Ürítés" törli a beállításukat.</p>
      </div>
    </div>
  );
}
