import { beforeEach, describe, expect, test, vi } from 'vitest';

import { createEmptyTopic } from '../src/ui/empty-topic';

describe('empty topic placeholder', () => {
  beforeEach(() => {
    document.body.replaceChildren();
  });

  test('[R-16] creates a hidden Topic button with an accessible name', () => {
    const placeholder = createEmptyTopic(() => undefined);

    expect(placeholder.element.textContent).toBe('Topic');
    expect(placeholder.element.getAttribute('aria-label')).toBe('Start editing the topic');
    expect(placeholder.element.hidden).toBe(true);
  });

  test('[R-16] positions the placeholder at the root center and hides it again', () => {
    const placeholder = createEmptyTopic(() => undefined);
    document.body.append(placeholder.element);

    placeholder.update(true, { x: 10, y: 20, width: 30, height: 40 });
    expect(placeholder.element.hidden).toBe(false);
    expect(placeholder.element.style.left).toBe('25px');
    expect(placeholder.element.style.top).toBe('40px');

    placeholder.update(false);
    expect(placeholder.element.hidden).toBe(true);
  });

  test('[R-16] stays visible without a rect and activates without bubbling', () => {
    const onActivate = vi.fn();
    const onParentClick = vi.fn();
    const placeholder = createEmptyTopic(onActivate);
    document.body.append(placeholder.element);
    document.body.addEventListener('click', onParentClick);

    placeholder.update(true);
    expect(placeholder.element.hidden).toBe(false);

    placeholder.element.click();
    expect(onActivate).toHaveBeenCalledOnce();
    expect(onParentClick).not.toHaveBeenCalled();

    document.body.removeEventListener('click', onParentClick);
  });

  test('[R-16] removes the placeholder on destroy', () => {
    const placeholder = createEmptyTopic(() => undefined);
    document.body.append(placeholder.element);

    placeholder.destroy();

    expect(placeholder.element.isConnected).toBe(false);
  });
});
