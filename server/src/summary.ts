import pool from "./db.js";
import { bankHolidaysFor } from "./holidays.js";

export type LeaveType = "mandatory" | "taken" | "planned";

export interface DayEntry {
  date: string;
  leaveType: LeaveType | null;
  work: boolean;
  note: string;
}

interface DayRow {
  date: string;
  leave_type: LeaveType | null;
  work: number;
  note: string;
}

function isWeekend(isoDate: string): boolean {
  const d = new Date(isoDate + "T00:00:00Z").getUTCDay();
  return d === 0 || d === 6;
}

export async function getConfig(userId: number, year: number) {
  await pool.query(
    "INSERT INTO year_config (user_id, year) VALUES ($1, $2) ON CONFLICT (user_id, year) DO NOTHING",
    [userId, year]
  );
  const { rows } = await pool.query(
    "SELECT starting_days, weekend_work_limit FROM year_config WHERE user_id = $1 AND year = $2",
    [userId, year]
  );
  const row = rows[0] as { starting_days: number; weekend_work_limit: number };
  return { startingDays: row.starting_days, weekendWorkLimit: row.weekend_work_limit };
}

export async function getCustomHolidays(userId: number, year: number): Promise<Record<string, string>> {
  const { rows } = await pool.query(
    "SELECT date, name FROM custom_holidays WHERE user_id = $1 AND date LIKE $2 ORDER BY date",
    [userId, `${year}-%`]
  );
  const map: Record<string, string> = {};
  for (const r of rows as { date: string; name: string }[]) map[r.date] = r.name;
  return map;
}

// Az adott év összes munkaszüneti napja (beégetett + kézi) halmazként.
export async function holidaySet(userId: number, year: number): Promise<Set<string>> {
  const custom = await getCustomHolidays(userId, year);
  return new Set([...Object.keys(bankHolidaysFor(year)), ...Object.keys(custom)]);
}

// Egyetlen dátum munkaszüneti nap-e (beégetett VAGY kézi).
export async function isHoliday(userId: number, isoDate: string): Promise<boolean> {
  const year = Number(isoDate.slice(0, 4));
  if (isoDate in bankHolidaysFor(year)) return true;
  const { rowCount } = await pool.query(
    "SELECT 1 FROM custom_holidays WHERE user_id = $1 AND date = $2",
    [userId, isoDate]
  );
  return !!rowCount;
}

export async function getDays(userId: number, year: number): Promise<DayEntry[]> {
  const { rows } = await pool.query(
    "SELECT date, leave_type, work, note FROM day_entries WHERE user_id = $1 AND date LIKE $2 ORDER BY date",
    [userId, `${year}-%`]
  );
  return (rows as DayRow[]).map((r) => ({
    date: r.date,
    leaveType: r.leave_type,
    work: r.work === 1,
    note: r.note,
  }));
}

export async function computeSummary(userId: number, year: number) {
  const { startingDays, weekendWorkLimit } = await getConfig(userId, year);
  const days = await getDays(userId, year);
  const holidays = await holidaySet(userId, year);

  const used = { mandatory: 0, taken: 0, planned: 0 };
  let earned = 0;
  let weekendWorkUsed = 0;

  for (const d of days) {
    // Szabi + munka ugyanazon a napon → kiegyenlítik egymást, egyik se számít.
    if (d.leaveType && d.work) continue;
    if (d.leaveType) used[d.leaveType] += 1;
    if (d.work) {
      earned += 1;
      if (isWeekend(d.date) && !holidays.has(d.date)) weekendWorkUsed += 1;
    }
  }

  const totalUsed = used.mandatory + used.taken + used.planned;
  const total = startingDays + earned;
  const remaining = total - totalUsed;

  return {
    year,
    startingDays,
    weekendWorkLimit,
    weekendWorkUsed,
    earned,
    used: { ...used, total: totalUsed },
    total,
    remaining,
  };
}
