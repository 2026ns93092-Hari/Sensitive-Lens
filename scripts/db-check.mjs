import { openDatabase } from "../backend/src/db/connection.mjs";
import { checkDatabase } from "../backend/src/db/check.mjs";

const database = openDatabase();
try {
  const issues = checkDatabase(database);
  if (issues.length > 0) {
    for (const issue of issues) {
      process.stderr.write(`${issue}\n`);
    }
    process.exitCode = 1;
  } else {
    process.stdout.write("Database schema, integrity, patterns, and manifests pass.\n");
  }
} finally {
  database.close();
}
