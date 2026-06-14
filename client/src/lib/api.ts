import type { Config, DayEntry, HolidaysResponse, LeaveType, Summary } from "./types";

// Dev: üres → Vite proxy /api → :4000. Éles: VITE_API_URL = az API teljes URL-je.
const BASE = import.meta.env.VITE_API_URL || "/api";

let token: string | null = localStorage.getItem("token");

export function getToken() {
  return token;
}
export function setToken(t: string | null) {
  token = t;
  if (t) localStorage.setItem("token", t);
  else localStorage.removeItem("token");
}

async function req<T>(path: string, opts: RequestInit = {}): Promise<T> {
  const res = await fetch(BASE + path, {
    ...opts,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(opts.headers ?? {}),
    },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? `Hiba (${res.status})`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  register: (email: string, password: string) =>
    req<{ token: string; email: string }>("/auth/register", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  login: (email: string, password: string) =>
    req<{ token: string; email: string }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  getConfig: (year: number) => req<Config>(`/config?year=${year}`),
  setConfig: (year: number, startingDays: number, weekendWorkLimit: number) =>
    req<Config>("/config", {
      method: "PUT",
      body: JSON.stringify({ year, startingDays, weekendWorkLimit }),
    }),
  getHolidays: (year: number) => req<HolidaysResponse>(`/holidays?year=${year}`),
  addCustomHoliday: (date: string, name: string) =>
    req<{ date: string; name: string }>("/holidays/custom", {
      method: "POST",
      body: JSON.stringify({ date, name }),
    }),
  deleteCustomHoliday: (date: string) =>
    req<{ ok: true }>(`/holidays/custom/${date}`, { method: "DELETE" }),
  getDays: (year: number) => req<DayEntry[]>(`/days?year=${year}`),
  setDay: (date: string, leaveType: LeaveType | null, work: boolean, note: string) =>
    req<DayEntry>(`/days/${date}`, { method: "PUT", body: JSON.stringify({ leaveType, work, note }) }),
  deleteDay: (date: string) => req<{ ok: true }>(`/days/${date}`, { method: "DELETE" }),
  bulkSet: (dates: string[], leaveType: LeaveType | null, work: boolean, note: string) =>
    req<{ updated: number; deleted: boolean }>("/days/bulk", {
      method: "PUT",
      body: JSON.stringify({ dates, leaveType, work, note }),
    }),
  getSummary: (year: number) => req<Summary>(`/summary?year=${year}`),
};
