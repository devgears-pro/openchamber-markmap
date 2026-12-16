import { beforeEach, describe, expect, test } from 'vitest';

import { ensureStyles, STYLE_ID } from '../src/ui/styles';

describe('markmap styles', () => {
  beforeEach(() => {
    document.head.replaceChildren();
  });

  test('[R-02] adds the style once', () => {
    ensureStyles(document);
    ensureStyles(document);

    expect(document.querySelectorAll(`#${STYLE_ID}`)).toHaveLength(1);
  });

  test('[R-43] styles the task panel, completed rows, and drop indicators with host tokens', () => {
    ensureStyles(document);
    const css = document.getElementById(STYLE_ID)?.textContent ?? '';

    expect(css).toContain('.mm-task-panel');
    expect(css).toContain('max-height: 55%');
    expect(css).toContain('.mm-task-row-done .mm-task-label');
    expect(css).toContain('text-decoration: line-through');
    expect(css).toContain('.mm-task-row.mm-task-drop-before::before');
    expect(css).toContain('.mm-task-row.mm-task-drop-after::after');
    expect(css).toContain('var(--oc-elevated');
    expect(css).toContain('var(--oc-focus');
  });
});
