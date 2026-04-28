import { neon } from "@neondatabase/serverless";
import { drizzle, NeonHttpDatabase } from "drizzle-orm/neon-http";
import * as schema from "./schema";

export type Db = NeonHttpDatabase<typeof schema>;

let _db: Db | undefined;

/** Server-only Postgres client — call from Server Actions / RSC only. */
export function getDb(): Db {
  if (!_db) {
    const url = process.env.DATABASE_URL;
    if (!url) {
      throw new Error(
        "DATABASE_URL is not set. Add Neon connection string in .env.local"
      );
    }
    _db = drizzle(neon(url), { schema });
  }
  return _db;
}
