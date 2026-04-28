import { asc, desc, eq } from "drizzle-orm";
import type { PostProdPayload } from "@/server/db/schema";
import {
  attendanceDays,
  catalogIdeaProgress,
  catalogIdeas,
  checklistState,
  customIdeas,
  customIdeaProgress,
  dailyLogEntries,
  postProductionItems,
  userPreferences,
} from "@/server/db/schema";
import { getDb } from "@/server/db/index";

/** Match original HTML START_DATE logic (current challenge day counter) */
export const CHALLENGE_START = new Date("2025-01-01T12:00:00.000Z");

export function computeCurrentDay(now: Date = new Date()): number {
  const dayNum =
    Math.floor(
      (now.getTime() - CHALLENGE_START.getTime()) / (1000 * 60 * 60 * 24)
    ) + 1;
  return Math.min(Math.max(dayNum, 1), 100);
}

export type MergedIdeaRow = {
  stableKey: string;
  name: string;
  desc: string;
  niche: string;
  score: number;
  done: boolean;
  source: "catalog" | "custom";
  catalogId?: number;
  customId?: string;
};

export type DashboardState = {
  ideas: MergedIdeaRow[];
  attendance: Record<number, "present" | "absent">;
  checks: Record<string, boolean>;
  dashChecks: Record<string, boolean>;
  postProd: PostProdPayload[];
  logs: Array<{
    id: string;
    dateLabel: string;
    day: number;
    ext: string;
    cto: string;
    ceo: string;
    installs: number;
    notes: string;
    createdAt: string;
  }>;
  todayPick: null | {
    source: "catalog" | "custom";
    catalogId?: number;
    customId?: string;
    name: string;
    desc: string;
  };
  currDay: number;
  totals: { catalog: number; mergedCount: number };
};

export async function loadDashboard(userId: string): Promise<DashboardState> {
  const db = getDb();
  const currDay = computeCurrentDay();

  const [
    cats,
    catProgRows,
    customRows,
    custProgRows,
    attRows,
    checkRows,
    postRows,
    logRows,
    prefs,
  ] = await Promise.all([
    db.select().from(catalogIdeas),
    db.select().from(catalogIdeaProgress).where(eq(catalogIdeaProgress.userId, userId)),
    db.select().from(customIdeas).where(eq(customIdeas.userId, userId)),
    db.select().from(customIdeaProgress).where(eq(customIdeaProgress.userId, userId)),
    db.select().from(attendanceDays).where(eq(attendanceDays.userId, userId)),
    db.select().from(checklistState).where(eq(checklistState.userId, userId)),
    db
      .select()
      .from(postProductionItems)
      .where(eq(postProductionItems.userId, userId))
      .orderBy(asc(postProductionItems.sortOrder), desc(postProductionItems.createdAt)),
    db
      .select()
      .from(dailyLogEntries)
      .where(eq(dailyLogEntries.userId, userId))
      .orderBy(desc(dailyLogEntries.createdAt)),
    db
      .select()
      .from(userPreferences)
      .where(eq(userPreferences.userId, userId))
      .limit(1),
  ]);

  const catDone = new Map(catProgRows.map((r) => [r.catalogIdeaId, r.done]));
  const custDone = new Map(custProgRows.map((r) => [r.customIdeaId, r.done]));

  const catalogMerged: MergedIdeaRow[] = cats.map((c) => ({
    stableKey: `c-${c.id}`,
    catalogId: c.id,
    name: c.name,
    desc: c.description,
    niche: c.niche,
    score: c.viralScore,
    done: catDone.get(c.id) ?? false,
    source: "catalog",
  }));

  const customMerged: MergedIdeaRow[] = customRows.map((c) => ({
    stableKey: `u-${c.id}`,
    customId: c.id,
    name: c.name,
    desc: c.description,
    niche: c.niche,
    score: c.viralScore,
    done: custDone.get(c.id) ?? false,
    source: "custom",
  }));

  const ideas = [...catalogMerged, ...customMerged].sort(
    (a, b) => b.score - a.score
  );

  const attendance: Record<number, "present" | "absent"> = {};
  for (const r of attRows) {
    if (r.dayIndex >= 1 && r.dayIndex <= 100) {
      attendance[r.dayIndex] = r.status;
    }
  }

  const checks: Record<string, boolean> = {};
  const dashChecks: Record<string, boolean> = {};
  for (const r of checkRows) {
    if (r.key.startsWith("d-")) {
      dashChecks[r.key.slice(2)] = r.done;
    } else {
      checks[r.key] = r.done;
    }
  }

  const postProd: PostProdPayload[] = postRows.map(
    (r) => r.data as PostProdPayload
  );

  const logs = logRows.map((l) => ({
    id: l.id,
    dateLabel: l.dateLabel,
    day: l.day,
    ext: l.ext,
    cto: l.cto,
    ceo: l.ceo,
    installs: l.installs,
    notes: l.notes,
    createdAt: l.createdAt.toISOString(),
  }));

  let todayPick: DashboardState["todayPick"] = null;
  const pref = prefs[0];
  if (pref?.todayPickCatalogId != null) {
    const row = cats.find((c) => c.id === pref.todayPickCatalogId);
    if (row) {
      todayPick = {
        source: "catalog",
        catalogId: row.id,
        name: row.name,
        desc: row.description,
      };
    }
  } else if (pref?.todayPickCustomId) {
    const row = customRows.find((c) => c.id === pref.todayPickCustomId);
    if (row) {
      todayPick = {
        source: "custom",
        customId: row.id,
        name: row.name,
        desc: row.description,
      };
    }
  }

  if (!todayPick) {
    const firstPending = ideas.find((i) => !i.done);
    if (firstPending) {
      todayPick = {
        source: firstPending.source,
        catalogId: firstPending.catalogId,
        customId: firstPending.customId,
        name: firstPending.name,
        desc: firstPending.desc,
      };
    }
  }

  return {
    ideas,
    attendance,
    checks,
    dashChecks,
    postProd,
    logs,
    todayPick,
    currDay,
    totals: { catalog: cats.length, mergedCount: ideas.length },
  };
}
