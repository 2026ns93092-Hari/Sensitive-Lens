import { openDatabase } from "../backend/src/db/connection.mjs";
import { runMigrations } from "../backend/src/db/migrate.mjs";

const database = openDatabase();
try {
  const count = runMigrations(database);
  process.stdout.write(`Database migrations are current (${count} total).\n`);
} finally {
  database.close();
}
