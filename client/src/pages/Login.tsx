import { useState } from "react";
import { api } from "../lib/api";

export default function Login({ onLogin }: { onLogin: (token: string) => void }) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = mode === "login" ? await api.login(email, password) : await api.register(email, password);
      onLogin(res.token);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Hiba");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-lg p-6">
        <h1 className="text-2xl font-bold mb-1">Szabi Tervező</h1>
        <p className="text-sm text-slate-500 mb-6">2026 · {mode === "login" ? "Belépés" : "Regisztráció"}</p>
        <form onSubmit={submit} className="space-y-3">
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="w-full px-3 py-2 border rounded-lg"
          />
          <input
            type="password"
            placeholder="Jelszó (min. 6 karakter)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
            className="w-full px-3 py-2 border rounded-lg"
          />
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={busy}
            className="w-full py-2 bg-slate-900 text-white rounded-lg font-medium disabled:opacity-50"
          >
            {busy ? "..." : mode === "login" ? "Belépés" : "Fiók létrehozása"}
          </button>
        </form>
        <button
          onClick={() => {
            setMode(mode === "login" ? "register" : "login");
            setError("");
          }}
          className="w-full mt-4 text-sm text-slate-500 hover:text-slate-900"
        >
          {mode === "login" ? "Nincs még fiókod? Regisztrálj" : "Van már fiókod? Lépj be"}
        </button>
      </div>
    </div>
  );
}
