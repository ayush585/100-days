"use server";

import { auth } from "@clerk/nextjs/server";
import { and, desc, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";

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
import { computeCurrentDay, loadDashboard } from "@/server/load-dashboard";
import { getDb } from "@/server/db/index";

async function requireUser(): Promise<string> {
  const { userId } = await auth();
  if (!userId) {
    throw new Error("Unauthorized");
  }
  return userId;
}

function revalidate() {
  revalidatePath("/dashboard");
}

async function upsertPrefPick(
  uid: string,
  pick:
    | { source: "catalog"; catalogId: number }
    | { source: "custom"; customId: string }
) {
  const db = getDb();
  if (pick.source === "catalog") {
    await db
      .insert(userPreferences)
      .values({
        userId: uid,
        todayPickCatalogId: pick.catalogId,
        todayPickCustomId: null,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: userPreferences.userId,
        set: {
          todayPickCatalogId: pick.catalogId,
          todayPickCustomId: null,
          updatedAt: new Date(),
        },
      });
  } else {
    await db
      .insert(userPreferences)
      .values({
        userId: uid,
        todayPickCatalogId: null,
        todayPickCustomId: pick.customId,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: userPreferences.userId,
        set: {
          todayPickCatalogId: null,
          todayPickCustomId: pick.customId,
          updatedAt: new Date(),
        },
      });
  }
}

function buildPostProdEntry(
  args: {
    name: string;
    niche: string;
    score: number;
    source: "catalog" | "custom";
    catalogId?: number;
    customId?: string;
  },
  currDay: number
): PostProdPayload {
  const id = `post-${args.source}-${args.catalogId ?? args.customId}`;
  return {
    id,
    name: args.name,
    niche: args.niche,
    score: args.score,
    status: "Developing",
    installs: 0,
    xPosts: 0,
    linkedinPosts: 0,
    publishDate: "",
    storeUrl: "",
    dayAdded: currDay,
    dailyChecks: {},
    source: args.source,
    catalogIdeaId: args.catalogId,
    customIdeaId: args.customId,
  };
}

export async function setCatalogIdeaDone(
  catalogId: number,
  done: boolean
): Promise<void> {
  const userId = await requireUser();
  const db = getDb();
  const currDay = computeCurrentDay();

  if (done) {
    await db
      .insert(catalogIdeaProgress)
      .values({ userId, catalogIdeaId: catalogId, done: true })
      .onConflictDoUpdate({
        target: [catalogIdeaProgress.userId, catalogIdeaProgress.catalogIdeaId],
        set: { done: true },
      });

    const row = await db
      .select()
      .from(catalogIdeas)
      .where(eq(catalogIdeas.id, catalogId))
      .limit(1);
    const idea = row[0];
    if (idea) {
      const payload = buildPostProdEntry(
        {
          name: idea.name,
          niche: idea.niche,
          score: idea.viralScore,
          source: "catalog",
          catalogId,
        },
        currDay
      );
      const existing = await db
        .select()
        .from(postProductionItems)
        .where(eq(postProductionItems.userId, userId));
      const exists = existing.some(
        (r) => (r.data as PostProdPayload).id === payload.id
      );
      if (!exists) {
        const maxSort = await db
          .select({ m: sql<number>`coalesce(max(${postProductionItems.sortOrder}), -1)` })
          .from(postProductionItems)
          .where(eq(postProductionItems.userId, userId));
        const next = (maxSort[0]?.m ?? -1) + 1;
        await db.insert(postProductionItems).values({
          userId,
          sortOrder: next,
          data: payload,
        });
      }
    }
  } else {
    await db
      .delete(catalogIdeaProgress)
      .where(
        and(
          eq(catalogIdeaProgress.userId, userId),
          eq(catalogIdeaProgress.catalogIdeaId, catalogId)
        )
      );
  }
  revalidate();
}

export async function setCustomIdeaDone(
  customId: string,
  done: boolean
): Promise<void> {
  const userId = await requireUser();
  const db = getDb();
  const currDay = computeCurrentDay();

  if (done) {
    await db
      .insert(customIdeaProgress)
      .values({ userId, customIdeaId: customId, done: true })
      .onConflictDoUpdate({
        target: [customIdeaProgress.userId, customIdeaProgress.customIdeaId],
        set: { done: true },
      });

    const row = await db
      .select()
      .from(customIdeas)
      .where(and(eq(customIdeas.userId, userId), eq(customIdeas.id, customId)))
      .limit(1);
    const idea = row[0];
    if (idea) {
      const payload = buildPostProdEntry(
        {
          name: idea.name,
          niche: idea.niche,
          score: idea.viralScore,
          source: "custom",
          customId,
        },
        currDay
      );
      const existing = await db
        .select()
        .from(postProductionItems)
        .where(eq(postProductionItems.userId, userId));
      const exists = existing.some(
        (r) => (r.data as PostProdPayload).id === payload.id
      );
      if (!exists) {
        const maxSort = await db
          .select({ m: sql<number>`coalesce(max(${postProductionItems.sortOrder}), -1)` })
          .from(postProductionItems)
          .where(eq(postProductionItems.userId, userId));
        const next = (maxSort[0]?.m ?? -1) + 1;
        await db.insert(postProductionItems).values({
          userId,
          sortOrder: next,
          data: payload,
        });
      }
    }
  } else {
    await db
      .delete(customIdeaProgress)
      .where(
        and(
          eq(customIdeaProgress.userId, userId),
          eq(customIdeaProgress.customIdeaId, customId)
        )
      );
  }
  revalidate();
}

export async function addCustomIdea(input: {
  name: string;
  description: string;
  niche: string;
  viralScore: number;
}): Promise<void> {
  const userId = await requireUser();
  const db = getDb();
  await db.insert(customIdeas).values({
    userId,
    name: input.name.trim(),
    description: input.description.trim(),
    niche: input.niche,
    viralScore: Math.min(100, Math.max(0, Math.round(input.viralScore))),
  });
  revalidate();
}

export async function deleteCustomIdea(customId: string): Promise<void> {
  const userId = await requireUser();
  const db = getDb();
  const pp = await db
    .select()
    .from(postProductionItems)
    .where(eq(postProductionItems.userId, userId));
  for (const row of pp) {
    const d = row.data as PostProdPayload;
    if (d.customIdeaId === customId) {
      await db
        .delete(postProductionItems)
        .where(eq(postProductionItems.id, row.id));
    }
  }
  await db
    .delete(customIdeas)
    .where(and(eq(customIdeas.userId, userId), eq(customIdeas.id, customId)));
  revalidate();
}

export async function setAttendanceDay(
  dayIndex: number,
  status: "present" | "absent"
): Promise<void> {
  const userId = await requireUser();
  if (dayIndex < 1 || dayIndex > 100) return;
  const db = getDb();
  await db
    .insert(attendanceDays)
    .values({ userId, dayIndex, status })
    .onConflictDoUpdate({
      target: [attendanceDays.userId, attendanceDays.dayIndex],
      set: { status },
    });
  revalidate();
}

export async function clearAttendanceDay(dayIndex: number): Promise<void> {
  const userId = await requireUser();
  const db = getDb();
  await db
    .delete(attendanceDays)
    .where(
      and(
        eq(attendanceDays.userId, userId),
        eq(attendanceDays.dayIndex, dayIndex)
      )
    );
  revalidate();
}

export async function toggleAttendanceDay(dayIndex: number): Promise<void> {
  const userId = await requireUser();
  const state = await loadDashboard(userId);
  const cur = state.attendance[dayIndex];
  const db = getDb();

  if (cur === "present") {
    await db
      .insert(attendanceDays)
      .values({ userId, dayIndex, status: "absent" })
      .onConflictDoUpdate({
        target: [attendanceDays.userId, attendanceDays.dayIndex],
        set: { status: "absent" },
      });
  } else if (cur === "absent") {
    await db
      .delete(attendanceDays)
      .where(
        and(
          eq(attendanceDays.userId, userId),
          eq(attendanceDays.dayIndex, dayIndex)
        )
      );
  } else {
    await db
      .insert(attendanceDays)
      .values({ userId, dayIndex, status: "present" })
      .onConflictDoUpdate({
        target: [attendanceDays.userId, attendanceDays.dayIndex],
        set: { status: "present" },
      });
  }
  revalidate();
}

export async function setWorkflowCheck(key: string, done: boolean): Promise<void> {
  const userId = await requireUser();
  const db = getDb();
  await db
    .insert(checklistState)
    .values({ userId, key, done })
    .onConflictDoUpdate({
      target: [checklistState.userId, checklistState.key],
      set: { done },
    });
  revalidate();
}

export async function setDashCheck(strippedKey: string, done: boolean): Promise<void> {
  const userId = await requireUser();
  const db = getDb();
  const key = `d-${strippedKey}`;
  await db
    .insert(checklistState)
    .values({ userId, key, done })
    .onConflictDoUpdate({
      target: [checklistState.userId, checklistState.key],
      set: { done },
    });
  revalidate();
}

export async function updatePostProdData(
  postIdInPayload: string,
  updater: (prev: PostProdPayload) => PostProdPayload
): Promise<void> {
  const userId = await requireUser();
  const db = getDb();
  const rows = await db
    .select()
    .from(postProductionItems)
    .where(eq(postProductionItems.userId, userId))
    .orderBy(desc(postProductionItems.createdAt));
  const row = rows.find((r) => (r.data as PostProdPayload).id === postIdInPayload);
  if (!row) return;
  const next = updater(row.data as PostProdPayload);
  await db
    .update(postProductionItems)
    .set({ data: next })
    .where(eq(postProductionItems.id, row.id));
  revalidate();
}

export async function saveDailyLog(input: {
  ext: string;
  day: number;
  cto: string;
  ceo: string;
  installs: number;
  notes: string;
}): Promise<void> {
  const userId = await requireUser();
  const db = getDb();
  const dateLabel = new Date().toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  await db.insert(dailyLogEntries).values({
    userId,
    dateLabel,
    day: input.day,
    ext: input.ext.trim(),
    cto: input.cto,
    ceo: input.ceo,
    installs: input.installs,
    notes: input.notes.trim(),
  });
  revalidate();
}

export async function pickRandomIdea(): Promise<void> {
  const userId = await requireUser();
  const state = await loadDashboard(userId);
  const pending = state.ideas.filter((i) => !i.done);
  if (!pending.length) return;
  const pool = pending.slice(0, Math.min(20, pending.length));
  const pick = pool[Math.floor(Math.random() * pool.length)]!;
  if (pick.source === "catalog" && pick.catalogId != null) {
    await upsertPrefPick(userId, {
      source: "catalog",
      catalogId: pick.catalogId,
    });
  } else if (pick.customId) {
    await upsertPrefPick(userId, { source: "custom", customId: pick.customId });
  }
  revalidate();
}
