const expectedExports = [
  "./db/connection",
  "./generation/lifecycle-manager",
  "./export/export.service",
];

for (const exportPath of expectedExports) {
  await import(`@sensitive-lens/backend/${exportPath.slice(2)}`);
}

console.log("Part 1A shared module exports are available.");
