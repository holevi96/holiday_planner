export type LeaveType = "mandatory" | "taken" | "planned";

export interface DayEntry {
  date: string; // YYYY-MM-DD
  leaveType: LeaveType | null; // szabi-típus (vagy nincs)
  work: boolean; // extra munka kapcsoló (független a szabitól)
  note: string;
}

export interface Config {
  startingDays: number;
  weekendWorkLimit: number;
}

export interface Summary {
  year: number;
  startingDays: number;
  weekendWorkLimit: number;
  weekendWorkUsed: number;
  earned: number;
  used: { mandatory: number; taken: number; planned: number; total: number };
  total: number;
  remaining: number;
}

export type BankHolidays = Record<string, string>; // date -> name

export interface HolidaysResponse {
  builtin: BankHolidays; // beégetett, nem törölhető
  custom: BankHolidays; // kézzel felvett, törölhető
}

export const LEAVE_LABELS: Record<LeaveType, string> = {
  mandatory: "Kötelező szabi",
  taken: "Kivett szabi",
  planned: "Tervezett szabi",
};

export const WORK_LABEL = "Extra munka (+1 szabi)";

export const TYPE_COLORS: Record<LeaveType | "work" | "bank", { bg: string; fg: string; dot: string }> = {
  mandatory: { bg: "#fecaca", fg: "#b91c1c", dot: "#ef4444" },
  taken: { bg: "#bfdbfe", fg: "#1d4ed8", dot: "#3b82f6" },
  planned: { bg: "#fef08a", fg: "#a16207", dot: "#eab308" },
  work: { bg: "#e9d5ff", fg: "#7e22ce", dot: "#a855f7" },
  bank: { bg: "#bbf7d0", fg: "#15803d", dot: "#22c55e" },
};
