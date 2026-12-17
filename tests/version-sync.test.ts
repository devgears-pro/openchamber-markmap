import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, test } from 'vitest';

const root = resolve(import.meta.dirname, '..');

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const parse = (path: string): Record<string, unknown> => {
  const value: unknown = JSON.parse(readFileSync(resolve(root, path), 'utf8'));
  if (!isRecord(value)) throw new Error(`${path} is not an object`);
  return value;
};

const arrayOf = (value: unknown, name: string): unknown[] => {
  if (!Array.isArray(value)) throw new Error(`${name} is not an array`);
  return value;
};

const recordOf = (value: unknown, name: string): Record<string, unknown> => {
  if (!isRecord(value)) throw new Error(`${name} is not an object`);
  return value;
};

describe('Orca version sync', () => {
  const packageJson = parse('package.json');
  const orcaManifest = parse('orca-plugin.json');
  const releaseConfig = parse('release-please-config.json');

  test('[R-42] keeps the Orca manifest on the package version', () => {
    expect(orcaManifest['version']).toBe(packageJson['version']);
  });

  test('[R-42] lets Release Please update the Orca manifest version', () => {
    const packages = recordOf(releaseConfig['packages'], 'packages');
    const pkg = recordOf(packages['.'], 'packages.');
    const extraFiles = arrayOf(pkg['extra-files'], 'extra-files');
    const orca = extraFiles
      .map((file) => recordOf(file, 'extra file'))
      .find((file) => file['path'] === 'orca-plugin.json');

    expect(orca).toEqual({
      type: 'json',
      path: 'orca-plugin.json',
      jsonpath: '$.version',
    });
  });

  test('[R-42] teaches the dev preview which files to update', () => {
    const script = readFileSync(resolve(root, 'scripts/dev-version.ts'), 'utf8');
    const workflow = readFileSync(resolve(root, '.github/workflows/dev-version.yml'), 'utf8');

    expect(script).toContain('orca-plugin.json');
    expect(workflow).toContain('orca-plugin.json');
  });
});
