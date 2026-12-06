// Keep the "How LLMs Work" lessons and their companion code in sync.
//
// Lessons mark code blocks with the file they come from:
//
//     ```python file=lesson02_tokens/bpe_tokenizer.py
//     (anything)
//     ```
//
// This script replaces every such block's body with the real file from the
// companion project, then packs the project into a downloadable zip.
// The code is the source of truth; lessons never drift from what runs.
//
//   node scripts/sync-course-code.mjs            (project at ../tiny-llm-a-to-z)
//   COURSE_CODE_DIR=path node scripts/sync-course-code.mjs
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CODE = path.resolve(ROOT, process.env.COURSE_CODE_DIR || '../tiny-llm-a-to-z');
const LESSONS = path.join(ROOT, 'public/posts/how-llms-work');
const ZIP = path.join(ROOT, 'public/downloads/how-llms-work-code.zip');
const SKIP = new Set(['.venv', 'data', '__pycache__', '.git', '.pytest_cache', 'export', 'tokenizer.json', 'embeddings.json']); // generated files stay out of the download

if (!fs.existsSync(CODE)) {
  console.log(`sync-course-code: no companion project at ${CODE}; nothing to do.`);
  process.exit(0);
}

// ---------------------------------------------------------------- lessons
const BLOCK = /```(\w+) file=(\S+)\r?\n[\s\S]*?```/g;
const stats = { replaced: 0 };
const missing = [];
for (const name of fs.readdirSync(LESSONS).filter((f) => f.endsWith('.txt'))) {
  const file = path.join(LESSONS, name);
  const before = fs.readFileSync(file, 'utf8');
  const after = before.replace(BLOCK, (all, lang, rel) => {
    const src = path.join(CODE, rel);
    if (!fs.existsSync(src)) {
      missing.push(`${name}: ${rel}`);
      return all;
    }
    stats.replaced++;
    const body = fs.readFileSync(src, 'utf8').replace(/\r\n/g, '\n').trimEnd();
    return `\`\`\`${lang} file=${rel}\n${body}\n\`\`\``;
  });
  if (after !== before) fs.writeFileSync(file, after);
}

// ---------------------------------------------------------------- zip
// A minimal zip writer (deflate + CRC-32 from node:zlib), so the download
// needs no extra dependency.
const files = [];
const walk = (dir) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(entry.name) || entry.name.endsWith('.pt')) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else files.push(full);
  }
};
walk(CODE);
files.sort();

const local = [];
const central = [];
let offset = 0;
const DOS_TIME = 0;
const DOS_DATE = ((2026 - 1980) << 9) | (1 << 5) | 1; // fixed date: stable zips
for (const full of files) {
  const name = Buffer.from(
    `tiny-llm-a-to-z/${path.relative(CODE, full).split(path.sep).join('/')}`,
  );
  const data = fs.readFileSync(full);
  const deflated = zlib.deflateRawSync(data, { level: 9 });
  const crc = zlib.crc32(data);
  const header = Buffer.alloc(30);
  header.writeUInt32LE(0x04034b50, 0);
  header.writeUInt16LE(20, 4);
  header.writeUInt16LE(0, 6);
  header.writeUInt16LE(8, 8); // deflate
  header.writeUInt16LE(DOS_TIME, 10);
  header.writeUInt16LE(DOS_DATE, 12);
  header.writeUInt32LE(crc, 14);
  header.writeUInt32LE(deflated.length, 18);
  header.writeUInt32LE(data.length, 22);
  header.writeUInt16LE(name.length, 26);
  header.writeUInt16LE(0, 28);
  local.push(header, name, deflated);
  const entry = Buffer.alloc(46);
  entry.writeUInt32LE(0x02014b50, 0);
  entry.writeUInt16LE(20, 4);
  entry.writeUInt16LE(20, 6);
  entry.writeUInt16LE(0, 8);
  entry.writeUInt16LE(8, 10);
  entry.writeUInt16LE(DOS_TIME, 12);
  entry.writeUInt16LE(DOS_DATE, 14);
  entry.writeUInt32LE(crc, 16);
  entry.writeUInt32LE(deflated.length, 20);
  entry.writeUInt32LE(data.length, 24);
  entry.writeUInt16LE(name.length, 28);
  entry.writeUInt32LE(offset, 42);
  central.push(entry, name);
  offset += header.length + name.length + deflated.length;
}
const centralSize = central.reduce((n, b) => n + b.length, 0);
const end = Buffer.alloc(22);
end.writeUInt32LE(0x06054b50, 0);
end.writeUInt16LE(files.length, 8);
end.writeUInt16LE(files.length, 10);
end.writeUInt32LE(centralSize, 12);
end.writeUInt32LE(offset, 16);
fs.mkdirSync(path.dirname(ZIP), { recursive: true });
fs.writeFileSync(ZIP, Buffer.concat([...local, ...central, end]));

console.log(
  `sync-course-code: ${stats.replaced} code block(s) synced, ${files.length} file(s) zipped -> ${path.relative(ROOT, ZIP)}`,
);
if (missing.length) {
  console.log(`missing files:\n  ${missing.join('\n  ')}`);
  process.exitCode = 1;
}
