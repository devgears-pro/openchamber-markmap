import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const testsRoot = join(root, 'tests');
const acceptanceRoot = join(testsRoot, 'acceptance');
const requirementsFile = join(root, 'docs', 'requirements.md');

const walk = (directory: string): string[] =>
  readdirSync(directory, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? walk(join(directory, entry.name)) : [join(directory, entry.name)],
  );

const toRelative = (file: string): string => relative(root, file).split(sep).join('/');
const isTestPath = (file: string): boolean => /\.(?:test|spec)\.ts$/u.test(file);

const requirementsText = readFileSync(requirementsFile, 'utf8');
const requirementIds = new Set(
  [...requirementsText.matchAll(/^### (R-\d{2})\b/gmu)].flatMap((match) =>
    match[1] === undefined ? [] : [match[1]],
  ),
);

const testFiles = [
  ...walk(testsRoot).filter((file) => file.endsWith('.test.ts')),
  ...walk(acceptanceRoot).filter((file) => file.endsWith('.spec.ts')),
];
const acceptanceFiles = new Set(
  testFiles.filter((file) => file.startsWith(acceptanceRoot)).map(toRelative),
);
const byFile = new Map<string, Set<string>>();

for (const file of testFiles) {
  const text = readFileSync(file, 'utf8');
  const ids = new Set<string>();
  for (const match of text.matchAll(/\[(R-\d{2})\]/gu)) {
    const id = match[1];
    if (id !== undefined) ids.add(id);
  }
  byFile.set(toRelative(file), ids);
}

const traceSection = requirementsText.split(/^## Traceability$/mu)[1] ?? '';
const traceRows = new Map<string, Set<string>>();
const rowConflicts: string[] = [];

for (const match of traceSection.matchAll(/^\|\s*(R-\d{2})\s*\|\s*(.*?)\s*\|\s*$/gmu)) {
  const id = match[1];
  const cell = match[2];
  if (id === undefined || cell === undefined) continue;
  if (traceRows.has(id)) {
    rowConflicts.push(id);
    continue;
  }
  const entries = cell
    .split(',')
    .map((entry) => entry.trim().replaceAll('`', ''))
    .filter(Boolean);
  traceRows.set(id, new Set(entries));
}

const byRequirement = new Map<string, Set<string>>();
for (const [file, ids] of byFile) {
  for (const id of ids) {
    const files = byRequirement.get(id) ?? new Set<string>();
    files.add(file);
    byRequirement.set(id, files);
  }
}

const errors: string[] = [];

for (const id of rowConflicts) errors.push(`Duplicate traceability row: ${id}`);

for (const id of requirementIds) {
  const entries = traceRows.get(id);
  if (entries === undefined) {
    errors.push(`Traceability row missing for ${id}`);
    continue;
  }

  const actual = byRequirement.get(id) ?? new Set<string>();
  const covered = new Set<string>();
  for (const entry of entries) {
    if (entry === 'acceptance') {
      for (const file of actual) {
        if (acceptanceFiles.has(file)) covered.add(file);
      }
    } else if (isTestPath(entry)) {
      covered.add(entry);
    }
    if (entry.includes('/') && !existsSync(join(root, entry))) {
      errors.push(`Traceability for ${id} names a missing file: ${entry}`);
    }
  }
  for (const file of actual) {
    if (!covered.has(file)) errors.push(`Traceability for ${id} misses ${file}`);
  }
  for (const file of covered) {
    if (!actual.has(file))
      errors.push(`Traceability for ${id} lists ${file} without a test tagged [${id}]`);
  }
}

for (const id of traceRows.keys()) {
  if (!requirementIds.has(id))
    errors.push(`Traceability row references unknown requirement: ${id}`);
}

const missing = [...requirementIds].filter((id) => (byRequirement.get(id)?.size ?? 0) === 0);
const unknown = [...byRequirement.keys()].filter((id) => !requirementIds.has(id));
const untagged = [...byFile.entries()].filter(([, ids]) => ids.size === 0).map(([file]) => file);

if (missing.length > 0) errors.push(`Requirements without tests: ${missing.join(', ')}`);
if (unknown.length > 0) errors.push(`Tests reference unknown requirements: ${unknown.join(', ')}`);
if (untagged.length > 0) errors.push(`Test files without a requirement: ${untagged.join(', ')}`);

if (errors.length > 0) {
  for (const error of errors) console.error(error);
  process.exit(1);
}

console.log(
  `Requirements: ${requirementIds.size} mapped across ${testFiles.length} test files with ${traceRows.size} traceability rows.`,
);
