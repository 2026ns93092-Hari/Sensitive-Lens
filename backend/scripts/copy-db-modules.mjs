import { copyFile, mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const backendDirectory = fileURLToPath(new URL("../", import.meta.url));
const sourceDirectory = join(backendDirectory, "src", "db");
const outputDirectory = join(backendDirectory, "dist", "db");
const runtimeModules = ["check.mjs", "connection.mjs", "migrate.mjs", "paths.mjs"];

await mkdir(outputDirectory, { recursive: true });
await Promise.all(
  runtimeModules.map(async (moduleName) => {
    const outputPath = join(outputDirectory, moduleName);
    await mkdir(dirname(outputPath), { recursive: true });
    await copyFile(join(sourceDirectory, moduleName), outputPath);
  }),
);
