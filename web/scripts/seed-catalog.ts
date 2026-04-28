import { config } from "dotenv";

config({ path: ".env.local" });
config({ path: ".env" });
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { CATALOG_IDEAS_ROWS } from "../src/data/catalog-ideas";
import * as schema from "../src/server/db/schema";

const url = process.env.DATABASE_URL;
if (!url) {
  throw new Error("DATABASE_URL is required for seeding");
}

const db = drizzle(neon(url), { schema });

async function main() {
  const rows = CATALOG_IDEAS_ROWS.map((r) => ({
    id: r[0],
    name: r[1],
    description: r[2],
    niche: r[3],
    viralScore: r[4],
  }));

  await db
    .insert(schema.catalogIdeas)
    .values(rows)
    .onConflictDoNothing({ target: schema.catalogIdeas.id });

  console.log(`Catalog seed done (${rows.length} rows, conflicts ignored).`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
