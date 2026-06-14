import "dotenv/config";
import express from "express";
import cors from "cors";
import bcrypt from "bcryptjs";
import { z } from "zod";
import pool, { initDb } from "./db.js";
import { signToken, requireAuth, type AuthRequest } from "./auth.js";
import { bankHolidaysFor } from "./holidays.js";
import { computeSummary, getConfig, getCustomHolidays, getDays, holidaySet, isHoliday } from "./summary.js";

const app = express();

// CORS: éles környezetben a frontend origin(ek) CORS_ORIGIN env-ből (vesszővel elválasztva).
const corsOrigin = process.env.CORS_ORIGIN;
app.use(cors({ origin: corsOrigin ? corsOrigin.split(",").map((s) => s.trim()) : true }));
app.use(express.json());

// Health check (Render).
app.get("/", (_req, res) => res.json({ ok: true, service: "holiday-planner-api" }));

const credSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

const isoRe = /^\d{4}-\d{2}-\d{2}$/;
const leaveTypes = ["mandatory", "taken", "planned"] as const;

function isWeekend(isoDate: string): boolean {
  const d = new Date(isoDate + "T00:00:00Z").getUTCDay();
  return d === 0 || d === 6;
}

// Hibakezelő wrapper async route-okhoz.
type Handler = (req: AuthRequest, res: express.Response) => Promise<unknown>;
const h =
  (fn: Handler) =>
  (req: AuthRequest, res: express.Response, next: express.NextFunction) =>
    fn(req, res).catch(next);

// ---- Auth ----
app.post(
  "/auth/register",
  h(async (req, res) => {
    const parsed = credSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Hibás email vagy jelszó (min. 6 karakter)" });
    const { email, password } = parsed.data;
    const lower = email.toLowerCase();
    const exists = await pool.query("SELECT id FROM users WHERE email = $1", [lower]);
    if (exists.rowCount) return res.status(409).json({ error: "Ez az email már regisztrálva van" });
    const hash = bcrypt.hashSync(password, 10);
    const { rows } = await pool.query(
      "INSERT INTO users (email, password_hash) VALUES ($1, $2) RETURNING id",
      [lower, hash]
    );
    res.json({ token: signToken(rows[0].id), email: lower });
  })
);

app.post(
  "/auth/login",
  h(async (req, res) => {
    const parsed = credSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Hibás adatok" });
    const lower = parsed.data.email.toLowerCase();
    const { rows } = await pool.query("SELECT id, password_hash FROM users WHERE email = $1", [lower]);
    const user = rows[0] as { id: number; password_hash: string } | undefined;
    if (!user || !bcrypt.compareSync(parsed.data.password, user.password_hash)) {
      return res.status(401).json({ error: "Hibás email vagy jelszó" });
    }
    res.json({ token: signToken(user.id), email: lower });
  })
);

// ---- Config ----
app.get(
  "/config",
  requireAuth,
  h(async (req, res) => {
    const year = Number(req.query.year) || 2026;
    res.json(await getConfig(req.userId!, year));
  })
);

const configSchema = z.object({
  year: z.number().int(),
  startingDays: z.number().int().min(0).max(365),
  weekendWorkLimit: z.number().int().min(0).max(52),
});

app.put(
  "/config",
  requireAuth,
  h(async (req, res) => {
    const parsed = configSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Hibás konfiguráció" });
    const { year, startingDays, weekendWorkLimit } = parsed.data;
    await pool.query(
      `INSERT INTO year_config (user_id, year, starting_days, weekend_work_limit)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id, year) DO UPDATE SET starting_days = EXCLUDED.starting_days, weekend_work_limit = EXCLUDED.weekend_work_limit`,
      [req.userId!, year, startingDays, weekendWorkLimit]
    );
    res.json(await getConfig(req.userId!, year));
  })
);

// ---- Bank holidays: beégetett (builtin) + kézzel felvett (custom) ----
app.get(
  "/holidays",
  requireAuth,
  h(async (req, res) => {
    const year = Number(req.query.year) || 2026;
    res.json({ builtin: bankHolidaysFor(year), custom: await getCustomHolidays(req.userId!, year) });
  })
);

const customHolidaySchema = z.object({
  date: z.string().regex(isoRe),
  name: z.string().min(1).max(120),
});

app.post(
  "/holidays/custom",
  requireAuth,
  h(async (req, res) => {
    const parsed = customHolidaySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Hibás dátum vagy név" });
    const { date, name } = parsed.data;
    const year = Number(date.slice(0, 4));
    if (date in bankHolidaysFor(year)) {
      return res.status(409).json({ error: "Ez már hivatalos munkaszüneti nap" });
    }
    await pool.query(
      `INSERT INTO custom_holidays (user_id, date, name) VALUES ($1, $2, $3)
       ON CONFLICT (user_id, date) DO UPDATE SET name = EXCLUDED.name`,
      [req.userId!, date, name]
    );
    res.json({ date, name });
  })
);

app.delete(
  "/holidays/custom/:date",
  requireAuth,
  h(async (req, res) => {
    const date = req.params.date;
    if (!isoRe.test(date)) return res.status(400).json({ error: "Hibás dátum" });
    await pool.query("DELETE FROM custom_holidays WHERE user_id = $1 AND date = $2", [req.userId!, date]);
    res.json({ ok: true });
  })
);

// ---- Days ----
app.get(
  "/days",
  requireAuth,
  h(async (req, res) => {
    const year = Number(req.query.year) || 2026;
    res.json(await getDays(req.userId!, year));
  })
);

const daySchema = z.object({
  leaveType: z.enum(leaveTypes).nullable().optional(),
  work: z.boolean().optional(),
  note: z.string().max(500).optional(),
});

const bulkSchema = z.object({
  dates: z.array(z.string().regex(isoRe)).min(1).max(400),
  leaveType: z.enum(leaveTypes).nullable().optional(),
  work: z.boolean().optional(),
  note: z.string().max(500).optional(),
});

// ---- Bulk: ugyanazt állítja be sok napra (drag). FONTOS: a :date route ELŐTT! ----
app.put(
  "/days/bulk",
  requireAuth,
  h(async (req, res) => {
    const parsed = bulkSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Hibás bulk-adat" });
    const dates = Array.from(new Set(parsed.data.dates));
    const leaveType = parsed.data.leaveType ?? null;
    const work = parsed.data.work ?? false;
    const note = parsed.data.note ?? "";
    const userId = req.userId!;
    const year = Number(dates[0].slice(0, 4));

    // Hétvégi munka limit a TELJES batchre — szabival kiegyenlített és ünnepi napok nem számítanak
    if (work && !leaveType) {
      const { weekendWorkLimit } = await getConfig(userId, year);
      const holidays = await holidaySet(userId, year);
      const dateSet = new Set(dates);
      const existing = await getDays(userId, year);
      const untouched = existing.filter(
        (d) => d.work && !d.leaveType && isWeekend(d.date) && !holidays.has(d.date) && !dateSet.has(d.date)
      ).length;
      const added = dates.filter((dt) => isWeekend(dt) && !holidays.has(dt)).length;
      if (untouched + added > weekendWorkLimit) {
        return res.status(409).json({ error: `Túllépnéd a hétvégi munka limitet (${weekendWorkLimit})` });
      }
    }

    const isEmpty = !leaveType && !work && !note;
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      for (const dt of dates) {
        if (isEmpty) {
          await client.query("DELETE FROM day_entries WHERE user_id = $1 AND date = $2", [userId, dt]);
        } else {
          await client.query(
            `INSERT INTO day_entries (user_id, date, leave_type, work, note) VALUES ($1, $2, $3, $4, $5)
             ON CONFLICT (user_id, date) DO UPDATE SET leave_type = EXCLUDED.leave_type, work = EXCLUDED.work, note = EXCLUDED.note`,
            [userId, dt, leaveType, work ? 1 : 0, note]
          );
        }
      }
      await client.query("COMMIT");
    } catch (e) {
      await client.query("ROLLBACK");
      throw e;
    } finally {
      client.release();
    }

    res.json({ updated: dates.length, deleted: isEmpty });
  })
);

app.put(
  "/days/:date",
  requireAuth,
  h(async (req, res) => {
    const date = req.params.date;
    if (!isoRe.test(date)) return res.status(400).json({ error: "Hibás dátum" });
    const parsed = daySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Hibás nap-adat" });
    const leaveType = parsed.data.leaveType ?? null;
    const work = parsed.data.work ?? false;
    const note = parsed.data.note ?? "";
    const userId = req.userId!;
    const year = Number(date.slice(0, 4));

    // Üres nap → törlés
    if (!leaveType && !work && !note) {
      await pool.query("DELETE FROM day_entries WHERE user_id = $1 AND date = $2", [userId, date]);
      return res.json({ date, leaveType: null, work: false, note: "" });
    }

    // Hétvégi munka limit — munkaszüneti napon vagy szabival kiegyenlítve nem számít
    if (work && !leaveType && isWeekend(date) && !(await isHoliday(userId, date))) {
      const { weekendWorkLimit } = await getConfig(userId, year);
      const existing = await getDays(userId, year);
      let count = 0;
      for (const d of existing) {
        if (d.work && !d.leaveType && d.date !== date && isWeekend(d.date) && !(await isHoliday(userId, d.date))) {
          count += 1;
        }
      }
      if (count >= weekendWorkLimit) {
        return res.status(409).json({ error: `Elérted a hétvégi munka limitet (${weekendWorkLimit})` });
      }
    }

    await pool.query(
      `INSERT INTO day_entries (user_id, date, leave_type, work, note) VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (user_id, date) DO UPDATE SET leave_type = EXCLUDED.leave_type, work = EXCLUDED.work, note = EXCLUDED.note`,
      [userId, date, leaveType, work ? 1 : 0, note]
    );
    res.json({ date, leaveType, work, note });
  })
);

app.delete(
  "/days/:date",
  requireAuth,
  h(async (req, res) => {
    const date = req.params.date;
    if (!isoRe.test(date)) return res.status(400).json({ error: "Hibás dátum" });
    await pool.query("DELETE FROM day_entries WHERE user_id = $1 AND date = $2", [req.userId!, date]);
    res.json({ ok: true });
  })
);

// ---- Summary ----
app.get(
  "/summary",
  requireAuth,
  h(async (req, res) => {
    const year = Number(req.query.year) || 2026;
    res.json(await computeSummary(req.userId!, year));
  })
);

const PORT = Number(process.env.PORT) || 4000;
initDb()
  .then(() => app.listen(PORT, () => console.log(`Holiday Planner API → http://localhost:${PORT}`)))
  .catch((e) => {
    console.error("DB init hiba:", e);
    process.exit(1);
  });
