import { useState } from "react";
import type { Config } from "../lib/types";

export default function Settings({
  config,
  onSave,
  onClose,
}: {
  config: Config;
  onSave: (startingDays: number, weekendWorkLimit: number) => Promise<void>;
  onClose: () => void;
}) {
  const [startingDays, setStartingDays] = useState(config.startingDays);
  const [limit, setLimit] = useState(config.weekendWorkLimit);
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    try {
      await onSave(startingDays, limit);
      onClose();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-white w-full max-w-sm rounded-2xl shadow-xl p-5" onClick={(e) => e.stopPropagation()}>
        <h3 className="font-semibold mb-4">Beállítások (2026)</h3>
        <label className="block text-sm mb-3">
          <span className="text-slate-600">Éves szabi keret (induló nap)</span>
          <input
            type="number"
            min={0}
            max={365}
            value={startingDays}
            onChange={(e) => setStartingDays(Number(e.target.value))}
            className="w-full mt-1 px-3 py-2 border rounded-lg"
          />
          <span className="text-xs text-slate-400">Pl. előző évről hozott napokkal együtt.</span>
        </label>
        <label className="block text-sm mb-4">
          <span className="text-slate-600">Hétvégi munka limit</span>
          <input
            type="number"
            min={0}
            max={52}
            value={limit}
            onChange={(e) => setLimit(Number(e.target.value))}
            className="w-full mt-1 px-3 py-2 border rounded-lg"
          />
          <span className="text-xs text-slate-400">Hányszor dolgozhatsz hétvégén +1 szabiért.</span>
        </label>
        <div className="flex gap-2">
          <button onClick={save} disabled={busy} className="flex-1 py-2 bg-slate-900 text-white rounded-lg font-medium disabled:opacity-50">
            Mentés
          </button>
          <button onClick={onClose} className="px-4 py-2 border rounded-lg">
            Mégse
          </button>
        </div>
      </div>
    </div>
  );
}
