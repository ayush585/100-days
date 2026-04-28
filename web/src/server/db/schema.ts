import {
  boolean,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

export const attendanceStatusEnum = pgEnum("attendance_status", [
  "present",
  "absent",
]);

export const catalogIdeas = pgTable("catalog_ideas", {
  id: integer("id").primaryKey(),
  name: varchar("name", { length: 512 }).notNull(),
  description: text("description").notNull(),
  niche: varchar("niche", { length: 128 }).notNull(),
  viralScore: integer("viral_score").notNull(),
});

export const customIdeas = pgTable("custom_ideas", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: varchar("user_id", { length: 256 }).notNull(),
  name: varchar("name", { length: 512 }).notNull(),
  description: text("description").notNull(),
  niche: varchar("niche", { length: 128 }).notNull(),
  viralScore: integer("viral_score").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const catalogIdeaProgress = pgTable(
  "catalog_idea_progress",
  {
    userId: varchar("user_id", { length: 256 }).notNull(),
    catalogIdeaId: integer("catalog_idea_id")
      .notNull()
      .references(() => catalogIdeas.id, { onDelete: "cascade" }),
    done: boolean("done").default(false).notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.catalogIdeaId] })]
);

export const customIdeaProgress = pgTable(
  "custom_idea_progress",
  {
    userId: varchar("user_id", { length: 256 }).notNull(),
    customIdeaId: uuid("custom_idea_id")
      .notNull()
      .references(() => customIdeas.id, { onDelete: "cascade" }),
    done: boolean("done").default(false).notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.customIdeaId] })]
);

export const attendanceDays = pgTable(
  "attendance_days",
  {
    userId: varchar("user_id", { length: 256 }).notNull(),
    dayIndex: integer("day_index").notNull(),
    status: attendanceStatusEnum("status").notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.dayIndex] })]
);

export const checklistState = pgTable(
  "checklist_state",
  {
    userId: varchar("user_id", { length: 256 }).notNull(),
    key: varchar("key", { length: 64 }).notNull(),
    done: boolean("done").default(false).notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.key] })]
);

export type PostProdDailyChecks = Record<string, boolean>;

export type PostProdPayload = {
  id: string;
  name: string;
  niche: string;
  score: number;
  status: string;
  installs: number;
  xPosts: number;
  linkedinPosts: number;
  publishDate: string;
  storeUrl: string;
  dayAdded: number;
  dailyChecks: PostProdDailyChecks;
  source: "catalog" | "custom";
  catalogIdeaId?: number;
  customIdeaId?: string;
};

export const postProductionItems = pgTable("post_production_items", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: varchar("user_id", { length: 256 }).notNull(),
  sortOrder: integer("sort_order").default(0).notNull(),
  data: jsonb("data").$type<PostProdPayload>().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const dailyLogEntries = pgTable("daily_log_entries", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: varchar("user_id", { length: 256 }).notNull(),
  dateLabel: varchar("date_label", { length: 64 }).notNull(),
  day: integer("day").notNull(),
  ext: varchar("ext", { length: 512 }).notNull(),
  cto: varchar("cto", { length: 256 }).notNull(),
  ceo: varchar("ceo", { length: 256 }).notNull(),
  installs: integer("installs").default(0).notNull(),
  notes: text("notes").default("").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const userPreferences = pgTable("user_preferences", {
  userId: varchar("user_id", { length: 256 }).primaryKey(),
  todayPickCatalogId: integer("today_pick_catalog_id"),
  todayPickCustomId: uuid("today_pick_custom_id"),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});
