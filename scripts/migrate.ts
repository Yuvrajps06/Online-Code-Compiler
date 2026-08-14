import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { pool, closePool } from "../src/db/pool.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const schemaPath = join(__dirname, "..", "src", "db", "schema.sql");

try {
  const sql = await readFile(schemaPath, "utf8");
  await pool.query(sql);
  console.log("Database migration complete");
} finally {
  await closePool();
}
