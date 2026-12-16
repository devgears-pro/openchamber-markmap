import type { TaskEntry, TaskPanelState } from '@markmap/model';

import { markerSvg } from '../markmap/markers';
import { createIcon } from './icons';

type TaskPanelOptions = {
  readonly editable: boolean;
  readonly onSelect: (nodeId: string) => void;
  readonly onToggleHideCompleted: () => void;
  readonly onMove?: ((nodeId: string, index: number) => void) | undefined;
};

type TaskPanelInstance = {
  readonly element: HTMLElement;
  update: (entries: readonly TaskEntry[], state: TaskPanelState, selectedId: string | null) => void;
  destroy: () => void;
};

type PanelRow = {
  readonly nodeId: string;
  readonly fullIndex: number;
  readonly element: HTMLButtonElement;
};

type DragState = {
  readonly nodeId: string;
  readonly fromIndex: number;
  readonly source: HTMLButtonElement;
  readonly pointerId: number;
  readonly startX: number;
  readonly startY: number;
  active: boolean;
  targetIndex: number | null;
  targetRow: HTMLButtonElement | null;
};

const DRAG_THRESHOLD = 4;
const GRIP_SVG =
  '<svg viewBox="0 0 10 14" width="10" height="14" fill="currentColor" aria-hidden="true"><circle cx="2.5" cy="2.5" r="1.2"/><circle cx="7.5" cy="2.5" r="1.2"/><circle cx="2.5" cy="7" r="1.2"/><circle cx="7.5" cy="7" r="1.2"/><circle cx="2.5" cy="11.5" r="1.2"/><circle cx="7.5" cy="11.5" r="1.2"/></svg>';

export const createTaskPanel = (options: TaskPanelOptions): TaskPanelInstance => {
  const element = document.createElement('section');
  element.className = 'mm-task-panel';
  if (!options.editable) element.classList.add('mm-task-panel-readonly');
  element.setAttribute('aria-label', 'Tasks');
  element.hidden = true;

  const head = document.createElement('div');
  head.className = 'mm-task-head';
  const title = document.createElement('span');
  title.className = 'mm-task-title';
  title.textContent = 'Tasks';
  const count = document.createElement('span');
  count.className = 'mm-task-count';
  const hideButton = document.createElement('button');
  hideButton.type = 'button';
  hideButton.className = 'mm-task-hide';
  hideButton.addEventListener('click', options.onToggleHideCompleted);
  head.append(title, count, hideButton);

  const list = document.createElement('div');
  list.className = 'mm-task-list';
  const empty = document.createElement('div');
  empty.className = 'mm-task-empty mm-task-empty-hidden';
  empty.textContent = 'No open tasks';
  element.append(head, list, empty);

  let rows: readonly PanelRow[] = [];
  let drag: DragState | null = null;
  let suppressClick = false;

  const stopDrag = (): void => {
    if (drag === null) return;
    drag.source.classList.remove('mm-task-row-dragging');
    drag.targetRow?.classList.remove('mm-task-drop-before', 'mm-task-drop-after');
    drag = null;
  };

  const handlePointerMove = (event: PointerEvent): void => {
    if (drag === null) return;
    if (event.pointerId !== drag.pointerId) return;
    const current = drag;
    if (!current.active) {
      if (
        Math.hypot(event.clientX - current.startX, event.clientY - current.startY) < DRAG_THRESHOLD
      ) {
        return;
      }
      current.active = true;
      current.source.classList.add('mm-task-row-dragging');
    }
    event.preventDefault();
    current.targetRow?.classList.remove('mm-task-drop-before', 'mm-task-drop-after');
    current.targetRow = null;
    current.targetIndex = null;
    const candidates = rows.filter((row) => row.element !== current.source);
    let target: PanelRow | null = null;
    let after = true;
    for (const candidate of candidates) {
      const rect = candidate.element.getBoundingClientRect();
      if (event.clientY < rect.top) {
        target = candidate;
        after = false;
        break;
      }
      if (event.clientY <= rect.bottom) {
        target = candidate;
        after = event.clientY >= rect.top + rect.height / 2;
        break;
      }
    }
    if (target === null && candidates.length > 0) {
      for (const candidate of candidates) target = candidate;
      after = true;
    }
    if (target === null) return;
    current.targetRow = target.element;
    target.element.classList.add(after ? 'mm-task-drop-after' : 'mm-task-drop-before');
    current.targetIndex = after
      ? current.fromIndex < target.fullIndex
        ? target.fullIndex
        : target.fullIndex + 1
      : current.fromIndex < target.fullIndex
        ? target.fullIndex - 1
        : target.fullIndex;
  };

  const handlePointerUp = (event: PointerEvent): void => {
    if (drag === null) return;
    if (event.pointerId !== drag.pointerId) return;
    const current = drag;
    if (current.active) suppressClick = true;
    stopDrag();
    if (!current.active) return;
    if (current.targetIndex !== null && current.targetIndex !== current.fromIndex) {
      options.onMove?.(current.nodeId, current.targetIndex);
    }
  };

  const handlePointerCancel = (event: PointerEvent): void => {
    if (drag === null) return;
    if (event.pointerId !== drag.pointerId) return;
    stopDrag();
  };

  const handleKeyDown = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape' || drag === null) return;
    event.preventDefault();
    stopDrag();
    suppressClick = true;
  };

  window.addEventListener('pointermove', handlePointerMove);
  window.addEventListener('pointerup', handlePointerUp);
  window.addEventListener('pointercancel', handlePointerCancel);
  window.addEventListener('keydown', handleKeyDown);

  element.addEventListener('click', (event) => {
    event.stopPropagation();
  });
  element.addEventListener('pointerdown', (event) => {
    event.stopPropagation();
  });

  const update = (
    entries: readonly TaskEntry[],
    state: TaskPanelState,
    selectedId: string | null,
  ): void => {
    stopDrag();
    element.hidden = !state.open;
    const completed = entries.filter((entry) => entry.completed).length;
    count.textContent = `${completed}/${entries.length}`;
    hideButton.setAttribute('aria-pressed', String(state.hideCompleted));
    const hideLabel = state.hideCompleted ? 'Show completed' : 'Hide completed';
    hideButton.setAttribute('aria-label', hideLabel);
    hideButton.title = hideLabel;
    hideButton.replaceChildren(createIcon(state.hideCompleted ? 'completedOff' : 'completed'));

    const visible = entries
      .map((entry, fullIndex) => ({ entry, fullIndex }))
      .filter((item) => !state.hideCompleted || !item.entry.completed);
    const nextRows: PanelRow[] = [];
    for (const { entry, fullIndex } of visible) {
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'mm-task-row';
      row.dataset['nodeId'] = entry.nodeId;
      row.title = `Center node: ${entry.title}`;
      if (entry.completed) row.classList.add('mm-task-row-done');
      if (entry.nodeId === selectedId) row.classList.add('mm-task-row-selected');
      if (options.editable) {
        const grip = document.createElement('span');
        grip.className = 'mm-task-grip';
        grip.setAttribute('aria-hidden', 'true');
        grip.innerHTML = GRIP_SVG;
        row.append(grip);
        row.addEventListener('pointerdown', (event) => {
          if (event.button !== 0) return;
          suppressClick = false;
          drag = {
            nodeId: entry.nodeId,
            fromIndex: fullIndex,
            source: row,
            pointerId: event.pointerId,
            startX: event.clientX,
            startY: event.clientY,
            active: false,
            targetIndex: null,
            targetRow: null,
          };
        });
      }
      const stateIcon = document.createElement('span');
      stateIcon.className = 'mm-task-state';
      stateIcon.setAttribute('aria-hidden', 'true');
      stateIcon.innerHTML = markerSvg(entry.marker, 16);
      const label = document.createElement('span');
      label.className = 'mm-task-label';
      label.textContent = entry.title;
      row.append(stateIcon, label);
      row.addEventListener('click', (event) => {
        if (suppressClick) {
          suppressClick = false;
          event.preventDefault();
          event.stopPropagation();
          return;
        }
        options.onSelect(entry.nodeId);
      });
      nextRows.push({ nodeId: entry.nodeId, fullIndex, element: row });
      list.append(row);
    }
    list.replaceChildren(...nextRows.map((row) => row.element));
    rows = nextRows;
    empty.classList.toggle('mm-task-empty-hidden', nextRows.length > 0);
  };

  const destroy = (): void => {
    window.removeEventListener('pointermove', handlePointerMove);
    window.removeEventListener('pointerup', handlePointerUp);
    window.removeEventListener('pointercancel', handlePointerCancel);
    window.removeEventListener('keydown', handleKeyDown);
    stopDrag();
    element.remove();
  };

  return { element, update, destroy };
};
