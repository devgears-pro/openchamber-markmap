import type { EditorDocument, EditorHost, ThemeMode } from '../../core/contract';
import { mountEditor, type EditorMount, type MountOptions } from '../../core/mount';
import type { OrcaEditorSession, OrcaFrameApi } from './api';

const TOKENS: readonly (readonly [string, string])[] = [
  ['--oc-bg', 'var(--orca-background, #1b1b1f)'],
  ['--oc-fg', 'var(--orca-foreground, #ececf1)'],
  ['--oc-card', 'var(--orca-card, #25252c)'],
  ['--oc-elevated', 'var(--orca-card, #25252c)'],
  ['--oc-border', 'var(--orca-border, #34343c)'],
  ['--oc-hover', 'var(--orca-accent, rgba(255, 255, 255, 0.06))'],
  ['--oc-accent', 'var(--orca-accent, rgba(255, 255, 255, 0.06))'],
  ['--oc-focus', 'var(--orca-ring, #6ea8fe)'],
  ['--oc-ring', 'var(--orca-ring, #6ea8fe)'],
  ['--oc-radius', 'var(--orca-radius, 9px)'],
  ['--oc-font', 'var(--orca-font-sans, system-ui, -apple-system, "Segoe UI", sans-serif)'],
  ['--oc-font-sans', 'var(--orca-font-sans, system-ui, -apple-system, "Segoe UI", sans-serif)'],
  ['--oc-muted', 'var(--orca-muted-foreground, #8d8d99)'],
  ['--oc-muted-foreground', 'var(--orca-muted-foreground, #8d8d99)'],
  ['--oc-warning-text', 'var(--orca-destructive, #f0c36a)'],
];

const readMode = (): ThemeMode =>
  document.documentElement.classList.contains('dark') ? 'dark' : 'light';

const applyTheme = (mode: ThemeMode): void => {
  const style = document.documentElement.style;
  for (const [name, value] of TOKENS) style.setProperty(name, value);
  style.colorScheme = mode;
};

export const createOrcaHost = (
  orca: OrcaFrameApi,
  session: OrcaEditorSession,
): { host: EditorHost; dispose: () => void } => {
  const readyListeners = new Set<(mode: ThemeMode) => void>();
  const documentListeners = new Set<(document: EditorDocument) => void>();
  let mode = readMode();
  let current: EditorDocument = {
    encoding: 'text',
    content: session.value,
    readOnly: session.readOnly,
  };
  let lastSent = session.value;
  applyTheme(mode);

  const themeSubscription = orca.on('theme', (payload) => {
    if (payload === undefined) return;
    mode = payload.colorScheme;
    applyTheme(mode);
    for (const listener of readyListeners) listener(mode);
  });

  const replaceSubscription = session.onReplace((value) => {
    lastSent = value;
    current = { encoding: 'text', content: value, readOnly: session.readOnly };
    for (const listener of documentListeners) listener(current);
  });

  const host: EditorHost = {
    onReady: (callback) => {
      readyListeners.add(callback);
      callback(mode);
      return () => {
        readyListeners.delete(callback);
      };
    },
    onDocument: (callback) => {
      documentListeners.add(callback);
      callback(current);
      return () => {
        documentListeners.delete(callback);
      };
    },
    onText: (text) => {
      if (text === lastSent) return;
      lastSent = text;
      session.change(text);
    },
    onNotice: (message) => {
      console.warn(`Markmap: ${message}`);
    },
    onUnsupported: () => {
      console.warn('Markmap: unsupported file');
    },
    openExternal: (url) => {
      void orca.shell?.openExternal(url).catch(() => undefined);
    },
  };

  return {
    host,
    dispose: () => {
      readyListeners.clear();
      documentListeners.clear();
      themeSubscription.dispose();
      replaceSubscription.dispose();
    },
  };
};

export const mountOrcaEditor = async (
  orca: OrcaFrameApi,
  root: HTMLElement,
  options: MountOptions,
): Promise<EditorMount> => {
  const sessionFactory = orca.document?.session;
  if (sessionFactory === undefined) {
    throw new Error('Markmap: missing Orca document API');
  }
  const session = await sessionFactory();
  const adapter = createOrcaHost(orca, session);
  let mount: EditorMount;
  try {
    mount = mountEditor(adapter.host, root, options);
  } catch (error) {
    adapter.dispose();
    session.dispose();
    throw error;
  }
  const flushSubscription = orca.on('editor.flush', async () => {
    mount.snapshot();
    await session.flush();
  });
  let disposed = false;

  return {
    snapshot: () => mount.snapshot(),
    dispose: () => {
      if (disposed) return;
      disposed = true;
      flushSubscription.dispose();
      try {
        mount.snapshot();
      } finally {
        mount.dispose();
        adapter.dispose();
        void session
          .flush()
          .catch(() => undefined)
          .finally(() => {
            session.dispose();
          });
      }
    },
  };
};
