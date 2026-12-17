import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { describe, expect, test } from 'vitest';

const root = resolve(import.meta.dirname, '..');

const walk = (directory: string): string[] =>
  readdirSync(directory, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? walk(join(directory, entry.name)) : [join(directory, entry.name)],
  );

const sourcesOf = (directory: string): { file: string; text: string }[] =>
  walk(resolve(root, directory)).map((file) => ({ file, text: readFileSync(file, 'utf8') }));

describe('host isolation', () => {
  test('[R-41] keeps the core and Orca sources free of the OpenChamber SDK', () => {
    const files = [...sourcesOf('src/core'), ...sourcesOf('src/hosts/orca')];
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      expect(file.text, file.file).not.toContain('@openchamber/sdk');
    }
  });

  test('[R-41] keeps the OpenChamber host free of the Orca frame', () => {
    const files = sourcesOf('src/hosts/openchamber');
    for (const file of files) {
      expect(file.text, file.file).not.toContain('window.orca');
      expect(file.text, file.file).not.toContain('orca.document');
      expect(file.text, file.file).not.toContain('../orca');
    }
  });

  test('[R-41] keeps the chat block out of the Orca entry', () => {
    const files = sourcesOf('src/orca');
    for (const file of files) {
      expect(file.text, file.file).not.toContain('../chat');
      expect(file.text, file.file).not.toContain('mountChatBlock');
    }
  });

  test('[R-41] ships an Orca bundle without the OpenChamber host', () => {
    const source = readFileSync(resolve(root, 'orca/main.js'), 'utf8');
    expect(source).not.toContain('connectHost');
    expect(source).not.toContain('@openchamber/sdk');
    expect(source).not.toContain('openchamber.sdk');
    expect(source).not.toContain('data-oc-');
  });

  test('[R-41] ships the OpenChamber editor bundle without the Orca frame', () => {
    const source = readFileSync(resolve(root, 'editor/main.js'), 'utf8');
    expect(source).not.toContain('orca.document');
    expect(source).not.toContain('window.orca');
    expect(source).not.toContain('--orca-');
    expect(source).not.toContain('orca-plugin-frame');
  });
});
