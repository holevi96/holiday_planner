// Magyar munkaszüneti napok (bank holidays). Auto-feltöltve, nem user-entry.
// Kulcs: ISO dátum (YYYY-MM-DD), érték: név.
export const BANK_HOLIDAYS: Record<number, Record<string, string>> = {
  2026: {
    "2026-01-01": "Újév",
    "2026-03-15": "Nemzeti ünnep",
    "2026-04-03": "Nagypéntek",
    "2026-04-06": "Húsvéthétfő",
    "2026-05-01": "A munka ünnepe",
    "2026-05-25": "Pünkösdhétfő",
    "2026-08-20": "Államalapítás ünnepe",
    "2026-10-23": "1956-os forradalom",
    "2026-11-01": "Mindenszentek",
    "2026-12-25": "Karácsony",
    "2026-12-26": "Karácsony másnapja",
  },
};

export function bankHolidaysFor(year: number): Record<string, string> {
  return BANK_HOLIDAYS[year] ?? {};
}

export function isBankHoliday(year: number, isoDate: string): boolean {
  return isoDate in bankHolidaysFor(year);
}
