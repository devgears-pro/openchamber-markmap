import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const testsRoot = join(root, 'tests');
const acceptanceRoot = join(testsRoot, 'acceptance');
const requirementsFile = join(root, 'docs', 'requirements.md');
const traceFile = join(root, 'docs', 'trace.md');

const walk = (directory: string): string[] =>
  readdirSync(directory, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? walk(join(directory, entry.name)) : [join(directory, entry.name)],
  );

const toRelative = (file: string): string => relative(root, file).split(sep).join('/');

const requirementsText = readFileSync(requirementsFile, 'utf8');
const userRequirementTitles = new Map<string, string>();
const requirementTitles = new Map<string, string>();
const requirementParents = new Map<string, Set<string>>();
const errors: string[] = [];

let currentUserRequirement: string | null = null;
for (const line of requirementsText.split('\n')) {
  const userRequirement = /^## (UR-\d+) (.+)$/u.exec(line);
  if (userRequirement !== null) {
    const id = userRequirement[1];
    const title = userRequirement[2]?.trim();
    if (id === undefined || title === undefined) continue;
    if (userRequirementTitles.has(id)) errors.push(`Duplicate user requirement: ${id}`);
    userRequirementTitles.set(id, title);
    currentUserRequirement = id;
    continue;
  }
  if (line.startsWith('## ')) {
    currentUserRequirement = null;
    continue;
  }
  const requirement = /^### (R-\d{2}) (.+)$/u.exec(line);
  if (requirement === null) continue;
  const id = requirement[1];
  const rawTitle = requirement[2]?.trim();
  if (id === undefined || rawTitle === undefined) continue;
  if (requirementTitles.has(id)) errors.push(`Duplicate requirement: ${id}`);
  requirementTitles.set(id, rawTitle.replace(/\s*\[[^\]]*\]\s*$/u, '').trim());
  const parents = new Set(rawTitle.match(/UR-\d+/gu) ?? []);
  if (currentUserRequirement !== null) parents.add(currentUserRequirement);
  requirementParents.set(id, parents);
}

const userRequirementIds = new Set(userRequirementTitles.keys());
const requirementIds = new Set(requirementTitles.keys());

const testFiles = [
  ...walk(testsRoot).filter((file) => file.endsWith('.test.ts')),
  ...walk(acceptanceRoot).filter((file) => file.endsWith('.spec.ts')),
];
const byFile = new Map<string, Set<string>>();
const byRequirement = new Map<string, { name: string; file: string }[]>();

for (const file of testFiles) {
  const text = readFileSync(file, 'utf8');
  const ids = new Set<string>();
  for (const match of text.matchAll(/(?:^|\n)\s*(?:test|it)\(\s*'([^']+)'/gu)) {
    const name = match[1];
    if (name === undefined) continue;
    for (const idMatch of name.matchAll(/\[(R-\d{2})\]/gu)) {
      const id = idMatch[1];
      if (id === undefined) continue;
      ids.add(id);
      const tests = byRequirement.get(id) ?? [];
      tests.push({ name, file: toRelative(file) });
      byRequirement.set(id, tests);
    }
  }
  byFile.set(toRelative(file), ids);
}

const byUserRequirement = new Map<string, Set<string>>();
for (const [id, parents] of requirementParents) {
  for (const parent of parents) {
    const children = byUserRequirement.get(parent) ?? new Set<string>();
    children.add(id);
    byUserRequirement.set(parent, children);
  }
}

for (const id of requirementIds) {
  const parents = requirementParents.get(id);
  if (parents === undefined || parents.size === 0) {
    errors.push(`User requirement parent missing for ${id}`);
    continue;
  }
  for (const parent of parents) {
    if (!userRequirementIds.has(parent)) {
      errors.push(`Requirement ${id} references unknown user requirement: ${parent}`);
    }
  }
}

for (const id of userRequirementIds) {
  if ((byUserRequirement.get(id)?.size ?? 0) === 0) {
    errors.push(`User requirement without a behavior requirement: ${id}`);
  }
}

const missing = [...requirementIds].filter((id) => (byRequirement.get(id)?.length ?? 0) === 0);
const unknown = [...byRequirement.keys()].filter((id) => !requirementIds.has(id));
const untagged = [...byFile.entries()].filter(([, ids]) => ids.size === 0).map(([file]) => file);

if (missing.length > 0) errors.push(`Requirements without tests: ${missing.join(', ')}`);
if (unknown.length > 0) errors.push(`Tests reference unknown requirements: ${unknown.join(', ')}`);
if (untagged.length > 0) errors.push(`Test files without a requirement: ${untagged.join(', ')}`);

if (errors.length > 0) {
  for (const error of errors) console.error(error);
  process.exit(1);
}

const number = (id: string): number => Number(id.slice(id.indexOf('-') + 1));
const sortIds = (ids: Iterable<string>): string[] => [...ids].sort((a, b) => number(a) - number(b));

const withParent = [...requirementIds].filter(
  (id) => (requirementParents.get(id)?.size ?? 0) > 0,
).length;
const withTest = [...requirementIds].filter(
  (id) => (byRequirement.get(id)?.length ?? 0) > 0,
).length;
const withChild = [...userRequirementIds].filter(
  (id) => (byUserRequirement.get(id)?.size ?? 0) > 0,
).length;

const traceLines = [
  '# Traceability Map',
  '',
  `Requirements: ${withTest}/${requirementIds.size} R covered, ${withChild}/${userRequirementIds.size} UR covered, ${testFiles.length} proof test files.`,
  '',
];
for (const id of sortIds(userRequirementIds)) {
  traceLines.push(`## ${id} ${userRequirementTitles.get(id) ?? ''}`, '');
  for (const requirement of sortIds(byUserRequirement.get(id) ?? [])) {
    traceLines.push(`### ${requirement} ${requirementTitles.get(requirement) ?? ''}`, '');
    const tests = [...(byRequirement.get(requirement) ?? [])].sort(
      (a, b) => a.file.localeCompare(b.file) || a.name.localeCompare(b.name),
    );
    for (const test of tests) traceLines.push(`- \`${test.name}\` (${test.file})`);
    traceLines.push('');
  }
}
const trace = `${traceLines.join('\n').trimEnd()}\n`;

if (process.argv.includes('--check')) {
  const current = existsSync(traceFile) ? readFileSync(traceFile, 'utf8') : '';
  if (current !== trace) {
    console.error('docs/trace.md is stale. Run `bun run check:requirements`.');
    process.exit(1);
  }
} else {
  writeFileSync(traceFile, trace);
}

console.log(
  `Requirements: ${requirementIds.size} R across ${userRequirementIds.size} UR, ${testFiles.length} proof test files. Trace: docs/trace.md.`,
);
console.log(
  `Coverage: ${withParent}/${requirementIds.size} R with a UR parent, ${withTest}/${requirementIds.size} R with a test, ${withChild}/${userRequirementIds.size} UR with an R child.`,
);

if (process.argv.includes('--tree')) console.log(`\n${trace}`);
