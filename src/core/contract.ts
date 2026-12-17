export type ThemeMode = 'light' | 'dark';

export type EditorDocument =
  | { encoding: 'text'; content: string; readOnly: boolean }
  | { encoding: 'binary'; bytes: Uint8Array<ArrayBuffer>; readOnly: boolean };

export type EditorSnapshot = { content: string } | { bytes: Uint8Array<ArrayBuffer> };

export type EditorHost = {
  onReady: (callback: (mode: ThemeMode) => void) => () => void;
  onDocument: (callback: (document: EditorDocument) => void) => () => void;
  onText: (text: string) => void;
  onNotice: (message: string) => void;
  onUnsupported: () => void;
  openExternal: (url: string) => void;
};
