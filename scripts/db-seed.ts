import { openDatabase } from "../backend/src/db/connection.mjs";
import { seedPatternReference } from "../backend/src/db/seed/index.js";

const database = openDatabase();
try {
  const count = seedPatternReference(database);
  process.stdout.write(`Seeded ${count} pattern reference records.\n`);
} finally {
  database.close();
}
