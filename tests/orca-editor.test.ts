import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import type { EditorDocument, ThemeMode } from '../src/core/contract';
import type { OrcaEditorSession, OrcaFrameApi, OrcaFrameEventPayload } from '../src/hosts/orca/api';
import { createOrcaHost, mountOrcaEditor } from '../src/hosts/orca/editor';
import type {
  MarkmapColorScheme,
  MarkmapFactory,
  MarkmapMount,
  MarkmapView,
} from '../src/markmap/view';

type SessionHarness = {
  session: OrcaEditorSession;
  changes: string[];
  flushCount: () => number;
  replace: (value: string) => void;
  disposed: () => number;
  replaceDisposed: () => number;
};

const createSession = (value: string, readOnly = false, flushError?: string): SessionHarness => {
  let current = value;
  let replaceHandler: ((next: string) => void) | null = null;
  let disposeCount = 0;
  let replaceDisposeCount = 0;
  let flushes = 0;
  const changes: string[] = [];
  const session: OrcaEditorSession = {
    get value() {
      return current;
    },
    readOnly,
    change: (next) => {
      changes.push(next);
      current = next;
    },
    flush: () => {
      flushes += 1;
      return flushError === undefined ? Promise.resolve() : Promise.reject(new Error(flushError));
    },
    onReplace: (handler) => {
      replaceHandler = handler;
      return {
        dispose: () => {
          replaceDisposeCount += 1;
          replaceHandler = null;
        },
      };
    },
    dispose: () => {
      disposeCount += 1;
    },
  };
  return {
    session,
    changes,
    flushCount: () => flushes,
    replace: (next) => {
      current = next;
      replaceHandler?.(next);
    },
    disposed: () => disposeCount,
    replaceDisposed: () => replaceDisposeCount,
  };
};

type OrcaOptions = {
  shell: boolean;
  rejectExternal: boolean;
};

type OrcaHarness = {
  api: OrcaFrameApi;
  urls: string[];
  emitTheme: (mode: 'light' | 'dark') => void;
  emitEmptyTheme: () => void;
  emitFlush: () => unknown;
  themeDisposed: () => number;
  flushDisposed: () => number;
};

const createOrca = (
  session?: OrcaEditorSession,
  options: Partial<OrcaOptions> = {},
): OrcaHarness => {
  let themeHandler: ((payload: OrcaFrameEventPayload) => unknown) | null = null;
  let flushHandler: ((payload: OrcaFrameEventPayload) => unknown) | null = null;
  let themeDisposeCount = 0;
  let flushDisposeCount = 0;
  const urls: string[] = [];
  const shell =
    options.shell === false
      ? undefined
      : {
          openExternal: (url: string): Promise<{ opened: boolean }> => {
            urls.push(url);
            return options.rejectExternal === true
              ? Promise.reject(new Error('denied'))
              : Promise.resolve({ opened: true });
          },
        };
  const documentApi =
    session === undefined
      ? undefined
      : {
          session: () => Promise.resolve(session),
        };
  const api: OrcaFrameApi = {
    ...(documentApi === undefined ? {} : { document: documentApi }),
    ...(shell === undefined ? {} : { shell }),
    on: (event, handler) => {
      if (event === 'theme') {
        themeHandler = handler;
      } else {
        flushHandler = handler;
      }
      return {
        dispose: () => {
          if (event === 'theme') {
            themeDisposeCount += 1;
            themeHandler = null;
          } else {
            flushDisposeCount += 1;
            flushHandler = null;
          }
        },
      };
    },
  };
  return {
    api,
    urls,
    emitTheme: (mode) => themeHandler?.({ colorScheme: mode }),
    emitEmptyTheme: () => themeHandler?.(undefined),
    emitFlush: () => flushHandler?.(undefined),
    themeDisposed: () => themeDisposeCount,
    flushDisposed: () => flushDisposeCount,
  };
};

type FactoryHarness = {
  factory: MarkmapFactory;
  mounts: MarkmapMount[];
  colorSchemes: MarkmapColorScheme[];
  snapshots: () => number;
  destroyed: () => number;
};

const createFactory = (snapshot: string | null = null): FactoryHarness => {
  const mounts: MarkmapMount[] = [];
  const colorSchemes: MarkmapColorScheme[] = [];
  let destroyCount = 0;
  let snapshotCount = 0;
  const toolbar = document.createElement('div');
  const view: MarkmapView = {
    layout: 'two-sided',
    tasksOpen: false,
    toolbar,
    toggleTasks: () => undefined,
    setLayout: () => undefined,
    setColorScheme: (scheme) => {
      colorSchemes.push(scheme);
    },
    addMarker: () => undefined,
    editNotes: () => undefined,
    createGroup: () => undefined,
    resetView: () => undefined,
    commit: () => undefined,
    snapshotForSave: () => {
      snapshotCount += 1;
      return snapshot;
    },
    destroy: () => {
      destroyCount += 1;
    },
  };
  return {
    factory: (mount) => {
      mounts.push(mount);
      return { ok: true, view };
    },
    mounts,
    colorSchemes,
    snapshots: () => snapshotCount,
    destroyed: () => destroyCount,
  };
};

describe('Orca editor host', () => {
  let root: HTMLDivElement;
  const disposers: (() => void)[] = [];

  beforeEach(() => {
    document.body.replaceChildren();
    document.head.replaceChildren();
    document.documentElement.className = '';
    document.documentElement.removeAttribute('style');
    root = document.createElement('div');
    root.id = 'root';
    document.body.append(root);
  });

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    vi.restoreAllMocks();
  });

  test('[R-40] renders the Orca document as an editable Markmap', async () => {
    document.documentElement.className = 'dark';
    const session = createSession('# Root\n');
    const orca = createOrca(session.session);
    const factory = createFactory();

    const mount = await mountOrcaEditor(orca.api, root, { createMarkmap: factory.factory });
    disposers.push(mount.dispose);

    expect(factory.mounts).toHaveLength(1);
    expect(factory.mounts[0]?.markdown).toBe('# Root\n');
    expect(factory.mounts[0]?.editable).toBe(true);
    expect(factory.mounts[0]?.colorScheme).toBe('dark');
    expect(root.querySelector('.mm-markmap-svg')).not.toBeNull();
  });

  test('[R-40] renders a read-only Orca document without editing', async () => {
    const session = createSession('# Root\n', true);
    const factory = createFactory();

    const mount = await mountOrcaEditor(createOrca(session.session).api, root, {
      createMarkmap: factory.factory,
    });
    disposers.push(mount.dispose);

    expect(factory.mounts[0]?.editable).toBe(false);
    expect(mount.snapshot()).toEqual({ content: '# Root\n' });
  });

  test('[R-40] passes an empty Orca document to the core', async () => {
    const session = createSession('');
    const factory = createFactory();
    const mount = await mountOrcaEditor(createOrca(session.session).api, root, {
      createMarkmap: factory.factory,
    });
    disposers.push(mount.dispose);

    expect(factory.mounts[0]?.markdown).toBe('');
    expect(factory.mounts[0]?.editable).toBe(true);
  });

  test('[R-40] sends a changed text to the Orca session', async () => {
    const session = createSession('# Root\n');
    const factory = createFactory();
    const mount = await mountOrcaEditor(createOrca(session.session).api, root, {
      createMarkmap: factory.factory,
    });
    disposers.push(mount.dispose);
    const lastMount = factory.mounts[0];
    if (lastMount === undefined) throw new Error('No mount');

    lastMount.onDraft({ source: '# Root\n\n## Branch\n', selection: 0 });

    expect(session.changes).toEqual(['# Root\n\n## Branch\n']);
  });

  test('[R-40] flushes an open note on save', async () => {
    const note = '# Root\n\n```markmap-note\nNote\n```\n';
    const session = createSession('# Root\n');
    const factory = createFactory(note);
    const orca = createOrca(session.session);
    const mount = await mountOrcaEditor(orca.api, root, {
      createMarkmap: factory.factory,
    });
    disposers.push(mount.dispose);

    await orca.emitFlush();

    expect(factory.snapshots()).toBe(1);
    expect(session.changes).toEqual([note]);
    expect(session.flushCount()).toBe(1);
  });

  test('[R-40] skips an unchanged text and forwards a change', () => {
    const session = createSession('# Root\n');
    const adapter = createOrcaHost(createOrca().api, session.session);
    disposers.push(adapter.dispose);

    adapter.host.onText('# Root\n');
    adapter.host.onText('# Changed\n');
    adapter.host.onText('# Changed\n');

    expect(session.changes).toEqual(['# Changed\n']);
  });

  test('[R-40] emits the current document and read-only state to a subscriber', () => {
    const session = createSession('# Root\n', true);
    const adapter = createOrcaHost(createOrca().api, session.session);
    disposers.push(adapter.dispose);
    const documents: EditorDocument[] = [];

    adapter.host.onDocument((document) => {
      documents.push(document);
    });

    expect(documents).toEqual([{ encoding: 'text', content: '# Root\n', readOnly: true }]);
  });

  test('[R-40] emits a replacement document', () => {
    const session = createSession('# Root\n');
    const adapter = createOrcaHost(createOrca().api, session.session);
    disposers.push(adapter.dispose);
    const documents: EditorDocument[] = [];

    adapter.host.onDocument((document) => {
      documents.push(document);
    });
    session.replace('# Outside\n');

    expect(documents.at(-1)).toEqual({
      encoding: 'text',
      content: '# Outside\n',
      readOnly: false,
    });
  });

  test('[R-40] remounts the map on an outside replacement', async () => {
    const session = createSession('# Root\n');
    const factory = createFactory();
    const mount = await mountOrcaEditor(createOrca(session.session).api, root, {
      createMarkmap: factory.factory,
    });
    disposers.push(mount.dispose);

    session.replace('# Outside\n');

    expect(factory.mounts).toHaveLength(2);
    expect(factory.mounts[1]?.markdown).toBe('# Outside\n');
    expect(factory.destroyed()).toBe(1);
  });

  test('[R-40] reports the Orca theme mode and follows changes', () => {
    const orca = createOrca();
    const adapter = createOrcaHost(orca.api, createSession('').session);
    disposers.push(adapter.dispose);
    const modes: ThemeMode[] = [];

    adapter.host.onReady((mode) => {
      modes.push(mode);
    });

    expect(modes).toEqual(['light']);
    expect(document.documentElement.style.getPropertyValue('--oc-bg')).toBe(
      'var(--orca-background, #1b1b1f)',
    );
    expect(document.documentElement.style.colorScheme).toBe('light');

    orca.emitTheme('dark');

    expect(modes).toEqual(['light', 'dark']);
    expect(document.documentElement.style.colorScheme).toBe('dark');
    expect(document.documentElement.style.getPropertyValue('--oc-border')).toBe(
      'var(--orca-border, #34343c)',
    );
    expect(document.documentElement.style.getPropertyValue('--oc-warning-text')).toBe(
      'var(--orca-destructive, #f0c36a)',
    );
  });

  test('[R-40] ignores an empty theme payload', () => {
    const orca = createOrca();
    const adapter = createOrcaHost(orca.api, createSession('').session);
    disposers.push(adapter.dispose);
    const modes: ThemeMode[] = [];

    adapter.host.onReady((mode) => {
      modes.push(mode);
    });
    orca.emitEmptyTheme();

    expect(modes).toEqual(['light']);
    expect(document.documentElement.style.colorScheme).toBe('light');
  });

  test('[R-40] updates the mounted map on a theme change', async () => {
    document.documentElement.className = 'dark';
    const session = createSession('# Root\n');
    const orca = createOrca(session.session);
    const factory = createFactory();
    const mount = await mountOrcaEditor(orca.api, root, { createMarkmap: factory.factory });
    disposers.push(mount.dispose);

    orca.emitTheme('light');

    expect(factory.colorSchemes.at(-1)).toBe('light');
  });

  test('[R-40] warns on a notice and an unsupported file', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const adapter = createOrcaHost(createOrca().api, createSession('').session);
    disposers.push(adapter.dispose);

    adapter.host.onNotice('Duplicate identity');
    adapter.host.onUnsupported();

    expect(warn.mock.calls).toEqual([
      ['Markmap: Duplicate identity'],
      ['Markmap: unsupported file'],
    ]);
  });

  test('[R-40] opens an external link through the Orca shell', () => {
    const orca = createOrca();
    const adapter = createOrcaHost(orca.api, createSession('').session);
    disposers.push(adapter.dispose);

    adapter.host.openExternal('https://example.com/docs');

    expect(orca.urls).toEqual(['https://example.com/docs']);
  });

  test('[R-40] ignores a rejected Orca link', async () => {
    const orca = createOrca(undefined, { rejectExternal: true });
    const adapter = createOrcaHost(orca.api, createSession('').session);
    disposers.push(adapter.dispose);

    adapter.host.openExternal('https://reject.example/docs');
    await Promise.resolve();

    expect(orca.urls).toEqual(['https://reject.example/docs']);
  });

  test('[R-40] tolerates an Orca frame without a shell', () => {
    const orca = createOrca(undefined, { shell: false });
    const adapter = createOrcaHost(orca.api, createSession('').session);
    disposers.push(adapter.dispose);

    adapter.host.openExternal('https://example.com/docs');

    expect(orca.urls).toEqual([]);
  });

  test('[R-40] disposes the Orca session, theme listener, and map', async () => {
    const session = createSession('# Root\n');
    const orca = createOrca(session.session);
    const factory = createFactory();
    const mount = await mountOrcaEditor(orca.api, root, { createMarkmap: factory.factory });

    mount.dispose();
    await Promise.resolve();
    await Promise.resolve();

    expect(session.flushCount()).toBe(1);
    expect(session.disposed()).toBe(1);
    expect(session.replaceDisposed()).toBe(1);
    expect(orca.themeDisposed()).toBe(1);
    expect(orca.flushDisposed()).toBe(1);
    expect(factory.destroyed()).toBe(1);
    expect(root.childElementCount).toBe(0);
  });

  test('[R-40] flushes pending text on dispose', async () => {
    const session = createSession('# Root\n');
    const factory = createFactory();
    const mount = await mountOrcaEditor(createOrca(session.session).api, root, {
      createMarkmap: factory.factory,
    });
    const lastMount = factory.mounts[0];
    if (lastMount === undefined) throw new Error('No mount');

    lastMount.onDraft({ source: '# Draft\n', selection: 0 });
    mount.dispose();
    await Promise.resolve();
    await Promise.resolve();

    expect(session.flushCount()).toBe(1);
    expect(session.disposed()).toBe(1);
  });

  test('[R-40] disposes the session when the final flush fails', async () => {
    const session = createSession('# Root\n', false, 'flush failed');
    const factory = createFactory();
    const mount = await mountOrcaEditor(createOrca(session.session).api, root, {
      createMarkmap: factory.factory,
    });

    mount.dispose();
    await Promise.resolve();
    await Promise.resolve();

    expect(session.flushCount()).toBe(1);
    expect(session.disposed()).toBe(1);
  });

  test('[R-40] disposes the editor once', async () => {
    const session = createSession('# Root\n');
    const factory = createFactory();
    const mount = await mountOrcaEditor(createOrca(session.session).api, root, {
      createMarkmap: factory.factory,
    });

    mount.dispose();
    mount.dispose();
    await Promise.resolve();
    await Promise.resolve();

    expect(session.flushCount()).toBe(1);
    expect(session.disposed()).toBe(1);
  });

  test('[R-40] fails without the Orca document API', async () => {
    const factory = createFactory();

    await expect(
      mountOrcaEditor(createOrca().api, root, { createMarkmap: factory.factory }),
    ).rejects.toThrow('Markmap: missing Orca document API');
    expect(factory.mounts).toHaveLength(0);
  });

  test('[R-40] disposes the session when the mount fails', async () => {
    const session = createSession('# Root\n');
    const factory: MarkmapFactory = () => {
      throw new Error('mount failed');
    };

    await expect(
      mountOrcaEditor(createOrca(session.session).api, root, { createMarkmap: factory }),
    ).rejects.toThrow('mount failed');
    expect(session.disposed()).toBe(1);
  });
});
