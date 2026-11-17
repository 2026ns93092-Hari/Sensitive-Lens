import { execFileSync } from "node:child_process";
import { existsSync, unlinkSync } from "node:fs";
import { dirname, resolve } from "node:path";

const root = process.cwd();
const databasePath = resolve(
  root,
  process.env.DATABASE_PATH ?? "data/sensitive-lens.db",
);
const dataDirectory = resolve(root, "data");
if (dirname(databasePath) !== dataDirectory) {
  throw new Error("Database reset is limited to data/sensitive-lens.db.");
}

for (const suffix of ["", "-wal", "-shm"]) {
  const target = `${databasePath}${suffix}`;
  if (existsSync(target)) {
    unlinkSync(target);
  }
}

const npmCommand = process.platform === "win32" ? "npm.cmd" : "npm";
execFileSync(npmCommand, ["run", "db:migrate"], { cwd: root, stdio: "inherit" });
execFileSync(npmCommand, ["run", "db:seed"], { cwd: root, stdio: "inherit" });
