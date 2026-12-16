import { beforeEach, describe, expect, test, vi } from 'vitest';

import { createTaskMenu } from '../src/ui/task-menu';

beforeEach(() => {
  document.body.replaceChildren();
});

describe('task menu', () => {
  test('[R-43] renders labelled Tasks toolbar toggle with pressed state', () => {
    const onToggle = vi.fn();
    const menu = createTaskMenu(onToggle);
    document.body.append(menu);

    expect(menu.getAttribute('role')).toBe('group');
    expect(menu.getAttribute('aria-label')).toBe('Tasks');
    const button = menu.querySelector('button');
    if (!(button instanceof HTMLButtonElement)) throw new Error('No tasks button');
    expect(button.getAttribute('aria-label')).toBe('Tasks');
    expect(button.title).toBe('Tasks');
    expect(button.getAttribute('aria-pressed')).toBe('false');
    expect(button.querySelector('svg')?.getAttribute('viewBox')).toBe('0 0 16 16');
    expect(button.querySelector('path')?.getAttribute('d')).toBeTruthy();

    menu.setOpen(true);
    expect(button.getAttribute('aria-pressed')).toBe('true');

    button.click();
    expect(onToggle).toHaveBeenCalledOnce();
  });
});
