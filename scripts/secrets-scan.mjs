import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));

export function findCredentialFindings(content) {
  const findings = [];
  const patterns = [
    /-----BEGIN [A-Z ]*PRIVATE KEY-----/g,
    /\b(?:api[_-]?key|api[_-]?token|client[_-]?secret|secret|password|token|access[_-]?token|auth[_-]?token)\b\s*[:=]\s*["']?(?!replace|placeholder|example|changeme|your[-_]|<)([A-Za-z0-9+/_=-]{20,})/gi,
  ];

  for (const pattern of patterns) {
    for (const match of content.matchAll(pattern)) {
      const line = content.slice(0, match.index).split(/\r?\n/).length;
      findings.push({ line });
    }
  }
  return findings;
}

function trackedAndUntrackedFiles() {
  const output = execFileSync(
    "git",
    ["ls-files", "--cached", "--others", "--exclude-standard", "-z"],
    { cwd: root, encoding: "utf8" },
  );
  return output.split("\0").filter(Boolean);
}

function main() {
  const files = trackedAndUntrackedFiles();
  const findings = [];

  for (const relativePath of files) {
    const path = resolve(root, relativePath);
    if (!existsSync(path) || !statSync(path).isFile()) {
      continue;
    }
    const content = readFileSync(path, "utf8");
    for (const finding of findCredentialFindings(content)) {
      findings.push({ file: relativePath, line: finding.line });
    }
  }

  if (findings.length > 0) {
    for (const finding of findings) {
      process.stderr.write(
        `${finding.file}:${finding.line}: credential-like content detected (redacted)\n`,
      );
    }
    process.exitCode = 1;
    return;
  }
  process.stdout.write("No credential-like content found in repository files.\n");
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  main();
}
