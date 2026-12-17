import { MarkmapEditor, createEditView } from '@markmap/edit-dom';
import {
  labelText,
  newConventionIssues,
  orderedTaskEntries,
  parseDocument,
  readTaskPanelState,
  taskPanelStateError,
  validateConventions,
  type Issue,
  type TaskPanelState,
} from '@markmap/model';
import type { DrawGroup } from '@markmap/render';
import { createToolbar } from '@markmap/toolbar';
import { Markmap } from '@markmap/view';
import { select } from 'd3-selection';

import { createClipboard } from './clipboard';
import { messageOf } from './errors';
import { applyMarker } from './markers';
import { wheelZoomDelta } from './gestures';
import { layoutFor, type MarkmapLayout } from './layouts';
import { optionsFor, type MarkmapColorScheme } from './options';
import { createToolbarItems } from './toolbar-items';
import { placeAtFullScale } from './zoom';
import { createEmptyTopic, type EmptyTopicInstance } from '../ui/empty-topic';
import { createMarkerPicker, type MarkerPickerInstance } from '../ui/marker-picker';
import { createTaskPanel } from '../ui/task-panel';

export type { MarkmapColorScheme } from './options';

export type MarkmapSourceChange = {
  source: string;
  selection: number;
};

export type MarkmapView = {
  readonly layout: MarkmapLayout;
  readonly tasksOpen: boolean;
  readonly toolbar: HTMLDivElement;
  setLayout: (layout: MarkmapLayout) => void;
  onLayoutChange?: (listener: (layout: MarkmapLayout) => void) => () => void;
  toggleTasks: () => void;
  onTasksChange?: (listener: (open: boolean) => void) => () => void;
  setColorScheme: (colorScheme: MarkmapColorScheme) => void;
  addMarker: (glyph: string, targetId?: string) => void;
  editNotes: () => void;
  createGroup: () => void;
  resetView: () => void;
  commit: () => void;
  snapshotForSave: () => string | null;
  destroy: () => void;
};

export type MarkmapMount = {
  surface: HTMLElement;
  overlay?: HTMLElement;
  svg: SVGSVGElement;
  markdown: string;
  colorScheme: MarkmapColorScheme;
  editable: boolean;
  onSource: (change: MarkmapSourceChange) => void;
  onDraft: (change: MarkmapSourceChange) => void;
  onError: (message: string) => void;
  onDiagnostics?: (issues: Issue[]) => void;
  onOpenUrl: (url: string) => void;
};

export type MarkmapResult = { ok: true; view: MarkmapView } | { ok: false; message: string };

export type MarkmapFactory = (mount: MarkmapMount) => MarkmapResult;

const HTTP_URL = /^https?:\/\//iu;

const linkOf = (target: EventTarget | null): string | null => {
  if (!(target instanceof Element)) return null;
  const anchor = target.closest('a');
  if (anchor === null) return null;
  const href = anchor.getAttribute('href') ?? '';
  return HTTP_URL.test(href) ? href : null;
};

const groupsOf = (instance: Markmap): readonly DrawGroup[] | undefined => {
  const result = instance.result;
  if (result === undefined) return undefined;
  if (!('state' in result)) return undefined;
  return result.state.groups;
};

export const createMarkmapView: MarkmapFactory = (mount) => {
  let markmap: Markmap | null = null;
  let editor: MarkmapEditor | null = null;
  let toolbar: ReturnType<typeof createToolbar> | null = null;
  let clipboard: { destroy: () => void } | null = null;
  let emptyTopic: EmptyTopicInstance | null = null;
  const emptyTopicDisposers: (() => void)[] = [];
  let placement: (() => void) | null = null;
  let disposeTaskPanel: (() => void) | null = null;

  const destroyEmptyTopic = (): void => {
    for (const dispose of emptyTopicDisposers) dispose();
    emptyTopicDisposers.length = 0;
    emptyTopic?.destroy();
    emptyTopic = null;
  };

  try {
    const source = mount.markdown;
    const parsed = parseDocument(source);
    const resolved = optionsFor(mount.colorScheme, parsed.frontmatter);
    for (const warning of resolved.warnings) mount.onError(warning);
    const panelError = taskPanelStateError(parsed.frontmatter);
    if (panelError !== null) mount.onError(panelError);
    const initialIssues = validateConventions(parsed.document);
    if (initialIssues.length > 0) mount.onDiagnostics?.(initialIssues);
    markmap = Markmap.create(mount.svg, parsed.tree, {
      ...resolved.options,
      graph: parsed.document.graph,
      identities: parsed.document.identities,
    });
    const instance = markmap;
    let layoutName = resolved.layout;
    const layoutListeners = new Set<(layout: MarkmapLayout) => void>();
    const taskListeners = new Set<(open: boolean) => void>();
    let currentDoc = parsed.document;
    let currentFrontmatter = parsed.frontmatter;
    let panelState = readTaskPanelState(parsed.frontmatter);
    let panelSelected: string | null = null;
    const applyLayout = (nextLayout: MarkmapLayout): void => {
      if (layoutName === nextLayout) return;
      layoutName = nextLayout;
      instance.setOptions({ ...instance.options, layout: layoutFor(layoutName) });
      instance.fit();
      for (const listener of layoutListeners) listener(layoutName);
    };

    const syncGroupElements = (): void => {
      const groups = groupsOf(instance);
      if (groups === undefined) return;
      groups.forEach((group, index) => {
        const el = instance.element.querySelector(`g[data-key="group:${group.id}"]`);
        if (el !== null) {
          el.setAttribute('data-group-id', group.id);
          el.setAttribute('data-group-index', String(index));
        }
      });
    };
    syncGroupElements();
    instance.on('render', syncGroupElements);

    const groupScreenRect = (
      id: string | number,
    ): { x: number; y: number; width: number; height: number } | undefined => {
      const groups = groupsOf(instance);
      if (groups === undefined) return undefined;
      const group = groups.find((g, i) => i === id || g.id === id);
      if (group === undefined) return undefined;
      const svgRect = instance.element.getBoundingClientRect();
      const t = instance.transform;
      return {
        x: svgRect.x + t.applyX(group.rect.x),
        y: svgRect.y + t.applyY(group.rect.y),
        width: group.rect.width * t.k,
        height: group.rect.height * t.k,
      };
    };
    Reflect.set(instance, 'groupScreenRect', groupScreenRect);

    const originalHitAt = instance.hitAt.bind(instance);
    const hitAtWithGroups = (
      x: number,
      y: number,
    ): ReturnType<typeof originalHitAt> | { kind: 'group'; groupId: string } => {
      const hit = originalHitAt(x, y);
      if (hit !== undefined) return hit;
      const groups = groupsOf(instance);
      if (groups === undefined) return undefined;
      for (const group of [...groups].reverse()) {
        const top = group.rect.y - (group.label === null ? 0 : 24);
        const bottom = group.rect.y + group.rect.height;
        const left = group.rect.x;
        const right = group.rect.x + group.rect.width;
        if (x >= left && x <= right && y >= top && y <= bottom) {
          return { kind: 'group', groupId: group.id };
        }
      }
      return undefined;
    };
    Reflect.set(instance, 'hitAt', hitAtWithGroups);
    const panBy = (dx: number, dy: number): void => {
      const { k } = instance.transform;
      instance.zoomBehavior.transform(
        select(instance.element),
        instance.transform.translate(dx / k, dy / k),
      );
    };
    const placementView = {
      get element() {
        return instance.element;
      },
      get transform() {
        return instance.transform;
      },
      get result() {
        return instance.result;
      },
      focusNode: (id: string, options?: { scale?: number; animate?: boolean }) =>
        instance.focusNode(id, options),
      screenRect: (id: string) => instance.screenRect(id),
      panBy,
    };
    placement = placeAtFullScale(placementView, parsed.tree.id, {
      layout: layoutName,
      root: true,
    }).cancel;
    instance.zoomBehavior.wheelDelta(wheelZoomDelta);
    const resetView = (): void => {
      const selected = editor?.selected ?? parsed.tree.id;
      const placed = placeAtFullScale(placementView, selected, {
        layout: layoutName,
        root: selected === parsed.tree.id,
      });
      if (!placed.placed) {
        placeAtFullScale(placementView, parsed.tree.id, { layout: layoutName, root: true });
      }
      editor?.focus();
    };
    toolbar = createToolbar(instance, { items: createToolbarItems(resetView) });

    if (mount.editable) {
      const created = new MarkmapEditor({
        source,
        view: createEditView(instance),
        container: mount.surface,
        placeholder: '\u200B',
        onChange: (change) => {
          const nextIssues = newConventionIssues(currentDoc, change.document);
          if (nextIssues.length > 0) mount.onDiagnostics?.(nextIssues);
          currentDoc = change.document;
          const parsedDoc = parseDocument(change.source);
          currentFrontmatter = parsedDoc.frontmatter;
          const nextResolved = optionsFor(mount.colorScheme, parsedDoc.frontmatter);
          applyLayout(nextResolved.layout);
          applyPanelState(readTaskPanelState(parsedDoc.frontmatter));
          mount.onSource({
            source: change.source,
            selection: change.selection,
          });
        },
        onDraftChange: (change) => {
          mount.onDraft({
            source: change.source,
            selection: change.selection,
          });
        },
        onError: (error) => {
          mount.onError(error.message);
        },
      });
      editor = created;
      created.focus();
      const initialEmpty = parsed.tree.content.length === 0 && parsed.tree.children.length === 0;
      if (initialEmpty) {
        const topic = createEmptyTopic(() => {
          created.startEditing(parsed.tree.id);
          updateTopic();
        });
        function updateTopic(): void {
          const field = mount.surface.querySelector('textarea.mm-editor-field');
          const editing = field instanceof HTMLTextAreaElement && field.style.display === 'block';
          const visible = !editing && created.source === mount.markdown;
          const rect = instance.screenRect(parsed.tree.id);
          const surface = mount.surface.getBoundingClientRect();
          topic.update(
            visible,
            rect === undefined
              ? undefined
              : {
                  x: rect.x - surface.x,
                  y: rect.y - surface.y,
                  width: rect.width,
                  height: rect.height,
                },
          );
        }
        emptyTopic = topic;
        mount.surface.append(topic.element);
        emptyTopicDisposers.push(
          instance.on('render', updateTopic),
          instance.on('zoom', updateTopic),
        );
        updateTopic();
      }
      clipboard = createClipboard({
        container: mount.surface,
        editor: created,
        onNotice: mount.onError,
      });
    }

    const taskEditor = editor;
    const moveTask =
      taskEditor === null
        ? undefined
        : (nodeId: string, index: number): void => {
            taskEditor.moveTask(nodeId, index);
            taskEditor.focus();
            renderPanel();
          };
    const tasksPanel = createTaskPanel({
      editable: mount.editable,
      onSelect: (nodeId) => {
        if (editor !== null) {
          editor.selectNode(nodeId);
          editor.focus();
        } else {
          panelSelected = nodeId;
          instance.focusNode(nodeId, { animate: false });
        }
        renderPanel();
      },
      onToggleHideCompleted: () => {
        changePanelState(panelState.open, !panelState.hideCompleted);
      },
      onMove: moveTask,
    });
    (mount.overlay ?? mount.surface).append(tasksPanel.element);
    disposeTaskPanel = () => {
      tasksPanel.destroy();
    };
    renderPanel();

    function renderPanel(): void {
      const selected = editor === null ? panelSelected : editor.selected;
      tasksPanel.update(orderedTaskEntries(currentDoc), panelState, selected);
    }

    function applyPanelState(next: TaskPanelState): void {
      const changed = next.open !== panelState.open;
      panelState = next;
      renderPanel();
      if (changed) {
        for (const listener of taskListeners) listener(panelState.open);
      }
    }

    function changePanelState(open: boolean, hideCompleted: boolean): void {
      const panelIssue = taskPanelStateError(currentFrontmatter);
      if (panelIssue !== null) {
        mount.onError(panelIssue);
        return;
      }
      if (editor === null) {
        applyPanelState({ open, hideCompleted });
        return;
      }
      if (!editor.setTaskPanelState(open, hideCompleted)) return;
      editor.focus();
    }

    const handleLink = (event: MouseEvent): void => {
      const href = linkOf(event.target);
      if (href === null) return;
      event.preventDefault();
      event.stopPropagation();
      mount.onOpenUrl(href);
    };
    mount.svg.addEventListener('click', handleLink, true);

    let activePicker: MarkerPickerInstance | null = null;
    let activePickerNodeId: string | null = null;

    const closePicker = (): void => {
      activePicker?.destroy();
      activePicker = null;
      activePickerNodeId = null;
    };

    const toggleCheckbox = (activeEditor: MarkmapEditor, nodeId: string): void => {
      const node = activeEditor.document.nodes.get(nodeId);
      if (!node?.block || !node.label) return;
      const docSource = activeEditor.document.source;
      const lineEndIndex = docSource.indexOf('\n', node.block.start);
      const line = docSource.slice(
        node.block.start,
        lineEndIndex === -1 ? docSource.length : lineEndIndex,
      );
      const match = /^([ \t]*(?:[-+*]|\d{1,9}[.)])[ \t]+)(\[[ xX]\])/u.exec(line);
      const prefix = match?.[1];
      const checkbox = match?.[2];
      if (prefix === undefined || checkbox === undefined) return;
      const from = node.block.start + prefix.length;
      const insert = checkbox === '[ ]' ? '[x]' : '[ ]';
      const nextSource = `${docSource.slice(0, from)}${insert}${docSource.slice(from + 3)}`;
      activeEditor.setSource(nextSource, { selection: node.label.start, emit: true });
    };

    const handleActionClick = (event: MouseEvent): void => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const actionRect = target.closest('[data-action]');
      if (actionRect === null) return;
      const action = actionRect.getAttribute('data-action');
      if (!action) return;

      const nodeGroup = target.closest('g[data-key^="node:"]');
      const key = nodeGroup?.getAttribute('data-key');
      if (!key?.startsWith('node:')) return;
      const nodeId = key.slice(5);

      if (editor === null) return;

      if (action === 'checkbox') {
        event.preventDefault();
        event.stopPropagation();
        toggleCheckbox(editor, nodeId);
        return;
      }

      if (action === 'marker') {
        event.preventDefault();
        event.stopPropagation();
        if (activePicker !== null && activePickerNodeId === nodeId) {
          closePicker();
          return;
        }
        closePicker();
        activePickerNodeId = nodeId;
        editor.commit();
        const rect = actionRect.getBoundingClientRect();
        activePicker = createMarkerPicker({
          anchor: rect,
          trigger: actionRect,
          onSelect: (glyph) => {
            view.addMarker(glyph, nodeId);
          },
          onClose: closePicker,
        });
        mount.surface.append(activePicker.element);
      }
    };
    mount.svg.addEventListener('click', handleActionClick, true);

    const view: MarkmapView = {
      get layout() {
        return layoutName;
      },
      get tasksOpen() {
        return panelState.open;
      },
      toolbar: toolbar.element,
      setLayout: (layout) => {
        if (layout === layoutName) return;
        if (editor !== null) {
          editor.commit();
          editor.setLayout(layout);
          editor.focus();
          return;
        }
        applyLayout(layout);
      },
      onLayoutChange: (listener) => {
        layoutListeners.add(listener);
        return () => {
          layoutListeners.delete(listener);
        };
      },
      toggleTasks: () => {
        changePanelState(!panelState.open, panelState.hideCompleted);
      },
      onTasksChange: (listener) => {
        taskListeners.add(listener);
        return () => {
          taskListeners.delete(listener);
        };
      },
      setColorScheme: (colorScheme) => {
        instance.setOptions({ ...instance.options, colorScheme });
      },
      addMarker: (glyph, targetId) => {
        if (editor === null) return;
        editor.commit();
        const id = targetId ?? editor.selected;
        if (id === null) return;
        const node = editor.document.nodes.get(id);
        if (node === undefined) return;
        const label = labelText(editor.document, node);
        const next = applyMarker(label, glyph);
        if (next === label) return;
        editor.setLabel(id, next);
        editor.focus();
      },
      editNotes: () => {
        editor?.editNotes();
      },
      createGroup: () => {
        editor?.createGroup();
      },
      resetView,
      commit: () => {
        editor?.commit();
      },
      snapshotForSave: () => editor?.snapshot() ?? null,
      destroy: () => {
        layoutListeners.clear();
        taskListeners.clear();
        placement?.();
        placement = null;
        mount.svg.removeEventListener('click', handleLink, true);
        mount.svg.removeEventListener('click', handleActionClick, true);
        closePicker();
        destroyEmptyTopic();
        clipboard?.destroy();
        clipboard = null;
        disposeTaskPanel?.();
        disposeTaskPanel = null;
        editor?.destroy();
        editor = null;
        toolbar?.destroy();
        toolbar = null;
        instance.destroy();
        markmap = null;
        mount.svg.replaceChildren();
      },
    };
    return { ok: true, view };
  } catch (error) {
    placement?.();
    placement = null;
    destroyEmptyTopic();
    clipboard?.destroy();
    disposeTaskPanel?.();
    disposeTaskPanel = null;
    editor?.destroy();
    toolbar?.destroy();
    markmap?.destroy();
    mount.svg.replaceChildren();
    return { ok: false, message: messageOf(error) };
  }
};
