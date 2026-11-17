import { createHash, randomUUID } from "node:crypto";
import { createWriteStream } from "node:fs";
import { mkdir, rename, rm } from "node:fs/promises";
import { dirname } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";

export async function writeJsonlStream<T>(
  records: Iterable<T> | AsyncIterable<T>,
  finalPath: string,
): Promise<{ recordCount: number; sha256: string }> {
  const stagePath = `${finalPath}.${randomUUID()}.staged`;
  const hash = createHash("sha256");
  let recordCount = 0;
  await mkdir(dirname(finalPath), { recursive: true });

  async function* lines(): AsyncGenerator<string> {
    for await (const record of records) {
      const line = `${JSON.stringify(record)}\n`;
      hash.update(line);
      recordCount += 1;
      yield line;
    }
  }

  try {
    await pipeline(
      Readable.from(lines()),
      createWriteStream(stagePath, { flags: "wx" }),
    );
    await rename(stagePath, finalPath);
  } catch (error) {
    await rm(stagePath, { force: true });
    throw error;
  }

  return { recordCount, sha256: hash.digest("hex") };
}
