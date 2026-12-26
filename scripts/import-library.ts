/// <reference types="node" />
/**
 * Converts the library spreadsheet into the bundled starting data.
 *   npm run import-library -- [path/to/library.xlsx]
 * Default input: data/youtube_kids_library.xlsx
 * Output: src/data/library/seed/library.json
 */
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { XlsxSheetCodec } from '../src/data/sheet/XlsxSheetCodec';

async function main() {
  const input = path.resolve(process.argv[2] ?? 'data/youtube_kids_library.xlsx');
  const output = path.resolve('src/data/library/seed/library.json');
  const buf = await readFile(input);
  const videos = await new XlsxSheetCodec().parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer);
  await writeFile(output, JSON.stringify(videos, null, 1) + '\n');
  const shorts = videos.filter((v) => v.kind === 'short').length;
  console.log(`Imported ${videos.length} videos (${shorts} Shorts, ${videos.length - shorts} regular) -> ${path.relative(process.cwd(), output)}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
