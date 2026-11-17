import { writeJsonlStream } from "../generation/record-stream.js";

export function writeExportJsonl(
  records: AsyncIterable<unknown> | Iterable<unknown>,
  path: string,
): Promise<{ recordCount: number; sha256: string }> {
  return writeJsonlStream(records, path);
}
