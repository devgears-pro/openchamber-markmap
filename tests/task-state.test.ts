import * as edit from '@markmap/edit';
import * as model from '@markmap/model';
import { describe, expect, test } from 'vitest';

import type { Document, EditNode } from '@markmap/model';

const find = (doc: Document, label: string): EditNode => {
  for (const id of doc.order) {
    const node = doc.nodes.get(id);
    if (node !== undefined && model.labelText(doc, node) === label) return node;
  }
  throw new Error(`No node labelled ${label}`);
};

const titles = (source: string): string[] =>
  model.orderedTaskEntries(model.parseDocument(source).document).map((entry) => entry.title);

const random = (): number => 0;

describe('R-44 task priorities', () => {
  test('[R-44] orders tasks by default tree weights, explicit weights, and tree-order ties', () => {
    const defaultSource = '# Root\n\n- ○ A\n- ○ B\n- ○ C\n';
    expect(
      model
        .taskEntries(model.parseDocument(defaultSource).document)
        .map((entry) => entry.defaultWeight),
    ).toEqual([1_000_000, 2_000_000, 3_000_000]);
    expect(titles(defaultSource)).toEqual(['A', 'B', 'C']);

    const explicitSource = '# Root\n\n- ○ A\n- ○ B <!-- ^b,500000 -->\n- ○ C\n';
    expect(titles(explicitSource)).toEqual(['B', 'A', 'C']);

    const tieSource = '# Root\n\n- ○ A <!-- ^a,3000000 -->\n- ○ B\n- ○ C\n';
    expect(titles(tieSource)).toEqual(['B', 'A', 'C']);
  });

  test('[R-44] sets top, midpoint, bottom, default-reset, and rebalanced priorities', () => {
    const doc = model.parseDocument('# Root\n\n- ○ A\n- ○ B\n- ○ C\n').document;
    const top = edit.applyCommand(doc, {
      type: 'moveTask',
      node: find(doc, '○ B').id,
      index: 0,
      random,
    });
    expect(top.document.source).toBe('# Root\n\n- ○ A\n- ○ B <!-- ^0,500000 -->\n- ○ C\n');
    expect(top.edits).toHaveLength(1);

    const midDoc = model.parseDocument(
      '# Root\n\n- ○ A <!-- ^a,100000 -->\n- ○ B\n- ○ C <!-- ^c,300000 -->\n',
    ).document;
    const mid = edit.applyCommand(midDoc, {
      type: 'moveTask',
      node: find(midDoc, '○ B').id,
      index: 1,
      random,
    });
    expect(mid.document.source).toContain('- ○ B <!-- ^0,200000 -->');

    const bottom = edit.applyCommand(doc, {
      type: 'moveTask',
      node: find(doc, '○ A').id,
      index: 2,
      random,
    });
    expect(bottom.document.source).toContain('- ○ A <!-- ^0,4000000 -->');

    const resetDoc = model.parseDocument(
      '# Root\n\n- ○ A\n- ○ B <!-- ^b,500000 -->\n- ○ C\n',
    ).document;
    const reset = edit.applyCommand(resetDoc, {
      type: 'moveTask',
      node: find(resetDoc, '○ B').id,
      index: 1,
      random,
    });
    expect(reset.document.source).toBe('# Root\n\n- ○ A\n- ○ B\n- ○ C\n');

    const noop = edit.planCommand(doc, {
      type: 'moveTask',
      node: find(doc, '○ A').id,
      index: 0,
    });
    expect(noop.edits).toEqual([]);
    expect(() =>
      edit.applyCommand(doc, { type: 'moveTask', node: find(doc, '○ A').id, index: 9 }),
    ).toThrow(edit.EditError);

    const gapDoc = model.parseDocument(
      '# Root\n\n- ○ A\n- ○ B\n- ○ C\n- ○ X <!-- ^x,1000001 -->\n',
    ).document;
    const rebalanced = edit.applyCommand(gapDoc, {
      type: 'moveTask',
      node: find(gapDoc, '○ C').id,
      index: 1,
      random,
    });
    expect(titles(rebalanced.document.source)).toEqual(['A', 'C', 'X', 'B']);
    expect(model.validateConventions(rebalanced.document)).toEqual([]);
  });

  test('[R-44] reports invalid or non-task weights and keeps them out of ordering', () => {
    const source = '# Root\n\n- ○ A\n- ○ B <!-- ^b,0 -->\n- ○ C\n';
    const doc = model.parseDocument(source).document;
    expect(
      model.validateConventions(doc).filter((issue) => issue.code === 'E_IDENTITY'),
    ).toHaveLength(1);
    expect(titles(source)).toEqual(['A', 'B', 'C']);
    expect(doc.source).toBe(source);

    const nonTask = model.parseDocument('# Root\n\n- Note <!-- ^n,10 -->\n').document;
    expect(model.validateConventions(nonTask).some((issue) => issue.code === 'E_IDENTITY')).toBe(
      true,
    );
    expect(find(nonTask, 'Note').identity?.weight).toBeNull();
  });
});

describe('R-45 task panel state', () => {
  test('[R-45] writes non-default panel state and preserves frontmatter bytes', () => {
    const source =
      '\uFEFF---\r\n# note\r\ntitle: "Sample"\r\nmarkmap:\r\n  colorScheme: dark\r\n---\r\n# Root\r\n';
    const doc = model.parseDocument(source).document;
    const opened = edit.applyCommand(doc, {
      type: 'setTaskPanel',
      open: true,
      hideCompleted: false,
    });
    expect(opened.document.source).toBe(
      '\uFEFF---\r\n# note\r\ntitle: "Sample"\r\nmarkmap:\r\n  colorScheme: dark\r\n  tasks:\r\n    open: true\r\n---\r\n# Root\r\n',
    );
    const hidden = edit.applyCommand(opened.document, {
      type: 'setTaskPanel',
      open: true,
      hideCompleted: true,
    });
    expect(hidden.document.source).toContain('    hideCompleted: true\r\n');
    const reopened = edit.applyCommand(hidden.document, {
      type: 'setTaskPanel',
      open: false,
      hideCompleted: false,
    });
    expect(reopened.document.source).toBe(
      '\uFEFF---\r\n# note\r\ntitle: "Sample"\r\nmarkmap:\r\n  colorScheme: dark\r\n---\r\n# Root\r\n',
    );
    const noop = edit.applyCommand(reopened.document, {
      type: 'setTaskPanel',
      open: false,
      hideCompleted: false,
    });
    expect(noop.edits).toEqual([]);
    expect(noop.document.source).toBe(reopened.document.source);
  });

  test('[R-45] removes generated frontmatter and refuses invalid YAML', () => {
    const generated = '# Root\n\n- ○ A\n';
    const doc = model.parseDocument(generated).document;
    const opened = edit.applyCommand(doc, {
      type: 'setTaskPanel',
      open: true,
      hideCompleted: false,
    });
    expect(opened.document.source).toBe(
      '---\nmarkmap:\n  tasks:\n    open: true\n---\n\n# Root\n\n- ○ A\n',
    );
    const closed = edit.applyCommand(opened.document, {
      type: 'setTaskPanel',
      open: false,
      hideCompleted: false,
    });
    expect(closed.document.source).toBe(generated);

    const brokenSource = '---\nfoo: : bar\n  [invalid\n---\n# Root\n';
    const broken = model.parseDocument(brokenSource).document;
    expect(() =>
      edit.applyCommand(broken, { type: 'setTaskPanel', open: true, hideCompleted: false }),
    ).toThrow(edit.EditError);
    expect(broken.source).toBe(brokenSource);
  });
});

describe('R-22 layout and task state', () => {
  test('[R-22] preserves task weights and panel keys across a layout switch', () => {
    const source =
      '---\nmarkmap:\n  layout: two-sided\n  tasks:\n    open: true\n    hideCompleted: true\n---\n\n# Root\n\n- ○ A <!-- ^a,500000 -->\n';
    const doc = model.parseDocument(source).document;
    const switched = edit.applyCommand(doc, { type: 'setLayout', layout: 'tree' });
    expect(switched.document.source).toBe(
      '---\nmarkmap:\n  layout: tree\n  tasks:\n    open: true\n    hideCompleted: true\n---\n\n# Root\n\n- ○ A <!-- ^a,500000 -->\n',
    );
    expect(model.taskEntries(switched.document)[0]?.weight).toBe(500000);
    expect(
      model.readTaskPanelState(model.parseDocument(switched.document.source).frontmatter),
    ).toEqual({
      open: true,
      hideCompleted: true,
    });
  });
});
