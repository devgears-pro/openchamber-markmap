import { afterEach, beforeEach, describe, expect, test, vi, type Mock } from 'vitest';

import type { MarkmapNode } from '@markmap/core';
import type { MarkmapEditorOptions } from '@markmap/edit-dom';
import type * as MarkmapModel from '@markmap/model';
import { builtinLayouts, builtinThemes, softTheme } from '@markmap/render';
import type { ToolbarOptions } from '@markmap/toolbar';
import type { ViewOptions } from '@markmap/view';

import { layoutFor, type MarkmapLayout } from '../src/markmap/layouts';
import type { MarkmapSourceChange } from '../src/markmap/view';

const mocks = vi.hoisted(() => {
  const editorSelected: { value: string | null } = { value: 'root' };
  const editorFailLayout: { value: boolean } = { value: false };
  const editorFailTaskPanel: { value: boolean } = { value: false };
  const editorOptions: MarkmapEditorOptions[] = [];
  const sampleDocument: MarkmapModel.Document = {
    conventionIssues: [],
    nodes: new Map(),
    order: [],
    root: 'root',
    rootPolicy: {
      kind: 'source-heading',
      hasTitle: false,
      bodyStart: 0,
      hasHeadingChild: true,
      canCreateHeading: false,
    },
    source: '# Root',
    unit: 'root',
    identities: new Map(),
    graph: { edges: [], groups: [], block: null },
    frontmatterRange: null,
  };
  return {
    editorFailLayout,
    editorFailTaskPanel,
    sampleDocument,
    parseDocument: vi.fn(),
    labelText: vi.fn(),
    orderedTaskEntries: vi.fn<(doc?: unknown) => MarkmapModel.TaskEntry[]>(() => []),
    readTaskPanelState: vi.fn<(frontmatter?: unknown) => MarkmapModel.TaskPanelState>(() => ({
      open: false,
      hideCompleted: false,
    })),
    taskPanelStateError: vi.fn<(frontmatter?: unknown) => string | null>(() => null),
    validateConventions: vi.fn<(doc?: unknown) => MarkmapModel.Issue[]>(() => []),
    newConventionIssues: vi.fn<(before?: unknown, after?: unknown) => MarkmapModel.Issue[]>(
      () => [],
    ),
    create: vi.fn<(target: SVGSVGElement, root?: MarkmapNode, options?: ViewOptions) => unknown>(),
    resolveViewOptions: vi.fn(),
    createToolbar: vi.fn<(target: unknown, options?: ToolbarOptions) => unknown>(),
    builtinButtons: {
      'zoom-in': { label: 'Zoom in', icon: 'old-in', disabled: vi.fn(), onClick: vi.fn() },
      'zoom-out': { label: 'Zoom out', icon: 'old-out', disabled: vi.fn(), onClick: vi.fn() },
      fit: { label: 'Fit to view', icon: 'old-fit', disabled: vi.fn(), onClick: vi.fn() },
      'expand-all': {
        label: 'Expand all',
        icon: 'old-expand',
        disabled: vi.fn(),
        onClick: vi.fn(),
      },
    },
    createEditView: vi.fn(),
    editorOptions,
    editorSelect: vi.fn(),
    editorSetSource: vi.fn(),
    editorSetLabel: vi.fn(),
    editorSelected,
    editorEditing: { value: false },
    editorEditingNotes: { value: false },
    editorEditNotes: vi.fn<(nodeId?: string | null) => boolean>(() => true),
    editorCreateGroup: vi.fn<(label?: string) => boolean>(() => true),
    editorSource: { value: '- [ ] Task item' },
    editorSelectedBlock: vi.fn<() => string | null>(() => '# Root'),
    editorNodes: new Map<string, unknown>([
      ['root', { block: { start: 0, end: 15 }, label: { start: 6, end: 15 } }],
    ]),
    editorDestroy: vi.fn(),
    editorFocus: vi.fn(),
    editorStartEditing: vi.fn(),
    editorCommit: vi.fn(),
    editorSetLayout: vi.fn<(layout: string) => void>(),
    editorSelectNode: vi.fn<(nodeId: string) => boolean>(() => true),
    editorMoveTask: vi.fn<(nodeId: string, index: number) => boolean>(() => true),
    editorSetTaskPanel: vi.fn<(open: boolean, hideCompleted: boolean) => boolean>(() => true),
    editorSnapshotForSave: vi.fn<() => string>(),
    editorInsertBlock: vi.fn<(text: string) => boolean>(() => true),
    editorInsertLabel: vi.fn<(text: string) => boolean>(() => true),
    editorDeleteSelected: vi.fn<() => boolean>(() => true),
  };
});

vi.mock('@markmap/model', () => ({
  parseDocument: mocks.parseDocument,
  labelText: mocks.labelText,
  orderedTaskEntries: mocks.orderedTaskEntries,
  readTaskPanelState: mocks.readTaskPanelState,
  taskPanelStateError: mocks.taskPanelStateError,
  validateConventions: mocks.validateConventions,
  newConventionIssues: mocks.newConventionIssues,
}));
vi.mock('@markmap/view', () => ({
  Markmap: { create: mocks.create },
  resolveViewOptions: mocks.resolveViewOptions,
}));
vi.mock('@markmap/toolbar', () => ({
  builtinButtons: mocks.builtinButtons,
  createToolbar: mocks.createToolbar,
}));
vi.mock('@markmap/edit-dom', () => ({
  createEditView: mocks.createEditView,
  MarkmapEditor: class {
    constructor(options: MarkmapEditorOptions) {
      mocks.editorOptions.push(options);
    }

    get selected(): string | null {
      return mocks.editorSelected.value;
    }

    select(nodeId: string | null, options?: unknown): void {
      mocks.editorSelect(nodeId, options);
    }

    setSource(source: string, options?: unknown): void {
      mocks.editorSetSource(source, options);
    }

    get document(): { readonly nodes: Map<string, unknown>; readonly source: string } {
      return { nodes: mocks.editorNodes, source: mocks.editorSource.value };
    }

    get isEditing(): boolean {
      return mocks.editorEditing.value;
    }

    get isEditingNotes(): boolean {
      return mocks.editorEditingNotes.value;
    }

    get source(): string {
      return mocks.editorSource.value;
    }

    selectedBlock(): string | null {
      return mocks.editorSelectedBlock();
    }

    insertBlock(text: string): boolean {
      return mocks.editorInsertBlock(text);
    }

    insertLabel(text: string): boolean {
      return mocks.editorInsertLabel(text);
    }

    deleteSelected(): boolean {
      return mocks.editorDeleteSelected();
    }

    setLabel(nodeId: string, text: string): void {
      mocks.editorSetLabel(nodeId, text);
    }

    editNotes(nodeId?: string | null): boolean {
      return mocks.editorEditNotes(nodeId);
    }

    createGroup(label?: string): boolean {
      return mocks.editorCreateGroup(label);
    }

    focus(): void {
      mocks.editorFocus();
    }

    startEditing(nodeId?: string | null): void {
      mocks.editorStartEditing(nodeId);
    }

    commit(): void {
      mocks.editorCommit();
    }

    setLayout(layout: string): void {
      mocks.editorSetLayout(layout);
      if (mocks.editorFailLayout.value) return;
      const chosen: MarkmapLayout =
        layout === 'tree' || layout === 'org-chart' ? layout : 'two-sided';
      mocks.resolveViewOptions.mockReturnValue({
        options: { colorScheme: 'light', layout: layoutFor(chosen) },
        warnings: [],
      });
      const options = mocks.editorOptions[mocks.editorOptions.length - 1];
      if (options?.onChange) {
        options.onChange({
          source: `---\nmarkmap:\n  layout: ${chosen}\n---\n\n# Root`,
          selection: 0,
          document: mocks.sampleDocument,
        });
      }
    }

    selectNode(nodeId: string): boolean {
      return mocks.editorSelectNode(nodeId);
    }

    moveTask(nodeId: string, index: number): boolean {
      return mocks.editorMoveTask(nodeId, index);
    }

    setTaskPanelState(open: boolean, hideCompleted: boolean): boolean {
      const result = mocks.editorSetTaskPanel(open, hideCompleted);
      if (mocks.editorFailTaskPanel.value) return false;
      if (!result) return false;
      const lines: string[] = [];
      if (open) lines.push('    open: true');
      if (hideCompleted) lines.push('    hideCompleted: true');
      const source =
        lines.length > 0
          ? `---\nmarkmap:\n  tasks:\n${lines.join('\n')}\n---\n\n# Root\n`
          : '# Root\n';
      mocks.editorSource.value = source;
      const options = mocks.editorOptions[mocks.editorOptions.length - 1];
      options?.onChange?.({
        source,
        selection: 0,
        document: mocks.sampleDocument,
      });
      return true;
    }

    snapshot(): string {
      return mocks.editorSnapshotForSave();
    }

    destroy(): void {
      mocks.editorDestroy();
    }
  },
}));

const { createMarkmapView } = await import('../src/markmap/view');
const { parseDocument: parseRealDocument, readTaskPanelState: realReadTaskPanelState } =
  await vi.importActual<typeof MarkmapModel>('@markmap/model');

type FakeMarkmap = {
  element: SVGSVGElement;
  options: Record<string, unknown>;
  transform: {
    k: number;
    x: number;
    y: number;
    apply: (point: [number, number]) => [number, number];
    applyX?: (v: number) => number;
    applyY?: (v: number) => number;
    translate: ReturnType<typeof vi.fn>;
  };
  result?:
    | {
        bounds: { x: number; y: number; width: number; height: number };
        state?:
          | {
              groups?:
                | {
                    id: string;
                    label: string | null;
                    rect: { x: number; y: number; width: number; height: number };
                  }[]
                | undefined;
            }
          | undefined;
      }
    | undefined;
  screenRect: ReturnType<typeof vi.fn>;
  groupScreenRect?: (
    id: string | number,
  ) => { x: number; y: number; width: number; height: number } | undefined;
  zoomBehavior: { wheelDelta: ReturnType<typeof vi.fn>; transform: ReturnType<typeof vi.fn> };
  setOptions: ReturnType<typeof vi.fn>;
  fit: ReturnType<typeof vi.fn>;
  focusNode: ReturnType<typeof vi.fn>;
  destroy: ReturnType<typeof vi.fn>;
  on?: ReturnType<typeof vi.fn>;
  hitAt?: (x: number, y: number) => { kind: string; groupId?: string; nodeId?: string } | undefined;
};

const root: MarkmapNode = {
  id: 'root',
  type: 'root',
  content: [],
  notes: [],
  data: {},
  children: [],
};

const fakeMarkmap = (svg: SVGSVGElement): FakeMarkmap => {
  const markmap: FakeMarkmap = {
    element: svg,
    options: {},
    transform: {
      k: 1,
      x: 0,
      y: 0,
      apply: ([x, y]) => [x, y],
      applyX: (v) => v,
      applyY: (v) => v,
      translate: vi.fn(),
    },
    result: { bounds: { x: 0, y: 0, width: 400, height: 200 }, state: { groups: [] } },
    screenRect: vi.fn(() => ({ x: 0, y: 0, width: 100, height: 40 })),
    zoomBehavior: { wheelDelta: vi.fn(), transform: vi.fn() },
    setOptions: vi.fn((next: Record<string, unknown>) => {
      markmap.options = next;
    }),
    fit: vi.fn(),
    focusNode: vi.fn(() => true),
    destroy: vi.fn(),
    on: vi.fn(() => vi.fn()),
    hitAt: vi.fn(() => undefined),
  };
  return markmap;
};

type Setup = {
  markmap: FakeMarkmap;
  toolbar: {
    element: HTMLDivElement;
    destroy: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
  };
  surface: HTMLDivElement;
  overlay: HTMLDivElement;
  svg: SVGSVGElement;
  onSource: Mock<(change: MarkmapSourceChange) => void>;
  onDraft: Mock<(change: MarkmapSourceChange) => void>;
  onError: Mock<(message: string) => void>;
  onOpenUrl: Mock<(url: string) => void>;
  resolved: {
    options: ViewOptions;
    warnings: string[];
  };
};

const setup = (): Setup => {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.getBoundingClientRect = () => new DOMRect(0, 0, 800, 600);
  const markmap = fakeMarkmap(svg);
  const toolbar = {
    element: document.createElement('div'),
    destroy: vi.fn(),
    update: vi.fn(),
  };
  const surface = document.createElement('div');
  const overlay = document.createElement('div');
  const onSource = vi.fn<(change: MarkmapSourceChange) => void>();
  const onDraft = vi.fn<(change: MarkmapSourceChange) => void>();
  const onError = vi.fn<(message: string) => void>();
  const onOpenUrl = vi.fn<(url: string) => void>();
  const resolved: Setup['resolved'] = {
    options: { colorScheme: 'light', layout: layoutFor('two-sided') },
    warnings: [],
  };
  mocks.parseDocument.mockImplementation((source: string) => {
    const real = parseRealDocument(source);
    return {
      tree:
        source.trim() === ''
          ? root
          : {
              ...root,
              content: [{ type: 'text', value: source.trim() }],
              source: { block: { start: 0, end: source.length } },
            },
      frontmatter: real.frontmatter,
      document: real.document,
    };
  });
  mocks.orderedTaskEntries.mockReturnValue([]);
  mocks.readTaskPanelState.mockImplementation(realReadTaskPanelState);
  mocks.taskPanelStateError.mockReturnValue(null);
  mocks.resolveViewOptions.mockReturnValue(resolved);
  mocks.create.mockReturnValue(markmap);
  mocks.createToolbar.mockReturnValue(toolbar);
  mocks.createEditView.mockReturnValue({});
  return {
    markmap,
    toolbar,
    surface,
    overlay,
    svg,
    onSource,
    onDraft,
    onError,
    onOpenUrl,
    resolved,
  };
};

type Mount = Setup & {
  options: Parameters<typeof createMarkmapView>[0];
  result: ReturnType<typeof createMarkmapView>;
};

const mount = (
  overrides: Partial<Parameters<typeof createMarkmapView>[0]> = {},
  configure?: (setup: Setup) => void,
): Mount => {
  const base = setup();
  configure?.(base);
  const options: Parameters<typeof createMarkmapView>[0] = {
    surface: base.surface,
    overlay: base.overlay,
    svg: base.svg,
    markdown: '# Root',
    colorScheme: 'dark',
    editable: true,
    onSource: base.onSource,
    onDraft: base.onDraft,
    onError: base.onError,
    onOpenUrl: base.onOpenUrl,
    ...overrides,
  };
  const result = createMarkmapView(options);
  return { ...base, options, result };
};

class TestResizeObserver implements ResizeObserver {
  static instances: TestResizeObserver[] = [];
  readonly observe = vi.fn<(target: Element, options?: ResizeObserverOptions) => void>();
  readonly unobserve = vi.fn<(target: Element) => void>();
  readonly disconnect = vi.fn<() => void>();
  readonly callback: ResizeObserverCallback;

  constructor(callback: ResizeObserverCallback) {
    this.callback = callback;
    TestResizeObserver.instances.push(this);
  }
}

afterEach(() => {
  vi.unstubAllGlobals();
  TestResizeObserver.instances.length = 0;
});

beforeEach(() => {
  vi.clearAllMocks();
  mocks.editorOptions.length = 0;
  mocks.editorFailTaskPanel.value = false;
  mocks.taskPanelStateError.mockReturnValue(null);
  mocks.editorSelected.value = 'root';
  mocks.editorEditing.value = false;
  mocks.editorEditingNotes.value = false;
  mocks.editorEditNotes.mockClear();
  mocks.editorSource.value = '# Root';
  mocks.editorSelectedBlock.mockReturnValue('# Root');
  mocks.editorNodes.clear();
  mocks.editorNodes.set('root', {});
  mocks.labelText.mockReturnValue('Root');
  document.head.replaceChildren();
  document.body.replaceChildren();
});

describe('Markmap adapter', () => {
  test('[R-02] creates a view and an editable node editor', () => {
    const { markmap, toolbar, surface, onSource, onError, resolved } = mount();

    expect(mocks.parseDocument).toHaveBeenCalledWith('# Root');
    const options = mocks.create.mock.calls[0]?.[2];
    expect(options?.colorScheme).toBe('dark');
    expect(options?.gestures).toBeTypeOf('function');
    expect(markmap.focusNode).toHaveBeenCalledWith('root', { scale: 1, animate: false });
    expect(markmap.zoomBehavior.wheelDelta).toHaveBeenCalledWith(expect.any(Function));
    const toolbarCall = mocks.createToolbar.mock.calls[0];
    expect(toolbarCall?.[0]).toBe(markmap);
    const toolbarOptions = toolbarCall?.[1];
    const items = toolbarOptions?.items ?? [];
    expect(items.map((item) => (typeof item === 'string' ? item : item.label))).toEqual([
      'Zoom in',
      'Zoom out',
      'Fit to view',
      'Reset view',
      'Expand all',
      'fold-level',
    ]);
    expect(mocks.createEditView).toHaveBeenCalledWith(markmap);
    expect(mocks.editorOptions).toHaveLength(1);
    expect(mocks.editorOptions[0]?.source).toBe('# Root');
    expect(mocks.editorOptions[0]?.container).toBe(surface);
    expect(mocks.editorOptions[0]?.view).toEqual({});
    expect(mocks.editorFocus).toHaveBeenCalledOnce();
    expect(mocks.resolveViewOptions).toHaveBeenCalledWith(
      {
        duration: 0,
        fitPadding: 24,
        fitMaxScale: 1,
        layout: layoutFor('two-sided'),
        theme: softTheme,
        siblingGap: 14,
        levelGap: 110,
      },
      undefined,
      { layouts: builtinLayouts, themes: builtinThemes },
    );
    expect(resolved.options).toBeDefined();
    expect(toolbar.destroy).not.toHaveBeenCalled();
    expect(onSource).not.toHaveBeenCalled();
    expect(onError).not.toHaveBeenCalled();
  });

  test('[R-16] opens the empty root from the topic placeholder and follows the view', () => {
    mocks.editorSource.value = '';
    let zoomCallback: (() => void) | undefined;
    const { surface, result, markmap } = mount({ markdown: '' }, (base) => {
      base.markmap.on = vi.fn((event: string, callback: () => void) => {
        if (event === 'zoom') zoomCallback = callback;
        return vi.fn();
      });
    });
    if (!result.ok) throw new Error(result.message);
    const placeholder = surface.querySelector('.mm-editor-empty-topic');
    if (!(placeholder instanceof HTMLButtonElement)) throw new Error('No topic placeholder');

    expect(placeholder.hidden).toBe(false);
    expect(placeholder.textContent).toBe('Topic');

    placeholder.click();

    expect(mocks.editorStartEditing).toHaveBeenCalledWith('root');

    markmap.screenRect.mockReturnValue({ x: 100, y: 50, width: 20, height: 20 });
    if (zoomCallback === undefined) throw new Error('No zoom listener');
    zoomCallback();
    const box = surface.getBoundingClientRect();
    expect(placeholder.style.left).toBe(`${100 - box.x + 10}px`);
    expect(placeholder.style.top).toBe(`${50 - box.y + 10}px`);

    result.view.destroy();
    expect(surface.querySelector('.mm-editor-empty-topic')).toBeNull();
  });

  test('[R-16] hides the topic placeholder while the label field is open', () => {
    mocks.editorSource.value = '';
    const { surface, result } = mount({ markdown: '' }, (base) => {
      const field = document.createElement('textarea');
      field.className = 'mm-editor-field';
      field.style.display = 'block';
      base.surface.append(field);
    });
    if (!result.ok) throw new Error(result.message);
    const placeholder = surface.querySelector('.mm-editor-empty-topic');
    if (!(placeholder instanceof HTMLButtonElement)) throw new Error('No topic placeholder');
    const field = surface.querySelector('textarea.mm-editor-field');
    if (!(field instanceof HTMLTextAreaElement)) throw new Error('No label field');

    expect(placeholder.hidden).toBe(true);

    field.style.display = 'none';
    placeholder.click();

    expect(placeholder.hidden).toBe(false);
  });

  test('[R-16] keeps the topic placeholder visible without a node rect', () => {
    mocks.editorSource.value = '';
    const { surface, result } = mount({ markdown: '' }, (base) => {
      base.markmap.screenRect.mockReturnValue(undefined);
    });
    if (!result.ok) throw new Error(result.message);
    const placeholder = surface.querySelector('.mm-editor-empty-topic');

    expect(placeholder).not.toBeNull();
    expect(placeholder instanceof HTMLButtonElement && placeholder.hidden).toBe(false);
  });

  test('[R-33] resets the view to 100% on the selected node', () => {
    const { result, markmap, onSource } = mount();
    if (!result.ok) throw new Error(result.message);
    mocks.editorSelected.value = 'child';
    markmap.focusNode.mockClear();
    mocks.editorFocus.mockClear();
    mocks.editorCommit.mockClear();

    result.view.resetView();

    expect(markmap.focusNode).toHaveBeenCalledWith('child', { scale: 1, animate: false });
    expect(mocks.editorFocus).toHaveBeenCalledOnce();
    expect(mocks.editorCommit).not.toHaveBeenCalled();
    expect(onSource).not.toHaveBeenCalled();
  });

  test('[R-33] falls back to the root when the selection is gone', () => {
    const { result, markmap } = mount();
    if (!result.ok) throw new Error(result.message);
    mocks.editorSelected.value = 'gone';
    markmap.focusNode.mockReturnValueOnce(false);
    markmap.focusNode.mockClear();
    mocks.editorFocus.mockClear();

    result.view.resetView();

    expect(markmap.focusNode.mock.calls).toEqual([
      ['gone', { scale: 1, animate: false }],
      ['root', { scale: 1, animate: false }],
    ]);
    expect(mocks.editorFocus).toHaveBeenCalledOnce();
  });

  test('[R-02] reads the root rect for a large tree', () => {
    const { result, markmap } = mount({}, (base) => {
      base.resolved.options.layout = layoutFor('tree');
      base.markmap.result = { bounds: { x: 0, y: 0, width: 1000, height: 800 } };
    });
    if (!result.ok) throw new Error(result.message);

    expect(markmap.screenRect).toHaveBeenCalledWith('root');
    expect(markmap.zoomBehavior.transform).toHaveBeenCalled();
  });

  test('[R-33] resets a read-only map to the root', () => {
    const { result, markmap } = mount({ editable: false });
    if (!result.ok) throw new Error(result.message);
    markmap.focusNode.mockClear();

    result.view.resetView();

    expect(markmap.focusNode).toHaveBeenCalledWith('root', { scale: 1, animate: false });
    expect(mocks.editorFocus).not.toHaveBeenCalled();
  });

  test('[R-07] cancels a pending placement when destroyed', () => {
    vi.stubGlobal('ResizeObserver', TestResizeObserver);
    const { result, markmap } = mount({}, (base) => {
      base.svg.getBoundingClientRect = () => new DOMRect(0, 0, 0, 0);
    });
    if (!result.ok) throw new Error(result.message);
    const observer = TestResizeObserver.instances[0];
    if (observer === undefined) throw new Error('No observer');

    expect(markmap.focusNode).not.toHaveBeenCalled();

    result.view.destroy();

    expect(observer.disconnect).toHaveBeenCalledOnce();
  });

  test('[R-02] opens a file without a layout as two-sided', () => {
    const { result } = mount();
    if (!result.ok) throw new Error(result.message);

    expect(result.view.layout).toBe('two-sided');
    expect(mocks.create.mock.calls[0]?.[2]?.layout).toBe(layoutFor('two-sided'));
  });

  test('[R-02] honors explicit layouts', () => {
    const tree = mount({}, (base) => {
      base.resolved.options.layout = layoutFor('tree');
    });
    if (!tree.result.ok) throw new Error(tree.result.message);

    const chart = mount({}, (base) => {
      base.resolved.options.layout = layoutFor('org-chart');
    });
    if (!chart.result.ok) throw new Error(chart.result.message);

    expect(tree.result.view.layout).toBe('tree');
    expect(chart.result.view.layout).toBe('org-chart');
  });

  test('[R-02] falls back to two-sided and reports an unknown layout', () => {
    const { result, onError } = mount({}, (base) => {
      base.resolved.warnings.push(
        'Unknown layout `fishbone`; available: `tree`, `two-sided`, `org-chart`',
      );
    });
    if (!result.ok) throw new Error(result.message);

    expect(result.view.layout).toBe('two-sided');
    expect(onError).toHaveBeenCalledWith(
      'Unknown layout `fishbone`; available: `tree`, `two-sided`, `org-chart`',
    );
  });

  test('[R-22] switches the layout and fits the map', () => {
    const { result, markmap } = mount();
    if (!result.ok) throw new Error(result.message);

    result.view.setLayout('tree');

    expect(mocks.editorCommit).toHaveBeenCalledOnce();
    expect(mocks.editorSetLayout).toHaveBeenCalledWith('tree');
    expect(mocks.editorFocus).toHaveBeenCalledTimes(2);
    expect(markmap.setOptions).toHaveBeenCalledWith(
      expect.objectContaining({ layout: layoutFor('tree') }),
    );
    expect(markmap.fit).toHaveBeenCalledOnce();
    expect(result.view.layout).toBe('tree');
    expect(mocks.create).toHaveBeenCalledOnce();
  });

  test('[R-22] clicking the currently active layout is a no-op that does not commit an editor', () => {
    const { result } = mount();
    if (!result.ok) throw new Error(result.message);

    result.view.setLayout('two-sided');

    expect(mocks.editorCommit).not.toHaveBeenCalled();
    expect(mocks.editorSetLayout).not.toHaveBeenCalled();
  });

  test('[R-22] keeps the layout unchanged when the editor fails to update frontmatter', () => {
    const { result, markmap } = mount();
    if (!result.ok) throw new Error(result.message);

    mocks.editorFailLayout.value = true;
    result.view.setLayout('tree');
    mocks.editorFailLayout.value = false;

    expect(result.view.layout).toBe('two-sided');
    expect(markmap.fit).not.toHaveBeenCalled();
  });

  test('[R-22] switches a read-only map without committing an editor', () => {
    const { result, markmap } = mount({ editable: false });
    if (!result.ok) throw new Error(result.message);

    result.view.setLayout('org-chart');

    expect(mocks.editorCommit).not.toHaveBeenCalled();
    expect(markmap.setOptions).toHaveBeenCalledWith(
      expect.objectContaining({ layout: layoutFor('org-chart') }),
    );
    expect(markmap.fit).toHaveBeenCalledOnce();
    expect(result.view.layout).toBe('org-chart');
  });

  test('[R-22] notifies layout change listeners and allows unsubscription', () => {
    const { result } = mount({ editable: false });
    if (!result.ok) throw new Error(result.message);

    const listener = vi.fn();
    const unsubscribe = result.view.onLayoutChange?.(listener);

    result.view.setLayout('org-chart');
    expect(listener).toHaveBeenCalledWith('org-chart');

    unsubscribe?.();
    result.view.setLayout('tree');
    expect(listener).toHaveBeenCalledOnce();
  });

  test('[R-17] opens an http link through the host callback', () => {
    const { svg, onOpenUrl } = mount();
    const anchor = document.createElementNS('http://www.w3.org/2000/svg', 'a');
    anchor.setAttribute('href', 'https://example.com/docs');
    const text = document.createElementNS('http://www.w3.org/2000/svg', 'tspan');
    anchor.append(text);
    svg.append(anchor);
    const event = new MouseEvent('click', { bubbles: true, cancelable: true });

    text.dispatchEvent(event);

    expect(onOpenUrl).toHaveBeenCalledWith('https://example.com/docs');
    expect(event.defaultPrevented).toBe(true);
  });

  test('[R-17] ignores non-http links and non-element targets', () => {
    const { svg, onOpenUrl } = mount();
    const anchor = document.createElementNS('http://www.w3.org/2000/svg', 'a');
    anchor.setAttribute('href', 'mailto:dev@example.com');
    const textNode = document.createTextNode('mail');
    anchor.append(textNode);
    const emptyAnchor = document.createElementNS('http://www.w3.org/2000/svg', 'a');
    emptyAnchor.textContent = 'plain';
    svg.append(anchor, emptyAnchor);

    textNode.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    anchor.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    emptyAnchor.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    svg.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));

    expect(onOpenUrl).not.toHaveBeenCalled();
  });

  test('[R-18] adds a marker to the selected node', () => {
    const { result } = mount();
    if (!result.ok) throw new Error(result.message);

    result.view.addMarker('✅');

    expect(mocks.editorSetLabel).toHaveBeenCalledWith('root', '✅ Root');
    expect(mocks.editorFocus).toHaveBeenCalled();
  });

  test('[R-18] skips a marker that is already present', () => {
    mocks.labelText.mockReturnValue('✅ Root');
    const { result } = mount();
    if (!result.ok) throw new Error(result.message);

    result.view.addMarker('✅');

    expect(mocks.editorSetLabel).not.toHaveBeenCalled();
  });

  test('[R-18] skips markers with no selected node or no editor', () => {
    const { result } = mount();
    if (!result.ok) throw new Error(result.message);
    mocks.editorSelected.value = null;
    result.view.addMarker('✅');
    mocks.editorSelected.value = 'missing';
    result.view.addMarker('✅');

    const readOnly = mount({ editable: false });
    if (!readOnly.result.ok) throw new Error(readOnly.result.message);
    readOnly.result.view.addMarker('✅');

    expect(mocks.editorSetLabel).not.toHaveBeenCalled();
  });

  test('[R-18] removes a marker from the selected node when glyph is empty', () => {
    mocks.labelText.mockReturnValue('✅ Root');
    const { result } = mount();
    if (!result.ok) throw new Error(result.message);

    result.view.addMarker('');

    expect(mocks.editorSetLabel).toHaveBeenCalledWith('root', 'Root');
    expect(mocks.editorFocus).toHaveBeenCalled();
  });

  test('[R-18] opens marker picker when clicking marker hit area in svg', () => {
    const { svg, surface, result } = mount();
    if (!result.ok) throw new Error(result.message);

    const group = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    group.setAttribute('data-key', 'node:root');
    const hitRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    hitRect.setAttribute('data-action', 'marker');
    group.append(hitRect);
    svg.append(group);

    hitRect.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    const popover = surface.querySelector('.mm-marker-popover');
    expect(popover).toBeTruthy();

    const doneButton = popover?.querySelector<HTMLButtonElement>('button[data-glyph="✅"]');
    expect(doneButton).toBeTruthy();
    doneButton?.click();

    expect(mocks.editorSetLabel).toHaveBeenCalledWith('root', '✅ Root');

    result.view.destroy();
    expect(surface.querySelector('.mm-marker-popover')).toBeNull();
  });

  test('[R-18] toggles marker picker closed when clicking the same marker hit area again', () => {
    const { svg, surface, result } = mount();
    if (!result.ok) throw new Error(result.message);

    const group = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    group.setAttribute('data-key', 'node:root');
    const hitRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    hitRect.setAttribute('data-action', 'marker');
    group.append(hitRect);
    svg.append(group);

    hitRect.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(surface.querySelector('.mm-marker-popover')).toBeTruthy();

    hitRect.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(surface.querySelector('.mm-marker-popover')).toBeNull();

    result.view.destroy();
  });

  test('[R-18] toggles task list checkbox on click in svg', () => {
    mocks.editorSource.value = '- [ ] Task item';
    mocks.editorNodes.set('root', {
      block: { start: 0, end: 15 },
      label: { start: 6, end: 15 },
    });
    const { svg, result } = mount();
    if (!result.ok) throw new Error(result.message);

    const group = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    group.setAttribute('data-key', 'node:root');
    const hitRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    hitRect.setAttribute('data-action', 'checkbox');
    group.append(hitRect);
    svg.append(group);

    hitRect.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    expect(mocks.editorSetSource).toHaveBeenCalledWith('- [x] Task item', {
      selection: 6,
      emit: true,
    });
  });

  test('[R-18] toggles checked task back to unchecked with trailing lines', () => {
    mocks.editorSource.value = '- [x] Done task\nSecond line';
    mocks.editorNodes.set('root', {
      block: { start: 0, end: 15 },
      label: { start: 6, end: 15 },
    });
    const { svg, result } = mount();
    if (!result.ok) throw new Error(result.message);

    const group = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    group.setAttribute('data-key', 'node:root');
    const hitRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    hitRect.setAttribute('data-action', 'checkbox');
    group.append(hitRect);
    svg.append(group);

    hitRect.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    expect(mocks.editorSetSource).toHaveBeenCalledWith('- [ ] Done task\nSecond line', {
      selection: 6,
      emit: true,
    });
  });

  test('[R-18] ignores clicks on invalid actions or read-only markers', () => {
    const { svg, result } = mount();
    if (!result.ok) throw new Error(result.message);

    const plainRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    svg.append(plainRect);
    plainRect.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    const emptyAction = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    emptyAction.setAttribute('data-action', '');
    svg.append(emptyAction);
    emptyAction.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    const nonNodeGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    nonNodeGroup.setAttribute('data-key', 'group:test');
    const nonNodeRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    nonNodeRect.setAttribute('data-action', 'checkbox');
    nonNodeGroup.append(nonNodeRect);
    svg.append(nonNodeGroup);
    nonNodeRect.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    const noBlockGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    noBlockGroup.setAttribute('data-key', 'node:root');
    const noBlockRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    noBlockRect.setAttribute('data-action', 'checkbox');
    noBlockGroup.append(noBlockRect);
    svg.append(noBlockGroup);
    noBlockRect.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    mocks.editorSource.value = '- Plain item without box';
    mocks.editorNodes.set('root', {
      block: { start: 0, end: 24 },
      label: { start: 2, end: 24 },
    });
    noBlockRect.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    const readOnly = mount({ editable: false });
    if (!readOnly.result.ok) throw new Error(readOnly.result.message);
    const roGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    roGroup.setAttribute('data-key', 'node:root');
    const roMarker = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    roMarker.setAttribute('data-action', 'marker');
    roGroup.append(roMarker);
    readOnly.svg.append(roGroup);
    roMarker.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    const otherActionGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    otherActionGroup.setAttribute('data-key', 'node:root');
    const otherActionRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    otherActionRect.setAttribute('data-action', 'notes');
    otherActionGroup.append(otherActionRect);
    svg.append(otherActionGroup);
    otherActionRect.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });

  test('[R-11] [R-13] forwards source changes and editor errors', () => {
    const { onSource, onError } = mount();
    const editor = mocks.editorOptions[0];
    if (editor === undefined) throw new Error('No editor');

    editor.onChange?.({
      source: '# Next',
      selection: 4,
      document: parseRealDocument('# Next').document,
    });
    editor.onError?.(new Error('bad label'));

    expect(onSource).toHaveBeenCalledWith({ source: '# Next', selection: 4 });
    expect(onError).toHaveBeenCalledWith('bad label');
  });

  test('[R-12] skips the editor for a read-only file', () => {
    const { result, markmap } = mount({ editable: false });

    if (!result.ok) throw new Error(result.message);
    expect(result.ok).toBe(true);
    expect(mocks.editorOptions).toHaveLength(0);
    expect(result.view.snapshotForSave()).toBeNull();
    expect(mocks.create).toHaveBeenCalledOnce();
    expect(markmap.destroy).not.toHaveBeenCalled();
  });

  test('[R-26] opens the notes editor for the selected node', () => {
    const { result } = mount();
    if (!result.ok) throw new Error(result.message);

    result.view.editNotes();

    expect(mocks.editorEditNotes).toHaveBeenCalledOnce();
  });

  test('[R-12] [R-26] skips the notes editor for a read-only file', () => {
    const { result } = mount({ editable: false });
    if (!result.ok) throw new Error(result.message);

    result.view.editNotes();

    expect(mocks.editorEditNotes).not.toHaveBeenCalled();
  });

  test('[R-36] creates group through the editor', () => {
    const { result } = mount();
    if (!result.ok) throw new Error(result.message);

    result.view.createGroup();

    expect(mocks.editorCreateGroup).toHaveBeenCalledOnce();
  });

  test('[R-12] [R-36] skips group creation for a read-only file', () => {
    const { result } = mount({ editable: false });
    if (!result.ok) throw new Error(result.message);

    result.view.createGroup();

    expect(mocks.editorCreateGroup).not.toHaveBeenCalled();
  });

  test('[R-36] syncs group elements on render and exposes groupScreenRect and hitAt', () => {
    const { svg, markmap } = setup();
    const groupEl = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    groupEl.setAttribute('data-key', 'group:group-0');
    svg.append(groupEl);

    if (markmap.result !== undefined) {
      markmap.result.state = {
        groups: [
          { id: 'group-0', label: 'Delivery', rect: { x: 10, y: 20, width: 100, height: 50 } },
          { id: 'group-1', label: null, rect: { x: 120, y: 20, width: 100, height: 50 } },
        ],
      };
    }

    let renderCallback: (() => void) | undefined;
    markmap.on = vi.fn((event: string, callback: () => void) => {
      if (event === 'render') renderCallback = callback;
    });

    const result = createMarkmapView({
      surface: document.createElement('div'),
      svg,
      markdown: '# Test',
      colorScheme: 'light',
      editable: true,
      onSource: vi.fn(),
      onDraft: vi.fn(),
      onError: vi.fn(),
      onOpenUrl: vi.fn(),
    });
    if (!result.ok) throw new Error(result.message);

    expect(groupEl.getAttribute('data-group-id')).toBe('group-0');
    expect(groupEl.getAttribute('data-group-index')).toBe('0');

    renderCallback?.();

    expect(markmap.groupScreenRect?.('group-0')).toBeDefined();
    expect(markmap.groupScreenRect?.(0)).toBeDefined();
    expect(markmap.groupScreenRect?.('nonexistent')).toBeUndefined();

    expect(markmap.hitAt?.(20, 10)).toEqual({ kind: 'group', groupId: 'group-0' });
    expect(markmap.hitAt?.(130, 25)).toEqual({ kind: 'group', groupId: 'group-1' });
    expect(markmap.hitAt?.(5, 25)).toBeUndefined();
    expect(markmap.hitAt?.(115, 25)).toBeUndefined();
    expect(markmap.hitAt?.(20, -10)).toBeUndefined();
    expect(markmap.hitAt?.(20, 80)).toBeUndefined();
    expect(markmap.hitAt?.(500, 500)).toBeUndefined();

    if (markmap.result !== undefined) {
      markmap.result.state = { groups: undefined };
    }
    expect(markmap.groupScreenRect?.('group-0')).toBeUndefined();
    expect(markmap.hitAt?.(20, 10)).toBeUndefined();
    markmap.result = undefined;
    expect(markmap.groupScreenRect?.('group-0')).toBeUndefined();
    if (renderCallback !== undefined) renderCallback();

    markmap.hitAt = () => ({ kind: 'node', nodeId: 'test' });
    const resultWithHitAt = createMarkmapView({
      surface: document.createElement('div'),
      svg,
      markdown: '# Test',
      colorScheme: 'light',
      editable: true,
      onSource: vi.fn(),
      onDraft: vi.fn(),
      onError: vi.fn(),
      onOpenUrl: vi.fn(),
    });
    if (!resultWithHitAt.ok) throw new Error(resultWithHitAt.message);
    expect(markmap.hitAt(0, 0)).toEqual({ kind: 'node', nodeId: 'test' });
  });

  test('[R-04] updates the color scheme without recreating the view', () => {
    const { result, markmap } = mount();
    if (!result.ok) throw new Error(result.message);
    const before = mocks.create.mock.calls.length;

    result.view.setColorScheme('light');

    expect(markmap.setOptions).toHaveBeenCalledWith({ colorScheme: 'light' });
    expect(mocks.create).toHaveBeenCalledTimes(before);
    expect(mocks.editorOptions).toHaveLength(1);
  });

  test('[R-05] commits an in-progress label through the view', () => {
    const { result } = mount();
    if (!result.ok) throw new Error(result.message);

    result.view.commit();

    expect(mocks.editorCommit).toHaveBeenCalledOnce();
  });

  test('[R-11] [R-20] forwards a label draft separately from committed changes', () => {
    const { onSource, onDraft } = mount();
    const editor = mocks.editorOptions[0];
    if (editor === undefined) throw new Error('No editor');

    editor.onDraftChange?.({
      source: '# Draft',
      selection: 2,
      document: parseRealDocument('# Draft').document,
    });

    expect(onDraft).toHaveBeenCalledWith({ source: '# Draft', selection: 2 });
    expect(onSource).not.toHaveBeenCalled();
  });

  test('[R-20] snapshots an in-progress label without committing the editor', () => {
    const { result } = mount();
    if (!result.ok) throw new Error(result.message);
    mocks.editorSnapshotForSave.mockReturnValue('# Saved label');

    expect(result.view.snapshotForSave()).toBe('# Saved label');

    expect(mocks.editorSnapshotForSave).toHaveBeenCalledOnce();
    expect(mocks.editorCommit).not.toHaveBeenCalled();
  });

  test('[R-07] destroys the editor, toolbar, view and SVG children', () => {
    const { result, markmap, toolbar, svg, overlay } = mount();
    if (!result.ok) throw new Error(result.message);
    svg.append(document.createElementNS('http://www.w3.org/2000/svg', 'g'));
    expect(overlay.querySelector('.mm-task-panel')).not.toBeNull();

    result.view.destroy();

    expect(mocks.editorDestroy).toHaveBeenCalledOnce();
    expect(toolbar.destroy).toHaveBeenCalledOnce();
    expect(markmap.destroy).toHaveBeenCalledOnce();
    expect(svg.childElementCount).toBe(0);
    expect(overlay.querySelector('.mm-task-panel')).toBeNull();
  });

  test('[R-06] reports a parse error without touching the DOM', () => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    mocks.parseDocument.mockImplementation(() => {
      throw new Error('invalid yaml');
    });

    const result = createMarkmapView({
      surface: document.createElement('div'),
      svg,
      markdown: '---',
      colorScheme: 'dark',
      editable: true,
      onSource: vi.fn(),
      onDraft: vi.fn(),
      onError: vi.fn(),
      onOpenUrl: vi.fn(),
    });

    expect(result).toEqual({ ok: false, message: 'invalid yaml' });
    expect(mocks.create).not.toHaveBeenCalled();
    expect(svg.childElementCount).toBe(0);
  });

  test('[R-06] reports a non-Error rejection as text', () => {
    const failure: unknown = 'plain text';
    mocks.parseDocument.mockImplementation(() => {
      throw failure;
    });

    const result = createMarkmapView({
      surface: document.createElement('div'),
      svg: document.createElementNS('http://www.w3.org/2000/svg', 'svg'),
      markdown: '',
      colorScheme: 'dark',
      editable: true,
      onSource: vi.fn(),
      onDraft: vi.fn(),
      onError: vi.fn(),
      onOpenUrl: vi.fn(),
    });

    expect(result).toEqual({ ok: false, message: 'plain text' });
  });

  test('[R-07] cleans up when the editor fails to construct', () => {
    const { markmap, toolbar, svg } = setup();
    mocks.parseDocument.mockReturnValue({
      tree: root,
      frontmatter: {},
      document: { conventionIssues: [] },
    });
    mocks.create.mockReturnValue(markmap);
    mocks.createToolbar.mockReturnValue(toolbar);
    mocks.createEditView.mockImplementation(() => {
      throw new Error('editor failed');
    });

    const result = createMarkmapView({
      surface: document.createElement('div'),
      svg,
      markdown: '# Root',
      colorScheme: 'dark',
      editable: true,
      onSource: vi.fn(),
      onDraft: vi.fn(),
      onError: vi.fn(),
      onOpenUrl: vi.fn(),
    });

    expect(result).toEqual({ ok: false, message: 'editor failed' });
    expect(toolbar.destroy).toHaveBeenCalledOnce();
    expect(markmap.destroy).toHaveBeenCalledOnce();
    expect(svg.childElementCount).toBe(0);
  });

  test('[R-21] copies and pastes from the mounted map', () => {
    const { surface, result } = mount();
    if (!result.ok) throw new Error(result.message);
    document.body.append(surface);
    surface.tabIndex = 0;
    surface.focus();
    const clipboard = new DataTransfer();

    surface.dispatchEvent(
      new ClipboardEvent('copy', { clipboardData: clipboard, bubbles: true, cancelable: true }),
    );

    expect(clipboard.getData('text/plain')).toBe('# Root');

    surface.dispatchEvent(new KeyboardEvent('keydown', { key: 'v', metaKey: true, bubbles: true }));
    const sink = surface.querySelector<HTMLTextAreaElement>('textarea.mm-clipboard-sink');
    if (sink === null) throw new Error('No clipboard sink');
    sink.dispatchEvent(
      new ClipboardEvent('paste', { clipboardData: clipboard, bubbles: true, cancelable: true }),
    );

    expect(mocks.editorInsertBlock).toHaveBeenCalledWith('# Root');
  });

  test('[R-21] removes the clipboard sink with the view', () => {
    const { surface, result } = mount();
    if (!result.ok) throw new Error(result.message);

    expect(surface.querySelector('.mm-clipboard-sink')).not.toBeNull();
    result.view.destroy();

    expect(surface.querySelector('.mm-clipboard-sink')).toBeNull();
  });

  test('[R-21] mounts no clipboard sink for a read-only map', () => {
    const { surface } = mount({ editable: false });

    expect(surface.querySelector('.mm-clipboard-sink')).toBeNull();
  });

  test('[R-37] passes graph metadata and identities to Markmap.create', () => {
    const graph = { edges: [{ from: 'a', to: 'b', label: 'depends' }], groups: [], block: null };
    const identities = new Map([
      ['a', 'id-a'],
      ['b', 'id-b'],
    ]);
    mount({}, () => {
      mocks.parseDocument.mockReturnValue({
        tree: root,
        frontmatter: {},
        document: { graph, identities },
      });
    });

    expect(mocks.create).toHaveBeenCalledWith(
      expect.anything(),
      expect.anything(),
      expect.objectContaining({ graph, identities }),
    );
  });

  test('[R-06] reports a failure while resolving options', () => {
    mocks.parseDocument.mockReturnValue({
      tree: root,
      frontmatter: {},
      document: { conventionIssues: [] },
    });
    mocks.resolveViewOptions.mockImplementation(() => {
      throw new Error('bad options');
    });

    const result = createMarkmapView({
      surface: document.createElement('div'),
      svg: document.createElementNS('http://www.w3.org/2000/svg', 'svg'),
      markdown: '# Root',
      colorScheme: 'dark',
      editable: true,
      onSource: vi.fn(),
      onDraft: vi.fn(),
      onError: vi.fn(),
      onOpenUrl: vi.fn(),
    });

    expect(result).toEqual({ ok: false, message: 'bad options' });
    expect(mocks.create).not.toHaveBeenCalled();
  });

  test('[R-38] reports initial convention issues through onDiagnostics callback', () => {
    const onDiagnostics = vi.fn();
    const issue = { code: 'E_IDENTITY' as const, message: 'duplicate' };
    mocks.validateConventions.mockReturnValue([issue]);
    const { result } = mount({ onDiagnostics }, () => {
      mocks.parseDocument.mockReturnValue({
        tree: root,
        frontmatter: {},
        document: { conventionIssues: [issue] },
      });
    });
    if (!result.ok) throw new Error(result.message);

    expect(mocks.validateConventions).toHaveBeenCalled();
    expect(onDiagnostics).toHaveBeenCalledWith([issue]);
  });

  test('[R-38] reports new convention issues introduced during editing', () => {
    const onDiagnostics = vi.fn();
    const newIssue = { code: 'E_GRAPH' as const, message: 'self loop' };
    mocks.validateConventions.mockReturnValue([]);
    mocks.newConventionIssues.mockReturnValue([newIssue]);
    const { result } = mount({ onDiagnostics });
    if (!result.ok) throw new Error(result.message);

    const editor = mocks.editorOptions[0];
    if (editor === undefined) throw new Error('No editor');

    editor.onChange?.({
      source: '# Next',
      selection: 4,
      document: parseRealDocument('# Next').document,
    });

    expect(mocks.newConventionIssues).toHaveBeenCalled();
    expect(onDiagnostics).toHaveBeenCalledWith([newIssue]);
  });

  test('[R-38] does not throw when convention issues exist but onDiagnostics is not provided', () => {
    const issue = { code: 'E_IDENTITY' as const, message: 'duplicate' };
    mocks.validateConventions.mockReturnValue([issue]);
    const { result } = mount({}, () => {
      mocks.parseDocument.mockReturnValue({
        tree: root,
        frontmatter: {},
        document: { conventionIssues: [issue] },
      });
    });
    expect(result.ok).toBe(true);
  });

  test('[R-38] does not throw when new issues exist but onDiagnostics is not provided during edit', () => {
    const newIssue = { code: 'E_GRAPH' as const, message: 'self loop' };
    mocks.validateConventions.mockReturnValue([]);
    mocks.newConventionIssues.mockReturnValue([newIssue]);
    const { result } = mount();
    if (!result.ok) throw new Error(result.message);

    const editor = mocks.editorOptions[0];
    if (editor === undefined) throw new Error('No editor');

    expect(() => {
      editor.onChange?.({
        source: '# Next',
        selection: 4,
        document: parseRealDocument('# Next').document,
      });
    }).not.toThrow();
  });
});

type TaskEntryFixture = MarkmapModel.TaskEntry;

const taskEntry = (
  nodeId: string,
  marker: TaskEntryFixture['marker'],
  title: string,
  index: number,
  weight: number | null = null,
): TaskEntryFixture => ({
  nodeId,
  marker,
  title,
  completed: marker === '✅',
  defaultWeight: index * 1_000_000,
  weight,
  effectiveWeight: weight ?? index * 1_000_000,
});

const TASK_ENTRIES: TaskEntryFixture[] = [
  taskEntry('a', '○', 'Design task panel', 1),
  taskEntry('b', '✅', 'Audit markers', 2),
  taskEntry('c', '◐', 'Wire priority drag', 3),
];

const OPEN_TASKS = '---\nmarkmap:\n  tasks:\n    open: true\n---\n\n# Root\n';

const panelOf = (surface: HTMLElement): HTMLElement => {
  const panel = surface.querySelector('.mm-task-panel');
  if (!(panel instanceof HTMLElement)) throw new Error('No task panel');
  return panel;
};

const taskRowIds = (surface: HTMLElement): string[] =>
  [...surface.querySelectorAll<HTMLButtonElement>('.mm-task-row')].map(
    (row) => row.dataset['nodeId'] ?? '',
  );

const taskRow = (surface: HTMLElement, nodeId: string): HTMLButtonElement => {
  const row = surface.querySelector<HTMLButtonElement>(`button[data-node-id="${nodeId}"]`);
  if (row === null) throw new Error(`No task row ${nodeId}`);
  return row;
};

const dragEvent = (target: EventTarget, type: string, init: PointerEventInit): void => {
  target.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, ...init }));
};

const layoutTaskRows = (surface: HTMLElement): void => {
  [...surface.querySelectorAll<HTMLButtonElement>('.mm-task-row')].forEach((row, index) => {
    row.getBoundingClientRect = () => new DOMRect(0, index * 32, 300, 32);
  });
};

describe('task panel adapter', () => {
  test('[R-43] opens the task panel from frontmatter state and renders ordered entries', () => {
    const {
      result,
      overlay: surface,
      surface: editorSurface,
    } = mount({ markdown: OPEN_TASKS }, () => {
      mocks.orderedTaskEntries.mockReturnValue(TASK_ENTRIES);
    });
    if (!result.ok) throw new Error(result.message);

    const panel = panelOf(surface);
    expect(editorSurface.querySelector('.mm-task-panel')).toBeNull();
    expect(result.view.tasksOpen).toBe(true);
    expect(panel.hidden).toBe(false);
    expect(panel.querySelector('.mm-task-count')?.textContent).toBe('1/3');
    expect(taskRowIds(surface)).toEqual(['a', 'b', 'c']);
    expect(taskRow(surface, 'b').classList.contains('mm-task-row-done')).toBe(true);
    expect(taskRow(surface, 'a').querySelector('.mm-task-state svg')).not.toBeNull();
    expect(mocks.orderedTaskEntries).toHaveBeenCalledWith(parseRealDocument(OPEN_TASKS).document);
  });

  test('[R-43] toggles the panel from the view and notifies listeners', () => {
    const { result, overlay: surface } = mount({}, () => {
      mocks.orderedTaskEntries.mockReturnValue([taskEntry('a', '○', 'A', 1)]);
    });
    if (!result.ok) throw new Error(result.message);
    const panel = panelOf(surface);
    const listener = vi.fn<(open: boolean) => void>();
    const off = result.view.onTasksChange?.(listener);
    expect(panel.hidden).toBe(true);

    result.view.toggleTasks();

    expect(mocks.editorSetTaskPanel).toHaveBeenCalledWith(true, false);
    expect(result.view.tasksOpen).toBe(true);
    expect(panel.hidden).toBe(false);
    expect(listener).toHaveBeenCalledWith(true);
    off?.();

    result.view.toggleTasks();

    expect(mocks.editorSetTaskPanel).toHaveBeenLastCalledWith(false, false);
    expect(result.view.tasksOpen).toBe(false);
    expect(panel.hidden).toBe(true);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  test('[R-43] selects and focuses a node from an editable task row', () => {
    const { result, overlay: surface } = mount({ markdown: OPEN_TASKS }, () => {
      mocks.orderedTaskEntries.mockReturnValue(TASK_ENTRIES);
    });
    if (!result.ok) throw new Error(result.message);
    mocks.editorFocus.mockClear();

    taskRow(surface, 'b').click();

    expect(mocks.editorSelectNode).toHaveBeenCalledWith('b');
    expect(mocks.editorFocus).toHaveBeenCalledOnce();
  });

  test('[R-43] selects, unfolds, and centers a row in a read-only task panel', () => {
    const {
      result,
      overlay: surface,
      markmap,
      onSource,
    } = mount({ markdown: OPEN_TASKS, editable: false }, () => {
      mocks.orderedTaskEntries.mockReturnValue(TASK_ENTRIES);
    });
    if (!result.ok) throw new Error(result.message);
    markmap.focusNode.mockClear();

    expect(surface.querySelector('.mm-task-grip')).toBeNull();
    expect(panelOf(surface).classList.contains('mm-task-panel-readonly')).toBe(true);

    taskRow(surface, 'c').click();

    expect(markmap.focusNode).toHaveBeenCalledWith('c', { animate: false });
    expect(taskRow(surface, 'c').classList.contains('mm-task-row-selected')).toBe(true);
    expect(mocks.editorSelectNode).not.toHaveBeenCalled();
    expect(mocks.editorSetTaskPanel).not.toHaveBeenCalled();
    expect(onSource).not.toHaveBeenCalled();
  });

  test('[R-44] reorders a task from a dragged row through the editor', () => {
    const { result, overlay: surface } = mount({ markdown: OPEN_TASKS }, () => {
      mocks.orderedTaskEntries.mockReturnValue(TASK_ENTRIES);
    });
    if (!result.ok) throw new Error(result.message);
    layoutTaskRows(surface);

    dragEvent(taskRow(surface, 'a'), 'pointerdown', {
      pointerId: 1,
      button: 0,
      clientX: 10,
      clientY: 10,
    });
    dragEvent(window, 'pointermove', { pointerId: 1, clientX: 10, clientY: 55 });
    dragEvent(window, 'pointerup', { pointerId: 1, clientX: 10, clientY: 55 });

    expect(mocks.editorMoveTask).toHaveBeenCalledWith('a', 1);
    expect(mocks.orderedTaskEntries.mock.calls.length).toBeGreaterThan(1);
  });

  test('[R-45] toggles hide completed through the editor and filters rows', () => {
    const { result, overlay: surface } = mount({ markdown: OPEN_TASKS }, () => {
      mocks.orderedTaskEntries.mockReturnValue(TASK_ENTRIES);
    });
    if (!result.ok) throw new Error(result.message);
    const hide = panelOf(surface).querySelector<HTMLButtonElement>('.mm-task-hide');
    if (hide === null) throw new Error('No hide button');

    hide.click();

    expect(mocks.editorSetTaskPanel).toHaveBeenCalledWith(true, true);
    expect(result.view.tasksOpen).toBe(true);
    expect(taskRowIds(surface)).toEqual(['a', 'c']);
    expect(panelOf(surface).querySelector('.mm-task-count')?.textContent).toBe('1/3');
  });

  test('[R-45] keeps panel state unchanged when the editor refuses a frontmatter update', () => {
    const {
      result,
      overlay: surface,
      onError,
    } = mount({}, () => {
      mocks.orderedTaskEntries.mockReturnValue(TASK_ENTRIES);
    });
    if (!result.ok) throw new Error(result.message);
    const listener = vi.fn<(open: boolean) => void>();
    result.view.onTasksChange?.(listener);
    mocks.editorFailTaskPanel.value = true;

    result.view.toggleTasks();

    expect(mocks.editorSetTaskPanel).toHaveBeenCalledWith(true, false);
    expect(result.view.tasksOpen).toBe(false);
    expect(panelOf(surface).hidden).toBe(true);
    expect(listener).not.toHaveBeenCalled();
    expect(onError).not.toHaveBeenCalled();
  });

  test('[R-45] toggles a read-only task panel locally without changing the document', () => {
    const source =
      '---\nmarkmap:\n  tasks:\n    open: true\n    hideCompleted: true\n---\n\n# Root\n';
    const {
      result,
      overlay: surface,
      onSource,
    } = mount({ markdown: source, editable: false }, () => {
      mocks.orderedTaskEntries.mockReturnValue(TASK_ENTRIES);
    });
    if (!result.ok) throw new Error(result.message);
    const listener = vi.fn<(open: boolean) => void>();
    result.view.onTasksChange?.(listener);
    expect(taskRowIds(surface)).toEqual(['a', 'c']);

    result.view.toggleTasks();
    expect(result.view.tasksOpen).toBe(false);
    expect(panelOf(surface).hidden).toBe(true);
    expect(listener).toHaveBeenLastCalledWith(false);

    result.view.toggleTasks();
    expect(result.view.tasksOpen).toBe(true);
    expect(panelOf(surface).hidden).toBe(false);
    expect(listener).toHaveBeenLastCalledWith(true);

    const hide = panelOf(surface).querySelector<HTMLButtonElement>('.mm-task-hide');
    if (hide === null) throw new Error('No hide button');
    hide.click();
    expect(taskRowIds(surface)).toEqual(['a', 'b', 'c']);
    expect(mocks.editorSetTaskPanel).not.toHaveBeenCalled();
    expect(onSource).not.toHaveBeenCalled();
  });

  test('[R-45] reports invalid panel state on open and refuses editable and read-only toggles', () => {
    const message = 'markmap.tasks.open must be a boolean';
    const editable = mount({}, () => {
      mocks.taskPanelStateError.mockReturnValue(message);
    });
    if (!editable.result.ok) throw new Error(editable.result.message);
    expect(editable.onError).toHaveBeenCalledWith(message);
    expect(editable.onError).toHaveBeenCalledTimes(1);
    editable.result.view.toggleTasks();
    expect(mocks.editorSetTaskPanel).not.toHaveBeenCalled();
    expect(editable.result.view.tasksOpen).toBe(false);
    expect(panelOf(editable.overlay).hidden).toBe(true);
    expect(editable.onError).toHaveBeenCalledTimes(2);

    const readOnly = mount({ editable: false }, () => {
      mocks.taskPanelStateError.mockReturnValue(message);
    });
    if (!readOnly.result.ok) throw new Error(readOnly.result.message);
    expect(readOnly.onError).toHaveBeenCalledWith(message);
    readOnly.result.view.toggleTasks();
    expect(readOnly.result.view.tasksOpen).toBe(false);
    expect(panelOf(readOnly.overlay).hidden).toBe(true);
    expect(readOnly.onError).toHaveBeenCalledTimes(2);
    expect(mocks.editorSetTaskPanel).not.toHaveBeenCalled();
  });

  test('[R-45] refreshes rows and visibility when the editor source changes', () => {
    const { result, overlay: surface } = mount({ markdown: OPEN_TASKS }, () => {
      mocks.orderedTaskEntries.mockReturnValue([taskEntry('a', '○', 'A', 1)]);
    });
    if (!result.ok) throw new Error(result.message);
    const listener = vi.fn<(open: boolean) => void>();
    result.view.onTasksChange?.(listener);
    const editor = mocks.editorOptions[0];
    if (editor === undefined) throw new Error('No editor');
    mocks.orderedTaskEntries.mockReturnValue(TASK_ENTRIES);

    const closedSource = '# Root\n';
    editor.onChange?.({
      source: closedSource,
      selection: 0,
      document: parseRealDocument(closedSource).document,
    });
    expect(result.view.tasksOpen).toBe(false);
    expect(panelOf(surface).hidden).toBe(true);
    expect(panelOf(surface).querySelector('.mm-task-count')?.textContent).toBe('1/3');
    expect(listener).toHaveBeenLastCalledWith(false);

    editor.onChange?.({
      source: OPEN_TASKS,
      selection: 0,
      document: parseRealDocument(OPEN_TASKS).document,
    });
    expect(result.view.tasksOpen).toBe(true);
    expect(panelOf(surface).hidden).toBe(false);
    expect(listener).toHaveBeenLastCalledWith(true);
  });
});
