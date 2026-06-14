import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api } from "../lib/api";
import { MONTH_NAMES } from "../lib/date";
import { LEAVE_LABELS, TYPE_COLORS, WORK_LABEL } from "../lib/types";
import type { BankHolidays, Config, DayEntry, LeaveType, Summary } from "../lib/types";
import SummaryBar from "../components/SummaryBar";
import MonthGrid from "../components/MonthGrid";
import DayEditor from "../components/DayEditor";
import BulkEditor from "../components/BulkEditor";
import ItemList from "../components/ItemList";
import Settings from "../components/Settings";

const YEAR = 2026;

function Legend() {
  const items: [string, string][] = [
    [TYPE_COLORS.mandatory.dot, LEAVE_LABELS.mandatory],
    [TYPE_COLORS.taken.dot, LEAVE_LABELS.taken],
    [TYPE_COLORS.planned.dot, LEAVE_LABELS.planned],
    [TYPE_COLORS.work.dot, WORK_LABEL],
    [TYPE_COLORS.bank.dot, "Munkaszüneti nap"],
  ];
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
      {items.map(([dot, label]) => (
        <span key={label} className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full" style={{ background: dot }} />
          {label}
        </span>
      ))}
    </div>
  );
}

export default function Planner({ onLogout }: { onLogout: () => void }) {
  const [days, setDays] = useState<DayEntry[]>([]);
  const [holidays, setHolidays] = useState<BankHolidays>({}); // merged: builtin + custom
  const [customHolidays, setCustomHolidays] = useState<BankHolidays>({});
  const [summary, setSummary] = useState<Summary | null>(null);
  const [config, setConfig] = useState<Config | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [tab, setTab] = useState<"calendar" | "list">("calendar");
  const [month, setMonth] = useState(0);
  const [error, setError] = useState("");

  // Drag-kijelölés
  const [selectMode, setSelectMode] = useState(false);
  const [selection, setSelection] = useState<Set<string>>(new Set());
  const [showBulk, setShowBulk] = useState(false);
  const dragging = useRef(false);
  const selectionRef = useRef(selection);
  selectionRef.current = selection;

  const dayMap = useMemo(() => new Map(days.map((d) => [d.date, d])), [days]);

  // Drag paint: lenyomásra indul, ráhúzva hozzáad. Globális mouseup/touchend zárja.
  const startDrag = useCallback((date: string) => {
    dragging.current = true;
    setSelection((prev) => {
      const n = new Set(prev);
      n.add(date);
      return n;
    });
  }, []);
  const extendDrag = useCallback((date: string) => {
    if (!dragging.current) return;
    setSelection((prev) => {
      if (prev.has(date)) return prev;
      const n = new Set(prev);
      n.add(date);
      return n;
    });
  }, []);

  useEffect(() => {
    const end = () => {
      dragging.current = false;
    };
    // Touch drag: az ujj alatti cella data-date attribútumából
    const onTouchMove = (e: TouchEvent) => {
      if (!dragging.current) return;
      const t = e.touches[0];
      if (!t) return;
      const el = document.elementFromPoint(t.clientX, t.clientY) as HTMLElement | null;
      const date = el?.closest<HTMLElement>("[data-date]")?.dataset.date;
      if (date) {
        e.preventDefault();
        extendDrag(date);
      }
    };
    window.addEventListener("mouseup", end);
    window.addEventListener("touchend", end);
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    return () => {
      window.removeEventListener("mouseup", end);
      window.removeEventListener("touchend", end);
      window.removeEventListener("touchmove", onTouchMove);
    };
  }, [extendDrag]);

  function exitSelect() {
    setSelectMode(false);
    setSelection(new Set());
    setShowBulk(false);
  }

  const loadHolidays = useCallback(async () => {
    const h = await api.getHolidays(YEAR);
    setHolidays({ ...h.builtin, ...h.custom });
    setCustomHolidays(h.custom);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const [d, s] = await Promise.all([api.getDays(YEAR), api.getSummary(YEAR)]);
      setDays(d);
      setSummary(s);
    } catch (e) {
      if (e instanceof Error && /token/i.test(e.message)) onLogout();
      else setError(e instanceof Error ? e.message : "Hiba");
    }
  }, [onLogout]);

  useEffect(() => {
    (async () => {
      try {
        const c = await api.getConfig(YEAR);
        setConfig(c);
        await loadHolidays();
      } catch (e) {
        if (e instanceof Error && /token/i.test(e.message)) onLogout();
      }
      await refresh();
    })();
  }, [refresh, onLogout, loadHolidays]);

  async function addHoliday(name: string) {
    if (!selected) return;
    await api.addCustomHoliday(selected, name);
    setSelected(null);
    await loadHolidays();
    await refresh();
  }
  async function removeHoliday() {
    if (!selected) return;
    await api.deleteCustomHoliday(selected);
    setSelected(null);
    await loadHolidays();
    await refresh();
  }

  async function saveDay(leaveType: LeaveType | null, work: boolean, note: string) {
    if (!selected) return;
    await api.setDay(selected, leaveType, work, note);
    setSelected(null);
    await refresh();
  }
  async function clearDay() {
    if (!selected) return;
    await api.deleteDay(selected);
    setSelected(null);
    await refresh();
  }
  async function saveConfig(startingDays: number, weekendWorkLimit: number) {
    const c = await api.setConfig(YEAR, startingDays, weekendWorkLimit);
    setConfig(c);
    await refresh();
  }

  async function bulkApply(leaveType: LeaveType | null, work: boolean, note: string) {
    await api.bulkSet([...selection], leaveType, work, note);
    exitSelect();
    await refresh();
  }
  async function bulkClear() {
    await api.bulkSet([...selection], null, false, "");
    exitSelect();
    await refresh();
  }

  return (
    <div className="min-h-screen max-w-6xl mx-auto p-3 sm:p-5">
      <header className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-bold">Szabi Tervező <span className="text-slate-400 font-normal">2026</span></h1>
        <div className="flex items-center gap-2">
          <button onClick={() => setShowSettings(true)} className="px-3 py-1.5 text-sm border rounded-lg hover:bg-slate-50">
            Beállítások
          </button>
          <button onClick={onLogout} className="px-3 py-1.5 text-sm text-slate-500 hover:text-slate-900">
            Kilépés
          </button>
        </div>
      </header>

      {error && <p className="text-sm text-red-600 mb-3">{error}</p>}
      {summary && <SummaryBar summary={summary} />}

      <div className="flex items-center justify-between mt-4 mb-2">
        <div className="flex gap-1 bg-slate-100 rounded-lg p-0.5">
          <button
            onClick={() => setTab("calendar")}
            className={`px-3 py-1.5 text-sm rounded-md ${tab === "calendar" ? "bg-white shadow-sm font-medium" : "text-slate-500"}`}
          >
            Naptár
          </button>
          <button
            onClick={() => setTab("list")}
            className={`px-3 py-1.5 text-sm rounded-md ${tab === "list" ? "bg-white shadow-sm font-medium" : "text-slate-500"}`}
          >
            Tételek
          </button>
        </div>
        <div className="flex items-center gap-3">
          {tab === "calendar" && (
            <button
              onClick={() => (selectMode ? exitSelect() : setSelectMode(true))}
              className={`px-3 py-1.5 text-sm rounded-lg border ${
                selectMode ? "bg-blue-600 text-white border-blue-600" : "hover:bg-slate-50"
              }`}
            >
              {selectMode ? "Kijelölés kész" : "Többes kijelölés"}
            </button>
          )}
          <div className="hidden sm:block">
            <Legend />
          </div>
        </div>
      </div>

      {selectMode && (
        <p className="text-xs text-blue-700 bg-blue-50 border border-blue-100 rounded-lg px-3 py-2 mb-2">
          Húzd végig az ujjad/egered a napokon a kijelöléshez (több hónapon át is). Aztán „Beállítás".
        </p>
      )}

      {tab === "calendar" && (
        <>
          {/* Desktop: egész év egy rácsban */}
          <div className="hidden lg:grid lg:grid-cols-4 gap-3">
            {MONTH_NAMES.map((_, m) => (
              <MonthGrid
                key={m}
                year={YEAR}
                month={m}
                dayMap={dayMap}
                holidays={holidays}
                onSelect={setSelected}
                selectMode={selectMode}
                selection={selection}
                onDayDown={startDrag}
                onDayEnter={extendDrag}
              />
            ))}
          </div>

          {/* Mobil: lapozós havi nézet */}
          <div className="lg:hidden">
            <div className="flex items-center justify-between mb-2">
              <button onClick={() => setMonth((m) => (m + 11) % 12)} className="px-3 py-1.5 border rounded-lg">←</button>
              <span className="font-semibold">{MONTH_NAMES[month]} 2026</span>
              <button onClick={() => setMonth((m) => (m + 1) % 12)} className="px-3 py-1.5 border rounded-lg">→</button>
            </div>
            <MonthGrid
              year={YEAR}
              month={month}
              dayMap={dayMap}
              holidays={holidays}
              onSelect={setSelected}
              size="large"
              selectMode={selectMode}
              selection={selection}
              onDayDown={startDrag}
              onDayEnter={extendDrag}
            />
          </div>

          <div className="sm:hidden mt-3">
            <Legend />
          </div>
        </>
      )}

      {tab === "list" && (
        <div className="bg-white rounded-2xl border p-4">
          <ItemList days={days} onSelect={setSelected} />
        </div>
      )}

      {selected && (
        <DayEditor
          date={selected}
          entry={dayMap.get(selected)}
          bankName={holidays[selected]}
          isCustomHoliday={selected in customHolidays}
          onSave={saveDay}
          onClear={clearDay}
          onAddHoliday={addHoliday}
          onRemoveHoliday={removeHoliday}
          onClose={() => setSelected(null)}
        />
      )}

      {showSettings && config && (
        <Settings config={config} onSave={saveConfig} onClose={() => setShowSettings(false)} />
      )}

      {/* Tömeges művelet sáv */}
      {selectMode && selection.size > 0 && (
        <div className="fixed bottom-0 inset-x-0 z-40 flex justify-center pb-3 px-3 pointer-events-none">
          <div className="pointer-events-auto bg-slate-900 text-white rounded-full shadow-lg flex items-center gap-2 pl-4 pr-2 py-2">
            <span className="text-sm font-medium">{selection.size} nap kijelölve</span>
            <button
              onClick={() => setSelection(new Set())}
              className="text-xs px-2 py-1 text-slate-300 hover:text-white"
            >
              Mind töröl
            </button>
            <button
              onClick={() => setShowBulk(true)}
              className="text-sm px-4 py-1.5 bg-white text-slate-900 rounded-full font-medium"
            >
              Beállítás
            </button>
          </div>
        </div>
      )}

      {showBulk && (
        <BulkEditor
          count={selection.size}
          onApply={bulkApply}
          onClearDays={bulkClear}
          onClose={() => setShowBulk(false)}
        />
      )}
    </div>
  );
}
