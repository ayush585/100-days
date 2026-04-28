const fs = require("fs");
const path = require("path");
const htmlPath = path.join(
  __dirname,
  "..",
  "..",
  "chrome_extension_100day_notion.html"
);
const h = fs.readFileSync(htmlPath, "utf8");
const m = h.match(/const IDEAS=\[([\s\S]*?)\];/);
if (!m) throw new Error("IDEAS array not found");
const outDir = path.join(__dirname, "..", "src", "data");
fs.mkdirSync(outDir, { recursive: true });
const header = `/** Auto-generated from chrome_extension_100day_notion.html — do not edit by hand */
export const CATALOG_IDEAS_ROWS: [number, string, string, string, number][] = [
`;
const footer = `\n] as const;
`;
fs.writeFileSync(path.join(outDir, "catalog-ideas.ts"), header + m[1] + footer, "utf8");
console.log("Wrote catalog-ideas.ts");
