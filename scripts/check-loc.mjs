import { readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, relative, resolve } from 'node:path';

const MAX_LOC = 400;
const WARN_LOC = 300;
const VALID_EXTS = new Set(['.ts', '.tsx', '.css']);

const rootDir = resolve(process.cwd());
const srcDir = join(rootDir, 'src');
const args = process.argv.slice(2);
const strict = args.includes('--strict');
const targetFiles = args.filter((a) => !a.startsWith('--'));

function walk(dir, acc = []) {
  for (const entry of readdirSync(dir)) {
    const fullPath = join(dir, entry);
    const stat = statSync(fullPath);
    if (stat.isDirectory()) {
      walk(fullPath, acc);
    } else if (VALID_EXTS.has(extname(entry))) {
      acc.push(fullPath);
    }
  }
  return acc;
}

const filesToScan =
  targetFiles.length > 0
    ? targetFiles.flatMap((f) => {
        const resolved = resolve(rootDir, f);
        return statSync(resolved).isDirectory() ? walk(resolved) : [resolved];
      })
    : walk(srcDir);

const violations = [];
const warnings = [];

for (const filePath of filesToScan) {
  const content = readFileSync(filePath, 'utf8');
  const lines = content === '' ? 0 : content.split(/\r?\n/).length;
  const relPath = relative(rootDir, filePath).replaceAll('\\', '/');
  if (lines > MAX_LOC) {
    violations.push({ relPath, lines });
  } else if (lines > WARN_LOC) {
    warnings.push({ relPath, lines });
  }
}

violations.sort((a, b) => b.lines - a.lines);
warnings.sort((a, b) => b.lines - a.lines);

console.log(`Scanned ${filesToScan.length} files (limit: ${MAX_LOC} LoC, warn: ${WARN_LOC} LoC)`);

if (warnings.length > 0) {
  console.log(`\nWarnings (${warnings.length} files > ${WARN_LOC} LoC):`);
  for (const w of warnings) {
    console.log(`  WARN  ${String(w.lines).padStart(5)}  ${w.relPath}`);
  }
}

if (violations.length > 0) {
  console.log(`\nViolations (${violations.length} files > ${MAX_LOC} LoC):`);
  for (const v of violations) {
    console.log(`  FAIL  ${String(v.lines).padStart(5)}  ${v.relPath}`);
  }
  if (strict) {
    process.exit(1);
  }
} else {
  console.log('\nPASS: 0 files exceed 400 LoC.');
}
