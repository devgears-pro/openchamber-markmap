import type { Issue } from '@markmap/model';

import type {
  MarkmapColorScheme,
  MarkmapFactory,
  MarkmapSourceChange,
  MarkmapView,
} from '../markmap/view';
import { createGroupMenu } from '../ui/group-menu';
import { createLayoutMenu } from '../ui/layout-menu';
import { createMarkerMenu } from '../ui/marker-menu';
import { createNotesMenu } from '../ui/notes-menu';
import { ensureStyles } from '../ui/styles';
import { createTaskMenu } from '../ui/task-menu';
import type { EditorHost, EditorSnapshot } from './contract';

export type MountOptions = {
  createMarkmap: MarkmapFactory;
};

export type EditorMount = {
  dispose: () => void;
  snapshot: () => EditorSnapshot;
};

type State = {
  hasFile: boolean;
  readOnly: boolean;
  text: string;
  bytes: Uint8Array<ArrayBuffer> | null;
  failure: string | null;
  view: MarkmapView | null;
  renderedScheme: MarkmapColorScheme;
  colorScheme: MarkmapColorScheme;
};

const element = <K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
): HTMLElementTagNameMap[K] => {
  const node = document.createElement(tag);
  if (className !== undefined) node.className = className;
  return node;
};

export const mountEditor = (
  host: EditorHost,
  root: HTMLElement,
  options: MountOptions,
): EditorMount => {
  ensureStyles(document);
  root.replaceChildren();

  const state: State = {
    hasFile: false,
    readOnly: false,
    text: '',
    bytes: null,
    failure: null,
    view: null,
    renderedScheme: 'dark',
    colorScheme: 'dark',
  };

  const stage = element('div', 'mm-stage');
  const surface = element('div', 'mm-editor-surface');
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.classList.add('mm-markmap-svg');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'Markmap mind map');
  const toolbar = element('div', 'mm-markmap-toolbar');
  const notice = element('div', 'mm-notice');
  notice.hidden = true;
  surface.append(svg);
  stage.append(surface, toolbar, notice);
  root.append(stage);

  let offTasksChange: (() => void) | null = null;

  const destroyView = (): void => {
    offTasksChange?.();
    offTasksChange = null;
    state.view?.destroy();
    state.view = null;
    state.renderedScheme = 'dark';
    toolbar.replaceChildren();
    svg.replaceChildren();
    notice.hidden = true;
  };

  const showError = (message: string): void => {
    stage.querySelector('.mm-error')?.remove();
    const error = element('div', 'mm-error');
    const paragraph = element('p');
    paragraph.textContent = `${message} Use the source view to open this file.`;
    error.append(paragraph);
    stage.append(error);
  };

  const updateText = (text: string): void => {
    if (text === state.text) return;
    state.text = text;
    host.onText(text);
  };

  const handleSource = (change: MarkmapSourceChange): void => {
    notice.hidden = true;
    updateText(change.source);
  };

  const handleDraft = (change: MarkmapSourceChange): void => {
    if (state.view === null || state.readOnly) return;
    updateText(change.source);
  };

  const handleError = (message: string): void => {
    notice.textContent = message;
    notice.hidden = false;
  };

  const handleDiagnostics = (issues: Issue[]): void => {
    const first = issues[0];
    if (first === undefined) return;
    const message =
      issues.length === 1
        ? first.message
        : `${issues.length} convention issues: ${issues.map((i) => i.message).join(', ')}`;
    host.onNotice(message);
  };

  const render = (): void => {
    stage.querySelector('.mm-error')?.remove();

    if (state.failure !== null) {
      destroyView();
      showError(state.failure);
      return;
    }
    if (!state.hasFile) return;

    if (state.view === null) {
      const result = options.createMarkmap({
        surface,
        overlay: stage,
        svg,
        markdown: state.text,
        colorScheme: state.colorScheme,
        editable: !state.readOnly,
        onSource: handleSource,
        onDraft: handleDraft,
        onError: handleError,
        onDiagnostics: handleDiagnostics,
        onOpenUrl: (url) => {
          host.openExternal(url);
        },
      });
      if (!result.ok) {
        state.failure = result.message;
        showError(result.message);
        host.onUnsupported();
        return;
      }
      state.view = result.view;
      state.renderedScheme = state.colorScheme;
      toolbar.replaceChildren(result.view.toolbar);
      const tasksMenu = createTaskMenu(() => {
        result.view.toggleTasks();
      });
      tasksMenu.setOpen(result.view.tasksOpen);
      offTasksChange =
        result.view.onTasksChange?.((open) => {
          tasksMenu.setOpen(open);
        }) ?? null;
      toolbar.append(tasksMenu);
      const layoutMenu = createLayoutMenu(result.view.layout, (layout) => {
        result.view.setLayout(layout);
        if (result.view.layout !== layout) {
          layoutMenu.setLayout(result.view.layout);
        }
      });
      result.view.onLayoutChange?.((layout) => {
        layoutMenu.setLayout(layout);
      });
      toolbar.append(layoutMenu);
      if (!state.readOnly) {
        toolbar.append(createMarkerMenu(result.view.addMarker));
        toolbar.append(
          createNotesMenu(() => {
            result.view.editNotes();
          }),
        );
        toolbar.append(
          createGroupMenu(() => {
            result.view.createGroup();
          }),
        );
      }
      return;
    }

    if (state.colorScheme !== state.renderedScheme) {
      state.view.setColorScheme(state.colorScheme);
      state.renderedScheme = state.colorScheme;
    }
  };

  const snapshot = (): EditorSnapshot => {
    if (state.bytes !== null) {
      return { bytes: state.bytes };
    }
    const content = state.view?.snapshotForSave();
    if (content !== null && content !== undefined) updateText(content);
    return { content: state.text };
  };

  const unsubscribe = [
    host.onReady((mode) => {
      state.colorScheme = mode;
      if (state.hasFile) render();
    }),
    host.onDocument((doc) => {
      destroyView();
      const text = doc.encoding === 'text';
      state.hasFile = true;
      state.readOnly = doc.readOnly;
      state.text = text ? doc.content : '';
      state.bytes = text ? null : doc.bytes;
      state.failure = text ? null : 'This editor only opens text files.';
      render();
      if (!text) host.onUnsupported();
    }),
  ];

  render();

  return {
    snapshot,
    dispose: () => {
      for (const off of unsubscribe) off();
      destroyView();
      root.replaceChildren();
    },
  };
};
