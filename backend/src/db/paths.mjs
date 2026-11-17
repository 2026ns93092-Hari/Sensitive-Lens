import { fileURLToPath } from "node:url";
import { resolve } from "node:path";

export const repositoryRoot = fileURLToPath(new URL("../../../", import.meta.url));
export const defaultDatabasePath = resolve(
  repositoryRoot,
  process.env.DATABASE_PATH ?? "data/sensitive-lens.db",
);
export const defaultMigrationsDirectory = resolve(
  repositoryRoot,
  "backend/src/db/migrations",
);
