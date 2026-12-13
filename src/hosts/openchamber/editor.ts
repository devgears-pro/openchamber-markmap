import {
  createFileSaveTracker,
  type FileEditorDocument,
  type FileEditorSnapshot,
  type HostClient,
} from '@openchamber/sdk';
import { applyHostReady } from '@openchamber/sdk/ui';

import type { EditorDocument, EditorHost, EditorSnapshot, ThemeMode } from '../../core/contract';
import { mountEditor, type EditorMount, type MountOptions } from '../../core/mount';

export type MarkmapHost = Pick<
  HostClient,
  | 'onReady'
  | 'onFileOpen'
  | 'onFileSnapshot'
  | 'onFileSaved'
  | 'reportFileChange'
  | 'reportFileUnsupported'
  | 'openUrl'
  | 'toast'
>;

export type { MountOptions };

const textVersion = (text: string): string => {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return `${text.length}:${(hash >>> 0).toString(16)}`;
};

const byteVersion = (bytes: Uint8Array<ArrayBuffer>): string => {
  let hash = 2166136261;
  for (const byte of bytes) {
    hash ^= byte;
    hash = Math.imul(hash, 16777619);
  }
  return `${bytes.length}:${(hash >>> 0).toString(16)}`;
};

const toEditorDocument = (file: FileEditorDocument): EditorDocument =>
  file.encoding === 'text'
    ? { encoding: 'text', content: file.content, readOnly: file.readOnly }
    : { encoding: 'binary', bytes: file.bytes, readOnly: file.readOnly };

const toFileSnapshot = (snapshot: EditorSnapshot): FileEditorSnapshot =>
  'content' in snapshot
    ? { content: snapshot.content, version: textVersion(snapshot.content) }
    : { bytes: snapshot.bytes, version: byteVersion(snapshot.bytes) };

export const mountOpenChamberEditor = (
  host: MarkmapHost,
  root: HTMLElement,
  options: MountOptions,
): EditorMount => {
  let tracker = createFileSaveTracker(null);
  const readyListeners = new Set<(mode: ThemeMode) => void>();
  const documentListeners = new Set<(document: EditorDocument) => void>();

  const adapter: EditorHost = {
    onReady: (callback) => {
      readyListeners.add(callback);
      return () => {
        readyListeners.delete(callback);
      };
    },
    onDocument: (callback) => {
      documentListeners.add(callback);
      return () => {
        documentListeners.delete(callback);
      };
    },
    onText: (text) => {
      host.reportFileChange(tracker.observe(textVersion(text)));
    },
    onNotice: (message) => {
      void host.toast({ kind: 'error', message, dismiss: true }).catch(() => undefined);
    },
    onUnsupported: () => {
      host.reportFileUnsupported();
    },
    openExternal: (url) => {
      void host.openUrl(url).catch(() => undefined);
    },
  };

  const mount = mountEditor(adapter, root, options);

  const unsubscribe = [
    host.onReady((context) => {
      applyHostReady(context, document.documentElement);
      for (const listener of readyListeners) listener(context.theme.mode);
    }),
    host.onFileOpen((file) => {
      const doc = toEditorDocument(file);
      tracker = createFileSaveTracker(doc.encoding === 'text' ? textVersion(doc.content) : null);
      for (const listener of documentListeners) listener(doc);
    }),
    host.onFileSnapshot(() => toFileSnapshot(mount.snapshot())),
    host.onFileSaved((version) => {
      host.reportFileChange({ dirty: tracker.markSaved(version), edited: false });
    }),
  ];

  return {
    snapshot: () => mount.snapshot(),
    dispose: () => {
      for (const off of unsubscribe) off();
      readyListeners.clear();
      documentListeners.clear();
      mount.dispose();
    },
  };
};
