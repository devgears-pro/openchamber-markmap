export type OrcaDisposable = {
  dispose: () => void;
};

export type OrcaTheme = {
  colorScheme: 'light' | 'dark';
};

export type OrcaEditorSession = {
  readonly value: string;
  readonly readOnly: boolean;
  change: (next: string) => void;
  onReplace: (handler: (value: string) => void) => OrcaDisposable;
  dispose: () => void;
};

export type OrcaDocumentApi = {
  session: () => Promise<OrcaEditorSession>;
};

export type OrcaShellApi = {
  openExternal: (url: string) => Promise<{
    opened: boolean;
    reason?: 'cancelled' | 'consent-unavailable';
  }>;
};

export type OrcaFrameApi = {
  readonly document?: OrcaDocumentApi;
  readonly shell?: OrcaShellApi;
  on: (event: 'theme', handler: (theme: OrcaTheme) => unknown) => OrcaDisposable;
};

declare global {
  interface Window {
    orca?: OrcaFrameApi;
  }
}
