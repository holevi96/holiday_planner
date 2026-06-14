export const MONTH_NAMES = [
  "Január", "Február", "Március", "Április", "Május", "Június",
  "Július", "Augusztus", "Szeptember", "Október", "November", "December",
];

// Hét hétfőtől
export const WEEKDAY_SHORT = ["H", "K", "Sze", "Cs", "P", "Szo", "V"];

export function iso(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function daysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

// 0=hétfő ... 6=vasárnap
export function mondayIndex(year: number, month: number, day: number): number {
  const js = new Date(year, month, day).getDay(); // 0=vasárnap
  return (js + 6) % 7;
}

export function isWeekend(year: number, month: number, day: number): boolean {
  const js = new Date(year, month, day).getDay();
  return js === 0 || js === 6;
}

// Hónap rácsa: hétfővel kezdődő hetekbe rendezve (null = üres cella)
export function monthGrid(year: number, month: number): (number | null)[][] {
  const total = daysInMonth(year, month);
  const lead = mondayIndex(year, month, 1);
  const cells: (number | null)[] = Array(lead).fill(null);
  for (let d = 1; d <= total; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks: (number | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}
