import { expect, test, type Locator, type Page } from '@playwright/test';

const snapshotOf = async (page: Page): Promise<string> => {
  const content = await page.evaluate(() => window.devFileSnapshot());
  if (content === null) throw new Error('Missing snapshot');
  return content;
};

const waitForMap = async (page: Page): Promise<void> => {
  await expect(page.locator('.mm-markmap-svg')).toBeVisible();
  await expect(page.locator('.mm-markmap-svg g').first()).toBeVisible();
};

const panelOf = (page: Page): Locator => page.locator('.mm-task-panel');
const tasksButton = (page: Page): Locator => page.getByRole('button', { name: 'Tasks' });
const hideButton = (page: Page): Locator => page.locator('.mm-task-hide');
const rowOf = (page: Page, title: string): Locator =>
  page.locator('.mm-task-row').filter({ hasText: title });

const rowTitles = async (page: Page): Promise<string[]> =>
  page.locator('.mm-task-row .mm-task-label').allTextContents();

const openPanel = async (page: Page): Promise<void> => {
  await tasksButton(page).click();
  await expect(panelOf(page)).toBeVisible();
  await expect(tasksButton(page)).toHaveAttribute('aria-pressed', 'true');
};

const offsetFromCenter = async (page: Page, label: string): Promise<{ dx: number; dy: number }> =>
  page.evaluate((text) => {
    const svg = document.querySelector('.mm-markmap-svg');
    const node = [...document.querySelectorAll('.mm-markmap-svg text')].find(
      (element) => element.textContent.trim() === text,
    );
    if (!(svg instanceof SVGSVGElement) || !(node instanceof SVGTextElement)) {
      throw new Error(`Missing map label ${text}`);
    }
    const nodeBox = node.getBoundingClientRect();
    const svgBox = svg.getBoundingClientRect();
    return {
      dx: Math.abs(nodeBox.x + nodeBox.width / 2 - (svgBox.x + svgBox.width / 2)),
      dy: Math.abs(nodeBox.y + nodeBox.height / 2 - (svgBox.y + svgBox.height / 2)),
    };
  }, label);

const dragRow = async (page: Page, fromTitle: string, toY: number): Promise<void> => {
  const from = await rowOf(page, fromTitle).boundingBox();
  const panel = await panelOf(page).boundingBox();
  if (!from || !panel) throw new Error('Missing drag geometry');
  const startX = from.x + 20;
  const startY = from.y + from.height / 2;
  await page.mouse.move(startX, startY);
  await page.mouse.down();
  await page.mouse.move(startX, startY + 6, { steps: 2 });
  await page.mouse.move(startX, toY, { steps: 5 });
  await page.mouse.up();
};

test('[R-43] shows a flat task panel with markers, completed rows, filtering, and read-only click centering', async ({
  page,
}) => {
  await page.goto('/dev/?map=tasks&readonly=1');
  await waitForMap(page);
  const initial = await snapshotOf(page);

  await expect(panelOf(page)).toBeHidden();
  await openPanel(page);
  expect(
    await panelOf(page).evaluate((element) =>
      element.parentElement?.classList.contains('mm-stage'),
    ),
  ).toBe(true);
  await expect(page.locator('.mm-editor-surface .mm-task-panel')).toHaveCount(0);
  expect(await rowTitles(page)).toEqual([
    'Write validator tests',
    'Design task panel',
    'Wire priority drag',
    'Audit task markers',
    'Parse frontmatter state',
    'Update conventions',
  ]);
  await expect(panelOf(page).locator('.mm-task-label')).toHaveCount(6);
  await expect(panelOf(page).locator('.mm-task-state svg')).toHaveCount(6);
  await expect(panelOf(page).locator('.mm-task-grip')).toHaveCount(0);
  await expect(panelOf(page).locator('.mm-task-count')).toHaveText('2/6');
  await expect(rowOf(page, 'Audit task markers')).toHaveClass(/mm-task-row-done/u);
  const decoration = await rowOf(page, 'Audit task markers')
    .locator('.mm-task-label')
    .evaluate((element) => getComputedStyle(element).textDecorationLine);
  expect(decoration).toContain('line-through');

  await hideButton(page).click();
  await expect(hideButton(page)).toHaveAttribute('aria-pressed', 'true');
  await expect(hideButton(page)).toHaveAttribute('aria-label', 'Hide completed');
  expect(await rowTitles(page)).toEqual([
    'Write validator tests',
    'Design task panel',
    'Wire priority drag',
    'Parse frontmatter state',
  ]);
  await expect(hideButton(page)).toHaveCount(1);
  await hideButton(page).click();
  expect(await rowTitles(page)).toHaveLength(6);
  expect(await snapshotOf(page)).toBe(initial);

  await rowOf(page, 'Parse frontmatter state').click();
  await expect
    .poll(async () => {
      const offset = await offsetFromCenter(page, 'Parse frontmatter state');
      return offset.dx <= 20 && offset.dy <= 20;
    })
    .toBe(true);
  await expect(rowOf(page, 'Parse frontmatter state')).toHaveClass(/mm-task-row-selected/u);

  await tasksButton(page).click();
  await expect(panelOf(page)).toBeHidden();
  await expect(tasksButton(page)).toHaveAttribute('aria-pressed', 'false');
  expect(await snapshotOf(page)).toBe(initial);
});

test('[R-43] selects and centers a task from the panel and unfolds folded ancestors', async ({
  page,
}) => {
  await page.goto('/dev/?map=tasks');
  await waitForMap(page);
  await page.getByText('Build', { exact: true }).first().click();
  const modifier = process.platform === 'darwin' ? 'Meta' : 'Control';
  await page.keyboard.press(`${modifier}+/`);
  await expect(
    page.locator('.mm-markmap-svg').getByText('Design task panel', { exact: true }),
  ).toBeHidden();

  await openPanel(page);
  await rowOf(page, 'Design task panel').click();

  await expect(
    page.locator('.mm-markmap-svg').getByText('Design task panel', { exact: true }),
  ).toBeVisible();
  await expect(page.locator('.mm-editor-selected')).toContainText('Design task panel');
  await expect(rowOf(page, 'Design task panel')).toHaveClass(/mm-task-row-selected/u);
  await expect
    .poll(async () => {
      const offset = await offsetFromCenter(page, 'Design task panel');
      return offset.dx <= 20 && offset.dy <= 20;
    })
    .toBe(true);
});

test('[R-44] drags a task priority and undoes and redoes it in one step', async ({ page }) => {
  await page.goto('/dev/?map=tasks');
  await waitForMap(page);
  await openPanel(page);
  const beforeDrag = await snapshotOf(page);
  const changesBefore = await page.evaluate(() => window.devFileChangeSummary());

  const target = await rowOf(page, 'Write validator tests').boundingBox();
  if (!target) throw new Error('Missing target row');
  await dragRow(page, 'Design task panel', target.y + 4);

  await expect(rowOf(page, 'Design task panel')).not.toHaveClass(/mm-task-row-dragging/u);
  expect((await rowTitles(page))[0]).toBe('Design task panel');
  const dragged = await snapshotOf(page);
  expect(dragged).toMatch(/- ○ Design task panel <!-- \^[A-Za-z0-9]{1,3},250000 -->/u);
  expect(dragged).toContain('- ◕ Write validator tests <!-- ^w,500000 -->');
  const changesAfter = await page.evaluate(() => window.devFileChangeSummary());
  expect(changesAfter.count).toBe(changesBefore.count + 1);
  expect(changesAfter.dirty).toBe(true);

  await page.keyboard.press(`${process.platform === 'darwin' ? 'Meta' : 'Control'}+z`);
  expect(await snapshotOf(page)).toBe(beforeDrag);
  expect((await rowTitles(page))[0]).toBe('Write validator tests');

  await page.keyboard.press(`${process.platform === 'darwin' ? 'Meta' : 'Control'}+Shift+z`);
  expect(await snapshotOf(page)).toBe(dragged);
  expect((await rowTitles(page))[0]).toBe('Design task panel');
});

test('[R-44] dropping a weighted task back at its default position removes its marker', async ({
  page,
}) => {
  await page.goto('/dev/?map=tasks');
  await waitForMap(page);
  await openPanel(page);
  const last = await rowOf(page, 'Update conventions').boundingBox();
  const panel = await panelOf(page).boundingBox();
  if (!last || !panel) throw new Error('Missing drop geometry');

  await dragRow(page, 'Write validator tests', last.y + last.height + 8);

  const after = await snapshotOf(page);
  expect(after).not.toContain('^w');
  expect(after).not.toContain(',500000');
  expect(after).toContain('- ◕ Write validator tests\n');
  expect((await rowTitles(page)).at(-1)).toBe('Write validator tests');
});

test('[R-44] keeps default order when a task weight is invalid and leaves bytes untouched', async ({
  page,
}) => {
  await page.goto('/dev/?map=tasks');
  await waitForMap(page);
  const source =
    '---\nmarkmap:\n  tasks:\n    open: true\n---\n\n# Root\n\n- ○ First <!-- ^a,0 -->\n- ◐ Second <!-- ^b,300000 -->\n';
  await page.evaluate((content) => {
    window.devReopenFile(content);
  }, source);
  await expect(panelOf(page)).toBeVisible();
  expect(await rowTitles(page)).toEqual(['Second', 'First']);
  expect(await snapshotOf(page)).toBe(source);
});

test('[R-44] rebalances squeezed task weights in one undo step', async ({ page }) => {
  await page.goto('/dev/?map=tasks');
  await waitForMap(page);
  const source =
    '---\nmarkmap:\n  tasks:\n    open: true\n---\n\n# Root\n\n- ○ A\n- ○ B\n- ○ C\n- ○ X <!-- ^x,1000001 -->\n';
  await page.evaluate((content) => {
    window.devReopenFile(content);
  }, source);
  await expect(panelOf(page)).toBeVisible();
  const initial = await snapshotOf(page);
  const target = await rowOf(page, 'X').boundingBox();
  if (!target) throw new Error('Missing target row');
  await dragRow(page, 'C', target.y + 4);
  expect(await rowTitles(page)).toEqual(['A', 'C', 'X', 'B']);
  expect(await snapshotOf(page)).toContain('<!-- ^x,1666667 -->');
  expect(await snapshotOf(page)).toMatch(/- ○ C <!-- \^[A-Za-z0-9]{1,3},1333334 -->/u);
  await page.keyboard.press(`${process.platform === 'darwin' ? 'Meta' : 'Control'}+z`);
  expect(await snapshotOf(page)).toBe(initial);
  expect(await rowTitles(page)).toEqual(['A', 'X', 'B', 'C']);
});

test('[R-45] refuses non-boolean panel state in editable and read-only maps', async ({ page }) => {
  const source =
    '---\nmarkmap:\n  tasks:\n    open: "yes"\n---\n\n# Root\n\n- ○ First\n- ◐ Second\n';
  await page.goto('/dev/?map=tasks');
  await waitForMap(page);
  await page.evaluate((content) => {
    window.devReopenFile(content);
  }, source);
  await waitForMap(page);
  const editableBefore = await snapshotOf(page);
  await tasksButton(page).click();
  await expect(panelOf(page)).toBeHidden();
  await expect(page.locator('.mm-notice')).toBeVisible();
  expect(await snapshotOf(page)).toBe(editableBefore);

  await page.goto('/dev/?map=tasks&readonly=1');
  await waitForMap(page);
  await page.evaluate((content) => {
    window.devReopenFile(content);
  }, source);
  await waitForMap(page);
  const readOnlyBefore = await snapshotOf(page);
  await tasksButton(page).click();
  await expect(panelOf(page)).toBeHidden();
  await expect(tasksButton(page)).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('.mm-notice')).toBeVisible();
  await expect(page.locator('.mm-notice')).toContainText(/boolean/i);
  expect(await snapshotOf(page)).toBe(readOnlyBefore);
});

test('[R-45] persists panel state in frontmatter and restores it through undo, redo, and reopen', async ({
  page,
}) => {
  await page.goto('/dev/?map=tasks');
  await waitForMap(page);
  const initial = await snapshotOf(page);
  const before = await page.evaluate(() => window.devFileChangeSummary());
  const modifier = process.platform === 'darwin' ? 'Meta' : 'Control';

  await openPanel(page);
  const opened = await snapshotOf(page);
  expect(opened).toContain('markmap:\n  tasks:\n    open: true\n');
  expect(opened.replace('---\nmarkmap:\n  tasks:\n    open: true\n---\n\n', '')).toBe(initial);
  expect(await page.evaluate(() => window.devFileChangeSummary())).toMatchObject({
    count: before.count + 1,
    dirty: true,
  });

  await hideButton(page).click();
  await expect(hideButton(page)).toHaveAttribute('aria-pressed', 'true');
  const hidden = await snapshotOf(page);
  expect(hidden).toContain('    open: true\n    hideCompleted: true\n');
  expect(await rowTitles(page)).toHaveLength(4);

  await page.keyboard.press(`${modifier}+z`);
  await expect(hideButton(page)).toHaveAttribute('aria-pressed', 'false');
  await expect(panelOf(page)).toBeVisible();
  expect(await snapshotOf(page)).toBe(opened);

  await page.keyboard.press(`${modifier}+z`);
  await expect(panelOf(page)).toBeHidden();
  await expect(tasksButton(page)).toHaveAttribute('aria-pressed', 'false');
  expect(await snapshotOf(page)).toBe(initial);
  expect(await page.evaluate(() => window.devFileChangeSummary().dirty)).toBe(false);

  await page.keyboard.press(`${modifier}+Shift+z`);
  await expect(panelOf(page)).toBeVisible();
  await expect(hideButton(page)).toHaveAttribute('aria-pressed', 'false');
  expect(await snapshotOf(page)).toBe(opened);

  await page.keyboard.press(`${modifier}+Shift+z`);
  await expect(hideButton(page)).toHaveAttribute('aria-pressed', 'true');
  expect(await snapshotOf(page)).toBe(hidden);

  await page.evaluate((content) => {
    window.devReopenFile(content);
  }, hidden);
  await waitForMap(page);
  await expect(page.locator('.mm-notice')).toBeHidden();
  await expect(panelOf(page)).toBeVisible();
  await expect(tasksButton(page)).toHaveAttribute('aria-pressed', 'true');
  await expect(hideButton(page)).toHaveAttribute('aria-pressed', 'true');
  expect(await rowTitles(page)).toHaveLength(4);

  await hideButton(page).click();
  await tasksButton(page).click();
  expect(await snapshotOf(page)).toBe(initial);
});

test('[R-45] toggles a read-only task panel locally without changing bytes or dirty state', async ({
  page,
}) => {
  await page.goto('/dev/?map=tasks&readonly=1');
  await waitForMap(page);
  const initial = await snapshotOf(page);
  const before = await page.evaluate(() => window.devFileChangeSummary());

  await openPanel(page);
  await hideButton(page).click();
  await expect(hideButton(page)).toHaveAttribute('aria-pressed', 'true');
  expect(await rowTitles(page)).toHaveLength(4);
  await hideButton(page).click();
  expect(await rowTitles(page)).toHaveLength(6);
  await tasksButton(page).click();
  await expect(panelOf(page)).toBeHidden();
  await expect(tasksButton(page)).toHaveAttribute('aria-pressed', 'false');

  expect(await snapshotOf(page)).toBe(initial);
  expect(await page.evaluate(() => window.devFileChangeSummary())).toEqual(before);
});

test('[R-45] refuses conflicting frontmatter with a notice and unchanged panel state', async ({
  page,
}) => {
  await page.goto('/dev/?map=tasks');
  await waitForMap(page);
  const source = '---\nmarkmap:\n  tasks: true\n---\n\n# Root\n\n- ○ First\n- ◐ Second\n';
  await page.evaluate((content) => {
    window.devReopenFile(content);
  }, source);
  await waitForMap(page);
  const before = await snapshotOf(page);

  await tasksButton(page).click();

  await expect(panelOf(page)).toBeHidden();
  await expect(tasksButton(page)).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('.mm-notice')).toBeVisible();
  await expect(page.locator('.mm-notice')).toContainText(/markmap|task/i);
  expect(await snapshotOf(page)).toBe(before);
});
