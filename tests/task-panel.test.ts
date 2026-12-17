import type { TaskEntry, TaskPanelState } from '@markmap/model';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { createTaskPanel } from '../src/ui/task-panel';

const entry = (
  nodeId: string,
  marker: TaskEntry['marker'],
  title: string,
  index: number,
  weight: number | null = null,
): TaskEntry => ({
  nodeId,
  marker,
  title,
  completed: marker === '✅',
  defaultWeight: index * 1_000_000,
  weight,
  effectiveWeight: weight ?? index * 1_000_000,
});

const ENTRIES: readonly TaskEntry[] = [
  entry('a', '○', 'Design task panel', 1),
  entry('b', '✅', 'Audit markers', 2),
  entry('c', '◐', 'Wire priority drag', 3),
];

type Mounted = {
  panel: ReturnType<typeof createTaskPanel>;
  onSelect: ReturnType<typeof vi.fn<(nodeId: string) => void>>;
  onMove: ReturnType<typeof vi.fn<(nodeId: string, index: number) => void>>;
  onToggleHideCompleted: ReturnType<typeof vi.fn<() => void>>;
};

const state = (overrides: Partial<TaskPanelState> = {}): TaskPanelState => ({
  open: true,
  hideCompleted: false,
  ...overrides,
});

const mount = (editable = true): Mounted => {
  const onSelect = vi.fn<(nodeId: string) => void>();
  const onMove = vi.fn<(nodeId: string, index: number) => void>();
  const onToggleHideCompleted = vi.fn<() => void>();
  const panel = createTaskPanel({
    editable,
    onSelect,
    onToggleHideCompleted,
    ...(editable ? { onMove } : {}),
  });
  document.body.append(panel.element);
  return { panel, onSelect, onMove, onToggleHideCompleted };
};

const rowOf = (panel: ReturnType<typeof createTaskPanel>, nodeId: string): HTMLButtonElement => {
  const row = panel.element.querySelector(`button[data-node-id="${nodeId}"]`);
  if (!(row instanceof HTMLButtonElement)) throw new Error(`No row ${nodeId}`);
  return row;
};

const rows = (panel: ReturnType<typeof createTaskPanel>): HTMLButtonElement[] => [
  ...panel.element.querySelectorAll<HTMLButtonElement>('button.mm-task-row'),
];

const pointer = (target: EventTarget, type: string, init: PointerEventInit): PointerEvent => {
  const event = new PointerEvent(type, { bubbles: true, cancelable: true, ...init });
  target.dispatchEvent(event);
  return event;
};

const layoutRows = (panel: ReturnType<typeof createTaskPanel>): void => {
  rows(panel).forEach((row, index) => {
    row.getBoundingClientRect = () => new DOMRect(0, index * 32, 300, 32);
  });
};

beforeEach(() => {
  document.body.replaceChildren();
});

afterEach(() => {
  document.body.replaceChildren();
});

describe('task panel', () => {
  test('[R-43] renders a hidden panel until open and shows title, count, and hide control', () => {
    const { panel } = mount();
    panel.update(ENTRIES, state({ open: false }), null);
    expect(panel.element.hidden).toBe(true);

    panel.update(ENTRIES, state(), null);

    expect(panel.element.hidden).toBe(false);
    expect(panel.element.getAttribute('aria-label')).toBe('Tasks');
    expect(panel.element.querySelector('.mm-task-title')?.textContent).toBe('Tasks');
    expect(panel.element.querySelector('.mm-task-count')?.textContent).toBe('1/3');
    const hide = panel.element.querySelector('button.mm-task-hide');
    if (!(hide instanceof HTMLButtonElement)) throw new Error('No hide button');
    expect(hide.getAttribute('aria-pressed')).toBe('false');
    expect(hide.getAttribute('aria-label')).toBe('Hide completed');
    expect(hide.title).toBe('Hide completed');
    expect(hide.querySelector('svg')).not.toBeNull();
    expect(hide.querySelector('path')?.getAttribute('d')).toBeTruthy();
  });

  test('[R-43] lists rows in order with vector markers, titles, done styling, and selection', () => {
    const { panel, onSelect } = mount();
    panel.update(ENTRIES, state(), 'c');

    expect(rows(panel).map((row) => row.dataset['nodeId'])).toEqual(['a', 'b', 'c']);
    const done = rowOf(panel, 'b');
    expect(done.classList.contains('mm-task-row-done')).toBe(true);
    expect(done.querySelector('.mm-task-label')?.textContent).toBe('Audit markers');
    const stateIcon = done.querySelector('.mm-task-state');
    expect(stateIcon?.getAttribute('aria-hidden')).toBe('true');
    expect(stateIcon?.querySelector('svg')).not.toBeNull();
    expect(stateIcon?.textContent.trim()).toBe('');
    expect(done.querySelector('.mm-task-grip')).not.toBeNull();
    expect(rowOf(panel, 'c').classList.contains('mm-task-row-selected')).toBe(true);
    expect(rowOf(panel, 'c').getAttribute('aria-current')).toBe('true');
    expect(rowOf(panel, 'a').classList.contains('mm-task-row-selected')).toBe(false);
    expect(rowOf(panel, 'a').getAttribute('aria-current')).toBeNull();
    expect(rowOf(panel, 'a').title).toBe('Center node: Design task panel');

    rowOf(panel, 'a').click();
    expect(onSelect).toHaveBeenCalledWith('a');
  });

  test('[R-43] hides completed rows without changing stored order and toggles the control', () => {
    const { panel, onToggleHideCompleted } = mount();
    panel.update(ENTRIES, state({ hideCompleted: true }), null);

    expect(rows(panel).map((row) => row.dataset['nodeId'])).toEqual(['a', 'c']);
    expect(panel.element.querySelector('.mm-task-count')?.textContent).toBe('1/3');
    const hide = panel.element.querySelector('button.mm-task-hide');
    if (!(hide instanceof HTMLButtonElement)) throw new Error('No hide button');
    const shownIcon = hide.querySelector('path')?.getAttribute('d');
    expect(hide.getAttribute('aria-pressed')).toBe('true');
    expect(hide.getAttribute('aria-label')).toBe('Hide completed');
    expect(hide.title).toBe('Hide completed');
    hide.click();
    expect(onToggleHideCompleted).toHaveBeenCalledOnce();

    panel.update(ENTRIES, state({ hideCompleted: false }), null);
    expect(rows(panel).map((row) => row.dataset['nodeId'])).toEqual(['a', 'b', 'c']);
    expect(hide.querySelector('path')?.getAttribute('d')).not.toBe(shownIcon);
  });

  test('[R-43] shows an empty state when there are no visible tasks', () => {
    const { panel } = mount();
    panel.update([], state(), null);
    const empty = panel.element.querySelector('.mm-task-empty');
    expect(empty?.textContent).toBe('No open tasks');
    expect(empty?.classList.contains('mm-task-empty-hidden')).toBe(false);
    expect(rows(panel)).toHaveLength(0);

    panel.update([entry('b', '✅', 'Done', 1)], state({ hideCompleted: true }), null);
    expect(rows(panel)).toHaveLength(0);
    expect(empty?.classList.contains('mm-task-empty-hidden')).toBe(false);

    panel.update(ENTRIES, state(), null);
    expect(empty?.classList.contains('mm-task-empty-hidden')).toBe(true);
  });

  test('[R-43] omits the drag grip and ignores pointer drag on a read-only panel', () => {
    const { panel, onSelect, onMove } = mount(false);
    panel.update(ENTRIES, state(), null);
    layoutRows(panel);

    expect(panel.element.querySelector('.mm-task-grip')).toBeNull();
    const row = rowOf(panel, 'a');
    pointer(row, 'pointerdown', { pointerId: 1, button: 0, clientX: 10, clientY: 10 });
    pointer(window, 'pointermove', { pointerId: 1, button: 0, clientX: 10, clientY: 70 });
    pointer(window, 'pointerup', { pointerId: 1, button: 0, clientX: 10, clientY: 70 });
    row.click();

    expect(onMove).not.toHaveBeenCalled();
    expect(onSelect).toHaveBeenCalledWith('a');
  });

  test('[R-44] drags a row down after a neighbor with a drop indicator and suppresses its click', () => {
    const { panel, onSelect, onMove } = mount();
    panel.update(ENTRIES, state(), null);
    layoutRows(panel);
    const a = rowOf(panel, 'a');
    const b = rowOf(panel, 'b');
    const c = rowOf(panel, 'c');

    pointer(a, 'pointerdown', { pointerId: 1, button: 0, clientX: 10, clientY: 10 });
    pointer(window, 'pointermove', { pointerId: 1, clientX: 11, clientY: 11 });
    expect(a.classList.contains('mm-task-row-dragging')).toBe(false);
    pointer(window, 'pointermove', { pointerId: 1, clientX: 10, clientY: 55 });
    expect(a.classList.contains('mm-task-row-dragging')).toBe(true);
    expect(b.classList.contains('mm-task-drop-after')).toBe(true);
    expect(b.classList.contains('mm-task-drop-before')).toBe(false);
    pointer(window, 'pointerup', { pointerId: 1, clientX: 10, clientY: 55 });

    expect(onMove).toHaveBeenCalledWith('a', 1);
    expect(a.classList.contains('mm-task-row-dragging')).toBe(false);
    expect(b.classList.contains('mm-task-drop-after')).toBe(false);
    a.click();
    expect(onSelect).not.toHaveBeenCalled();
    c.click();
    expect(onSelect).toHaveBeenCalledWith('c');
  });

  test('[R-44] drags a row up before and after neighbors with mapped target indexes', () => {
    const { panel, onMove } = mount();
    panel.update(ENTRIES, state(), null);
    layoutRows(panel);

    const a = rowOf(panel, 'a');
    const c = rowOf(panel, 'c');
    pointer(c, 'pointerdown', { pointerId: 1, button: 0, clientX: 10, clientY: 74 });
    pointer(window, 'pointermove', { pointerId: 1, clientX: 10, clientY: 25 });
    expect(a.classList.contains('mm-task-drop-after')).toBe(true);
    pointer(window, 'pointermove', { pointerId: 1, clientX: 10, clientY: 26 });
    expect(a.classList.contains('mm-task-drop-after')).toBe(true);
    pointer(window, 'pointerup', { pointerId: 1, clientX: 10, clientY: 26 });
    expect(onMove).toHaveBeenLastCalledWith('c', 1);

    panel.update(ENTRIES, state(), null);
    layoutRows(panel);
    pointer(rowOf(panel, 'c'), 'pointerdown', {
      pointerId: 1,
      button: 0,
      clientX: 10,
      clientY: 74,
    });
    pointer(window, 'pointermove', { pointerId: 1, clientX: 10, clientY: 10 });
    expect(rowOf(panel, 'a').classList.contains('mm-task-drop-before')).toBe(true);
    pointer(window, 'pointerup', { pointerId: 1, clientX: 10, clientY: 10 });
    expect(onMove).toHaveBeenLastCalledWith('c', 0);

    panel.update(ENTRIES, state(), null);
    layoutRows(panel);
    pointer(rowOf(panel, 'a'), 'pointerdown', {
      pointerId: 1,
      button: 0,
      clientX: 10,
      clientY: 10,
    });
    pointer(window, 'pointermove', { pointerId: 1, clientX: 10, clientY: 35 });
    expect(rowOf(panel, 'b').classList.contains('mm-task-drop-before')).toBe(true);
    pointer(window, 'pointerup', { pointerId: 1, clientX: 10, clientY: 35 });
    expect(onMove).toHaveBeenCalledTimes(2);
  });

  test('[R-44] handles drops at the ends, no-op drops, and hidden completed rows', () => {
    const { panel, onMove } = mount();
    panel.update(ENTRIES, state(), null);
    layoutRows(panel);
    pointer(rowOf(panel, 'a'), 'pointerdown', {
      pointerId: 1,
      button: 0,
      clientX: 10,
      clientY: 10,
    });
    pointer(window, 'pointermove', { pointerId: 1, clientX: 10, clientY: 200 });
    expect(rowOf(panel, 'c').classList.contains('mm-task-drop-after')).toBe(true);
    pointer(window, 'pointerup', { pointerId: 1, clientX: 10, clientY: 200 });
    expect(onMove).toHaveBeenLastCalledWith('a', 2);

    panel.update(ENTRIES, state(), null);
    layoutRows(panel);
    pointer(rowOf(panel, 'a'), 'pointerdown', {
      pointerId: 1,
      button: 0,
      clientX: 10,
      clientY: 10,
    });
    pointer(window, 'pointermove', { pointerId: 1, clientX: 10, clientY: -4 });
    expect(rowOf(panel, 'b').classList.contains('mm-task-drop-before')).toBe(true);
    pointer(window, 'pointerup', { pointerId: 1, clientX: 10, clientY: -4 });
    expect(onMove).toHaveBeenCalledTimes(1);

    panel.update(ENTRIES, state({ hideCompleted: true }), null);
    layoutRows(panel);
    expect(rows(panel).map((row) => row.dataset['nodeId'])).toEqual(['a', 'c']);
    pointer(rowOf(panel, 'a'), 'pointerdown', {
      pointerId: 1,
      button: 0,
      clientX: 10,
      clientY: 10,
    });
    pointer(window, 'pointermove', { pointerId: 1, clientX: 10, clientY: 55 });
    expect(rowOf(panel, 'c').classList.contains('mm-task-drop-after')).toBe(true);
    pointer(window, 'pointerup', { pointerId: 1, clientX: 10, clientY: 55 });
    expect(onMove).toHaveBeenLastCalledWith('a', 2);
  });

  test('[R-44] handles a single row, non-primary buttons, other pointers, and cancel paths', () => {
    const { panel, onMove } = mount();
    panel.update([entry('a', '○', 'Alone', 1)], state(), null);
    layoutRows(panel);
    const alone = rowOf(panel, 'a');
    pointer(alone, 'pointerdown', { pointerId: 1, button: 0, clientX: 10, clientY: 10 });
    pointer(window, 'pointerup', { pointerId: 1, clientX: 10, clientY: 10 });
    pointer(window, 'pointercancel', { pointerId: 1 });
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', cancelable: true }));
    pointer(window, 'pointerup', { pointerId: 1, clientX: 10, clientY: 10 });
    expect(onMove).not.toHaveBeenCalled();
    pointer(alone, 'pointerdown', { pointerId: 1, button: 0, clientX: 10, clientY: 10 });
    pointer(window, 'pointermove', { pointerId: 1, clientX: 10, clientY: 50 });
    pointer(window, 'pointerup', { pointerId: 1, clientX: 10, clientY: 50 });
    expect(onMove).not.toHaveBeenCalled();

    panel.update(ENTRIES, state(), null);
    layoutRows(panel);
    const a = rowOf(panel, 'a');
    pointer(a, 'pointerdown', { pointerId: 1, button: 2, clientX: 10, clientY: 10 });
    pointer(window, 'pointermove', { pointerId: 1, clientX: 10, clientY: 55 });
    pointer(window, 'pointerup', { pointerId: 1, clientX: 10, clientY: 55 });
    expect(onMove).not.toHaveBeenCalled();

    pointer(a, 'pointerdown', { pointerId: 1, button: 0, clientX: 10, clientY: 10 });
    pointer(window, 'pointermove', { pointerId: 2, clientX: 10, clientY: 55 });
    pointer(window, 'pointerup', { pointerId: 2, clientX: 10, clientY: 55 });
    expect(a.classList.contains('mm-task-row-dragging')).toBe(false);
    pointer(window, 'pointermove', { pointerId: 1, clientX: 10, clientY: 55 });
    expect(a.classList.contains('mm-task-row-dragging')).toBe(true);
    pointer(window, 'pointercancel', { pointerId: 2 });
    expect(a.classList.contains('mm-task-row-dragging')).toBe(true);
    pointer(window, 'pointercancel', { pointerId: 1 });
    expect(a.classList.contains('mm-task-row-dragging')).toBe(false);
    expect(rowOf(panel, 'b').classList.contains('mm-task-drop-after')).toBe(false);

    pointer(a, 'pointerdown', { pointerId: 1, button: 0, clientX: 10, clientY: 10 });
    pointer(window, 'pointermove', { pointerId: 1, clientX: 10, clientY: 55 });
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(a.classList.contains('mm-task-row-dragging')).toBe(true);
    const escape = new KeyboardEvent('keydown', { key: 'Escape', cancelable: true });
    window.dispatchEvent(escape);
    expect(escape.defaultPrevented).toBe(true);
    expect(a.classList.contains('mm-task-row-dragging')).toBe(false);

    pointer(window, 'pointerup', { pointerId: 1 });
    pointer(window, 'pointermove', { pointerId: 1, clientX: 10, clientY: 55 });
    expect(onMove).not.toHaveBeenCalled();

    pointer(a, 'pointerdown', { pointerId: 1, button: 0, clientX: 10, clientY: 10 });
    pointer(window, 'pointermove', { pointerId: 1, clientX: 10, clientY: 55 });
    panel.update(ENTRIES, state(), null);
    expect(panel.element.querySelector('.mm-task-row-dragging')).toBeNull();
    pointer(window, 'pointerup', { pointerId: 1, clientX: 10, clientY: 55 });
    expect(onMove).not.toHaveBeenCalled();
  });

  test('[R-44] completes a drag without an onMove callback', () => {
    const onSelect = vi.fn<(nodeId: string) => void>();
    const panel = createTaskPanel({
      editable: true,
      onSelect,
      onToggleHideCompleted: vi.fn(),
    });
    document.body.append(panel.element);
    panel.update(ENTRIES, state(), null);
    layoutRows(panel);
    pointer(rowOf(panel, 'a'), 'pointerdown', {
      pointerId: 1,
      button: 0,
      clientX: 10,
      clientY: 10,
    });
    pointer(window, 'pointermove', { pointerId: 1, clientX: 10, clientY: 55 });
    pointer(window, 'pointerup', { pointerId: 1, clientX: 10, clientY: 55 });
    expect(rowOf(panel, 'b').classList.contains('mm-task-drop-after')).toBe(false);
    expect(onSelect).not.toHaveBeenCalled();
    const keys = new KeyboardEvent('keydown', {
      key: 'ArrowDown',
      altKey: true,
      bubbles: true,
      cancelable: true,
    });
    rowOf(panel, 'a').dispatchEvent(keys);
    expect(keys.defaultPrevented).toBe(true);
    expect(onSelect).not.toHaveBeenCalled();
  });

  test('[R-44] reorders tasks with Alt+Arrow keys and skips edge or unrelated keys', () => {
    const { panel, onMove } = mount();
    panel.update(ENTRIES, state({ hideCompleted: true }), null);
    const a = rowOf(panel, 'a');
    const c = rowOf(panel, 'c');
    const altDown = new KeyboardEvent('keydown', {
      key: 'ArrowDown',
      altKey: true,
      bubbles: true,
      cancelable: true,
    });
    a.dispatchEvent(altDown);
    expect(altDown.defaultPrevented).toBe(true);
    expect(onMove).toHaveBeenLastCalledWith('a', 2);
    const altUp = new KeyboardEvent('keydown', {
      key: 'ArrowUp',
      altKey: true,
      bubbles: true,
      cancelable: true,
    });
    c.dispatchEvent(altUp);
    expect(altUp.defaultPrevented).toBe(true);
    expect(onMove).toHaveBeenLastCalledWith('c', 0);

    const plainArrow = new KeyboardEvent('keydown', {
      key: 'ArrowUp',
      bubbles: true,
      cancelable: true,
    });
    a.dispatchEvent(plainArrow);
    expect(plainArrow.defaultPrevented).toBe(false);
    const altEnter = new KeyboardEvent('keydown', {
      key: 'Enter',
      altKey: true,
      bubbles: true,
      cancelable: true,
    });
    a.dispatchEvent(altEnter);
    expect(altEnter.defaultPrevented).toBe(false);
    const firstUp = new KeyboardEvent('keydown', {
      key: 'ArrowUp',
      altKey: true,
      bubbles: true,
      cancelable: true,
    });
    a.dispatchEvent(firstUp);
    expect(firstUp.defaultPrevented).toBe(false);
    const lastDown = new KeyboardEvent('keydown', {
      key: 'ArrowDown',
      altKey: true,
      bubbles: true,
      cancelable: true,
    });
    c.dispatchEvent(lastDown);
    expect(lastDown.defaultPrevented).toBe(false);
    expect(onMove).toHaveBeenCalledTimes(2);
  });

  test('[R-44] auto-scrolls the list near the top and bottom edges during a drag', () => {
    const { panel } = mount();
    panel.update(ENTRIES, state(), null);
    layoutRows(panel);
    const list = panel.element.querySelector('.mm-task-list');
    if (!(list instanceof HTMLElement)) throw new Error('No task list');
    list.getBoundingClientRect = () => new DOMRect(0, 0, 300, 180);
    list.scrollTop = 30;
    pointer(rowOf(panel, 'a'), 'pointerdown', {
      pointerId: 1,
      button: 0,
      clientX: 10,
      clientY: 10,
    });
    pointer(window, 'pointermove', { pointerId: 1, clientX: 10, clientY: 5 });
    expect(list.scrollTop).toBe(14);
    pointer(window, 'pointermove', { pointerId: 1, clientX: 10, clientY: 170 });
    expect(list.scrollTop).toBe(30);
    pointer(window, 'pointermove', { pointerId: 1, clientX: 10, clientY: 90 });
    expect(list.scrollTop).toBe(30);
    pointer(window, 'pointerup', { pointerId: 1, clientX: 10, clientY: 90 });
  });

  test('[R-43] restores focus to the re-rendered row and drops focus when it disappears', () => {
    const { panel } = mount(false);
    panel.update(ENTRIES, state(), null);
    const focused = rowOf(panel, 'b');
    focused.focus();
    expect(document.activeElement).toBe(focused);
    panel.update(ENTRIES, state(), 'b');
    expect(document.activeElement).toBe(rowOf(panel, 'b'));
    panel.update([entry('a', '○', 'Design task panel', 1)], state(), 'b');
    expect(document.activeElement).not.toBe(rowOf(panel, 'a'));
  });

  test('[R-45] removes listeners and detaches the panel on destroy', () => {
    const { panel, onMove } = mount();
    panel.update(ENTRIES, state(), null);
    layoutRows(panel);
    const a = rowOf(panel, 'a');
    pointer(a, 'pointerdown', { pointerId: 1, button: 0, clientX: 10, clientY: 10 });
    pointer(window, 'pointermove', { pointerId: 1, clientX: 10, clientY: 55 });
    panel.destroy();
    expect(panel.element.isConnected).toBe(false);
    const event = new PointerEvent('pointerup', {
      bubbles: true,
      cancelable: true,
      pointerId: 1,
      clientX: 10,
      clientY: 55,
    });
    window.dispatchEvent(event);
    expect(onMove).not.toHaveBeenCalled();
    panel.destroy();
  });
});
