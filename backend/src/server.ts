import { createServer } from "node:http";
import { createApp } from "./app.js";
import { loadEnvironment } from "./config/environment.js";
import { openDatabase } from "./db/connection.mjs";
import { runMigrations } from "./db/migrate.mjs";
import { seedPatternReference } from "./db/seed/index.js";
import { reconcileAllFinalizedManifests } from "./modules/export/manifest-reconciler.js";

const environment = loadEnvironment();
const database = openDatabase(environment.DATABASE_PATH);
runMigrations(database);
seedPatternReference(database);
const reconciliationIssues = await reconcileAllFinalizedManifests(database);
for (const issue of reconciliationIssues) {
  process.stderr.write(
    `${JSON.stringify({
      event: "manifest_reconciliation_failed",
      ...issue,
    })}\n`,
  );
}
const server = createServer(createApp(environment, database));

server.listen(environment.PORT, "127.0.0.1", () => {
  process.stdout.write(`Sensitive Lens API listening on ${environment.PORT}\n`);
});

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    server.close((error) => {
      database.close();
      if (error) {
        process.stderr.write("Failed to close the API server cleanly.\n");
        process.exitCode = 1;
      }
    });
  });
}
