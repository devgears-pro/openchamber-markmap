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

const nodeAtOrder = (doc: Document, index: number): EditNode => {
  const id = doc.order[index];
  const node = id === undefined ? undefined : doc.nodes.get(id);
  if (node === undefined) throw new Error(`No node at order ${index}`);
  return node;
};

const codes = (doc: Document): string[] =>
  model.validateConventions(doc).map((issue) => issue.code);

const graphBlocks = (source: string): number =>
  source.match(/<!--\s*markmap:\s*graph\b/g)?.length ?? 0;

const random = (): number => 0;

const DOC = `# Root

- Group
  - A <!-- ^a -->
  - B <!-- ^b -->
- Target

<!-- markmap: graph
edges:
  - from: a
    to: b
    label: depends
groups:
  - roots: [a]
    label: Delivery
-->
`;

describe('R-34 identity markers', () => {
  test('[R-34] parses a trailing marker as a node identity', () => {
    const source = `# Root\n\n- A <!-- ^a -->\n\n<!-- markmap: graph\nedges:\n  - from: a\n    to: root\n-->\n`;
    const doc = model.parseDocument(source).document;
    const node = find(doc, 'A');
    expect(node.identity?.id).toBe('a');
    expect(node.identity?.range).not.toBeNull();
    expect(model.labelText(doc, node)).toBe('A');
    expect(doc.nodes.get(doc.root)?.identity?.id).toBe('root');
    expect(doc.nodes.get(doc.root)?.identity?.range).toBeNull();
    expect(model.validateConventions(doc)).toEqual([]);
  });

  test('[R-34] gives a title or synthetic root the implicit root identity', () => {
    for (const source of ['---\ntitle: Root\n---\n\n- A\n', '- A\n']) {
      const doc = model.parseDocument(source).document;
      expect(doc.nodes.get(doc.root)?.identity).toEqual({
        id: 'root',
        range: null,
        weight: null,
      });
      expect(model.validateConventions(doc)).toEqual([]);
    }
  });

  test('[R-34] accepts the marker without spaces and with trailing spaces', () => {
    const source = `# Root\n\n- A<!--^A9-->   \r\n\r\n<!-- markmap: graph\r\nedges:\r\n  - from: A9\r\n    to: root\r\n-->\r\n`;
    const doc = model.parseDocument(source).document;
    expect(find(doc, 'A').identity?.id).toBe('A9');
    expect(model.validateConventions(doc)).toEqual([]);
  });

  test('[R-34] rejects a marker that spans more than one line', () => {
    const doc = model.parseDocument('# Root\n\n- A <!-- ^a\n -->\n').document;
    expect(find(doc, 'A').identity).toBeNull();
    expect(
      model
        .validateConventions(doc)
        .map((issue) => issue.message)
        .join(' '),
    ).toMatch(/one line/i);
  });

  test('[R-34] rejects a marker that is not the final token', () => {
    const source = `# Root\n\n- A <!-- ^a --> more\n\n<!-- markmap: graph\nedges:\n  - from: a\n    to: root\n-->\n`;
    const doc = model.parseDocument(source).document;
    expect(nodeAtOrder(doc, 1).identity).toBeNull();
    expect(codes(doc)).toContain('E_IDENTITY');
  });

  test('[R-34] rejects two markers on one line', () => {
    const source = `# Root\n\n- A <!-- ^a --> <!-- ^b -->\n\n<!-- markmap: graph\nedges:\n  - from: a\n    to: root\n-->\n`;
    const doc = model.parseDocument(source).document;
    expect(nodeAtOrder(doc, 1).identity).toBeNull();
    expect(
      model
        .validateConventions(doc)
        .map((issue) => issue.message)
        .join(' '),
    ).toMatch(/one marker/i);
  });

  test('[R-34] rejects a standalone marker', () => {
    const source = `# Root\n\n<!-- ^a -->\n\n- A\n`;
    const doc = model.parseDocument(source).document;
    expect(codes(doc)).toContain('E_IDENTITY');
    expect(doc.identities.has('a')).toBe(false);
  });

  test('[R-34] rejects a marker in a note fence and frontmatter', () => {
    const fence = model.parseDocument(
      `# Root\n\n- A\n\n  \`\`\`\n  <!-- ^a -->\n  \`\`\`\n`,
    ).document;
    expect(codes(fence)).toContain('E_IDENTITY');
    const frontmatter = model.parseDocument(
      `---\ntitle: "<!-- ^a -->"\n---\n\n# Root\n\n- A\n`,
    ).document;
    expect(codes(frontmatter)).toContain('E_IDENTITY');
  });

  test('[R-34] rejects a marker on the source-heading root', () => {
    const source = `# Root <!-- ^a -->\n\n- A\n\n<!-- markmap: graph\nedges:\n  - from: a\n    to: root\n-->\n`;
    const doc = model.parseDocument(source).document;
    expect(doc.nodes.get(doc.root)?.identity).toEqual({
      id: 'root',
      range: null,
      weight: null,
    });
    expect(codes(doc)).toContain('E_IDENTITY');
  });

  test('[R-34] rejects malformed and duplicate identities', () => {
    for (const marker of ['<!-- ^abcd -->', '<!-- ^a-b -->', '<!-- ^ -->']) {
      const doc = model.parseDocument(`# Root\n\n- A ${marker}\n`).document;
      expect(find(doc, 'A').identity).toBeNull();
      expect(codes(doc)).toContain('E_IDENTITY');
    }
    const duplicate = model.parseDocument(
      `# Root\n\n- A <!-- ^a -->\n- B <!-- ^a -->\n\n<!-- markmap: graph\nedges:\n  - from: a\n    to: root\n-->\n`,
    ).document;
    expect(codes(duplicate)).toContain('E_IDENTITY');
  });

  test('[R-34] treats the id colon form as a comparison candidate only', () => {
    const source = `# Root\n\n- A <!-- id:a -->\n\n<!-- markmap: graph\nedges:\n  - from: a\n    to: root\n-->\n`;
    const doc = model.parseDocument(source).document;
    expect(find(doc, 'A').identity).toBeNull();
    expect(doc.identities.has('a')).toBe(false);
    expect(codes(doc)).toContain('E_GRAPH');
  });

  test('[R-34] rejects an identity that no edge or group references', () => {
    const doc = model.parseDocument(`# Root\n\n- A <!-- ^a -->\n- B\n`).document;
    expect(codes(doc)).toContain('E_IDENTITY');
  });

  test('[R-34] parses and validates task weight markers', () => {
    const source = '# Root\n\n- ○ First <!-- ^a,250 -->\n- ✅ Done <!-- ^b,9007199254740991 -->\n';
    const doc = model.parseDocument(source).document;
    expect(find(doc, '○ First').identity).toMatchObject({ id: 'a', weight: 250 });
    expect(find(doc, '✅ Done').identity).toMatchObject({
      id: 'b',
      weight: 9_007_199_254_740_991,
    });
    expect(model.validateConventions(doc)).toEqual([]);
    expect(doc.source).toBe(source);

    for (const payload of ['a,0', 'a,01', 'a,-1', 'a,abc', 'a,9007199254740992']) {
      const invalidSource = `# Root\n\n- ○ Task <!-- ^${payload} -->\n`;
      const invalid = model.parseDocument(invalidSource).document;
      expect(find(invalid, '○ Task').identity).toBeNull();
      expect(codes(invalid)).toContain('E_IDENTITY');
      expect(invalid.source).toBe(invalidSource);
    }
  });

  test('[R-34] rejects weights on the root or a non-task node and allows weighted task markers', () => {
    const root = model.parseDocument('# Root <!-- ^r,10 -->\n').document;
    expect(codes(root)).toContain('E_IDENTITY');
    const nonTaskSource = '# Root\n\n- Note <!-- ^n,10 -->\n';
    const nonTask = model.parseDocument(nonTaskSource).document;
    expect(find(nonTask, 'Note').identity).toMatchObject({ id: 'n', weight: null });
    expect(codes(nonTask)).toContain('E_IDENTITY');
    expect(nonTask.source).toBe(nonTaskSource);

    const weighted = model.parseDocument('# Root\n\n- ○ Task <!-- ^t,500 -->\n').document;
    expect(model.validateConventions(weighted)).toEqual([]);
  });

  test('[R-34] drops weights on copy and paste while keeping referenced identities', () => {
    const source = `# Root\n\n- Group\n  - ○ A <!-- ^a,500 -->\n  - ○ B <!-- ^b,250 -->\n\n<!-- markmap: graph\nedges:\n  - from: a\n    to: b\n-->\n`;
    const doc = model.parseDocument(source).document;
    const copied = edit.copyBlock(doc, find(doc, 'Group').id, { random });
    expect(copied).not.toBeNull();
    if (copied === null) throw new Error('No copied block');
    expect(copied).not.toContain(',500');
    expect(copied).not.toContain(',250');
    const fragment = model.parseDocument(copied).document;
    expect(model.taskEntries(fragment).every((entry) => entry.weight === null)).toBe(true);
    expect(model.validateConventions(fragment)).toEqual([]);

    const target = model.parseDocument('# Root\n\n- Target\n').document;
    const pasted = edit.applyCommand(target, {
      type: 'insertBlock',
      node: find(target, 'Target').id,
      text: '- ○ P <!-- ^p,500 -->\n\n<!-- markmap: graph\nedges:\n  - from: p\n    to: root\n-->',
    });
    expect(pasted.document.source).not.toContain(',500');
    expect(model.taskEntries(pasted.document).every((entry) => entry.weight === null)).toBe(true);
    expect(model.validateConventions(pasted.document)).toEqual([]);
  });

  test('[R-34] preserves weighted unreferenced markers on cleanup and removes deleted subtrees', () => {
    const source = `# Root\n\n- ○ Keep <!-- ^k,300 -->\n- ○ Ref <!-- ^r,200 -->\n- Item <!-- ^i -->\n- ○ Grouped <!-- ^g,100 -->\n\n<!-- markmap: graph\nedges:\n  - from: r\n    to: root\n  - from: i\n    to: root\ngroups:\n  - roots: [g]\n    label: G\n-->\n`;
    const doc = model.parseDocument(source).document;
    const afterEdge = edit.applyCommand(doc, { type: 'deleteEdge', from: 'r', to: 'root' });
    expect(find(afterEdge.document, '○ Ref').identity).toMatchObject({ id: 'r', weight: 200 });
    const afterGroup = edit.applyCommand(afterEdge.document, {
      type: 'deleteGroup',
      groupIndex: 0,
    });
    expect(find(afterGroup.document, '○ Grouped').identity).toMatchObject({
      id: 'g',
      weight: 100,
    });
    expect(find(afterGroup.document, '○ Keep').identity).toMatchObject({
      id: 'k',
      weight: 300,
    });
    expect(model.validateConventions(afterGroup.document)).toEqual([]);

    const subtree = model.parseDocument(
      `# Root\n\n- Parent\n  - ○ Child <!-- ^c,400 -->\n- Other\n\n<!-- markmap: graph\nedges:\n  - from: c\n    to: root\n-->\n`,
    ).document;
    const deleted = edit.applyCommand(subtree, {
      type: 'delete',
      node: find(subtree, 'Parent').id,
    });
    expect(deleted.document.source).toBe('# Root\n\n- Other\n');
    expect(deleted.document.graph.edges).toHaveLength(0);
  });
});

describe('R-34 graph metadata', () => {
  test('[R-34] parses edges, groups, identities, and leaves no note', () => {
    const parsed = model.parseDocument(DOC);
    const doc = parsed.document;
    expect(doc.graph.edges).toEqual([{ from: 'a', to: 'b', label: 'depends' }]);
    expect(doc.graph.groups).toEqual([{ roots: ['a'], label: 'Delivery' }]);
    expect(doc.identities.get('a')).toBe(find(doc, 'A').id);
    expect(graphBlocks(doc.source)).toBe(1);
    expect(parsed.tree.notes).toHaveLength(0);
    for (const id of doc.order) expect(doc.nodes.get(id)?.notes).toEqual([]);
    expect(model.validateConventions(doc)).toEqual([]);
  });

  test('[R-34] rejects duplicate and misplaced graph blocks', () => {
    const block = `<!-- markmap: graph\nedges:\n  - from: a\n    to: root\n-->\n`;
    const duplicate = model.parseDocument(
      `# Root\n\n- A <!-- ^a -->\n\n${block}\n${block}`,
    ).document;
    expect(codes(duplicate)).toContain('E_GRAPH');
    const fenced = model.parseDocument(
      `# Root\n\n- A <!-- ^a -->\n\n\`\`\`\n${block}\`\`\`\n`,
    ).document;
    expect(codes(fenced)).toContain('E_GRAPH');
    const nested = model.parseDocument(`# Root\n\n- A\n  ${block}`).document;
    expect(codes(nested)).toContain('E_GRAPH');
  });

  test('[R-34] reports malformed YAML without throwing or becoming a note', () => {
    const doc = model.parseDocument(
      `# Root\n\n- A <!-- ^a -->\n\n<!-- markmap: graph\nedges: [\n-->\n`,
    ).document;
    expect(codes(doc)).toContain('E_GRAPH');
    expect(doc.graph.edges).toEqual([]);
    expect(doc.nodes.get(doc.root)?.notes).toEqual([]);
  });

  test('[R-34] rejects dangling edges, empty groups, and repeated roots', () => {
    const dangling = model.parseDocument(
      `# Root\n\n- A <!-- ^a -->\n\n<!-- markmap: graph\nedges:\n  - from: a\n    to: z\n-->\n`,
    ).document;
    expect(codes(dangling)).toContain('E_GRAPH');
    const empty = model.parseDocument(
      `# Root\n\n- A <!-- ^a -->\n\n<!-- markmap: graph\nedges:\n  - from: a\n    to: root\ngroups:\n  - roots: []\n-->\n`,
    ).document;
    expect(codes(empty)).toContain('E_GRAPH');
    const repeated = model.parseDocument(
      `# Root\n\n- A <!-- ^a -->\n\n<!-- markmap: graph\nedges:\n  - from: a\n    to: root\ngroups:\n  - roots: [a, a]\n-->\n`,
    ).document;
    expect(codes(repeated)).toContain('E_GRAPH');
    const across = model.parseDocument(
      `# Root\n\n- A <!-- ^a -->\n\n<!-- markmap: graph\nedges:\n  - from: a\n    to: root\ngroups:\n  - roots: [a]\n  - roots: [a]\n-->\n`,
    ).document;
    expect(codes(across)).toContain('E_GRAPH');
  });

  test('[R-34] rejects self-loop edges', () => {
    const doc = model.parseDocument(
      `# Root\n\n- A <!-- ^a -->\n\n<!-- markmap: graph\nedges:\n  - from: a\n    to: a\n-->\n`,
    ).document;
    expect(codes(doc)).toContain('E_GRAPH');
    expect(
      model
        .validateConventions(doc)
        .map((issue) => issue.message)
        .join(' '),
    ).toMatch(/itself/i);
  });

  test('[R-34] rejects duplicate edges', () => {
    const doc = model.parseDocument(
      `# Root\n\n- A <!-- ^a -->\n- B <!-- ^b -->\n\n<!-- markmap: graph\nedges:\n  - from: a\n    to: b\n  - from: a\n    to: b\n-->\n`,
    ).document;
    expect(codes(doc)).toContain('E_GRAPH');
    expect(
      model
        .validateConventions(doc)
        .map((issue) => issue.message)
        .join(' '),
    ).toMatch(/duplicate/i);
  });

  test('[R-34] rejects overlapping group subtrees', () => {
    const doc = model.parseDocument(
      `# Root\n\n- A <!-- ^a -->\n  - B <!-- ^b -->\n\n<!-- markmap: graph\nedges:\n  - from: a\n    to: root\ngroups:\n  - roots: [a]\n  - roots: [b]\n-->\n`,
    ).document;
    expect(
      model
        .validateConventions(doc)
        .map((issue) => issue.message)
        .join(' '),
    ).toMatch(/overlap/i);
  });

  test('[R-34] rejects unsafe HTML delimiters and unknown fields', () => {
    const unsafe = model.parseDocument(
      `# Root\n\n- A <!-- ^a -->\n\n<!-- markmap: graph\nedges:\n  - from: a\n    to: root\n    label: "x --> y"\n-->\n`,
    ).document;
    expect(codes(unsafe)).toContain('E_GRAPH');
    const unknown = model.parseDocument(
      `# Root\n\n- A <!-- ^a -->\n\n<!-- markmap: graph\nedges:\n  - from: a\n    to: root\nstyle: bold\n-->\n`,
    ).document;
    expect(codes(unknown)).toContain('E_GRAPH');
  });

  test('[R-34] keeps the document bytes through parse and save', () => {
    expect(model.parseDocument(DOC).document.source).toBe(DOC);
    const crlf = DOC.replace(/\n/g, '\r\n');
    expect(model.parseDocument(crlf).document.source).toBe(crlf);
    const bom = `\uFEFF${DOC}`;
    expect(model.parseDocument(bom).document.source).toBe(bom);
  });
});

describe('R-34 edits keep graph references', () => {
  test('[R-34] keeps a marker through rename, reorder, and move', () => {
    const doc = model.parseDocument(DOC).document;
    const renamed = edit.applyCommand(doc, {
      type: 'setLabel',
      node: find(doc, 'A').id,
      text: 'A2',
    });
    expect(renamed.document.source).toContain('A2 <!-- ^a -->');
    expect(model.validateConventions(renamed.document)).toEqual([]);

    const moved = edit.applyCommand(doc, {
      type: 'move',
      node: find(doc, 'A').id,
      parent: find(doc, 'Group').id,
      index: 1,
    });
    expect(moved.document.source.indexOf('B <!-- ^b -->')).toBeLessThan(
      moved.document.source.indexOf('A <!-- ^a -->'),
    );
    expect(model.validateConventions(moved.document)).toEqual([]);
  });

  test('[R-34] delete removes affected edges, groups, and unused markers', () => {
    const doc = model.parseDocument(DOC).document;
    const deleted = edit.applyCommand(doc, { type: 'delete', node: find(doc, 'A').id });
    expect(deleted.document.source).toBe('# Root\n\n- Group\n  - B\n- Target\n');
    expect(graphBlocks(deleted.document.source)).toBe(0);
    expect(model.validateConventions(deleted.document)).toEqual([]);
  });

  test('[R-34] delete keeps a group that still has a root', () => {
    const doc = model.parseDocument(DOC).document;
    const withoutB = edit.applyCommand(doc, { type: 'delete', node: find(doc, 'B').id });
    expect(withoutB.document.graph.edges).toEqual([]);
    expect(withoutB.document.graph.groups).toEqual([{ roots: ['a'], label: 'Delivery' }]);
    expect(find(withoutB.document, 'A').identity?.id).toBe('a');
    expect(model.validateConventions(withoutB.document)).toEqual([]);
    const withoutA = edit.applyCommand(withoutB.document, {
      type: 'delete',
      node: find(withoutB.document, 'A').id,
    });
    expect(graphBlocks(withoutA.document.source)).toBe(0);
    expect(model.validateConventions(withoutA.document)).toEqual([]);
  });

  test('[R-34] delete survives a graph block inside the deleted section', () => {
    const source = `# Root\n\n## A <!-- ^a -->\n\n<!-- markmap: graph\nedges:\n  - from: a\n    to: root\n-->\n`;
    const doc = model.parseDocument(source).document;
    const result = edit.applyCommand(doc, { type: 'delete', node: find(doc, 'A').id });
    expect(result.document.source).toBe('# Root\n\n');
    expect(model.validateConventions(result.document)).toEqual([]);
  });

  test('[R-34] rejects a pasted marker without graph metadata', () => {
    const doc = model.parseDocument('# Root\n\n- A\n').document;
    const before = doc.source;
    expect(() =>
      edit.applyCommand(doc, {
        type: 'insertBlock',
        node: find(doc, 'A').id,
        text: '- P <!-- ^p -->',
      }),
    ).toThrow(edit.EditError);
    expect(doc.source).toBe(before);
  });

  test('[R-34] preserves existing convention issues through offset-shifting edits', () => {
    const doc = model.parseDocument(
      `# Root\n\n- DeleteMe <!-- ^d -->\n- Target <!-- ^t -->\n- Bad <!-- ^x --> <!-- ^y -->\n\n<!-- markmap: graph\nedges:\n  - from: d\n    to: t\n-->\n`,
    ).document;
    const deleted = edit.applyCommand(doc, { type: 'delete', node: find(doc, 'DeleteMe').id });
    expect(deleted.document.source).not.toContain('DeleteMe');
    expect(codes(deleted.document)).toContain('E_IDENTITY');

    const pasteTarget = model.parseDocument(
      `# Root\n\n- Target\n- Bad <!-- ^x --> <!-- ^y -->\n`,
    ).document;
    const pasted = edit.applyCommand(pasteTarget, {
      type: 'insertBlock',
      node: find(pasteTarget, 'Target').id,
      text: '- P <!-- ^p -->\n\n<!-- markmap: graph\nedges:\n  - from: p\n    to: root\n-->',
    });
    expect(pasted.document.graph.edges).toHaveLength(1);
    expect(codes(pasted.document)).toContain('E_IDENTITY');
  });

  test('[R-34] copy mints only referenced identities and merges the graph on paste', () => {
    const doc = model.parseDocument(DOC).document;
    const copied = edit.copyBlock(doc, find(doc, 'Group').id, { random });
    expect(copied).not.toBeNull();
    if (copied === null) throw new Error('No copied block');
    expect(graphBlocks(copied)).toBe(1);
    expect(copied).not.toContain('<!-- ^a -->');
    expect(copied).not.toContain('<!-- ^b -->');
    const fragment = model.parseDocument(copied).document;
    expect(fragment.graph.edges).toHaveLength(1);
    expect(fragment.graph.groups).toHaveLength(1);
    expect(model.validateConventions(fragment)).toEqual([]);

    const pasted = edit.applyCommand(doc, {
      type: 'insertBlock',
      node: find(doc, 'Target').id,
      text: copied,
    });
    expect(graphBlocks(pasted.document.source)).toBe(1);
    expect(pasted.document.graph.edges).toHaveLength(2);
    expect(pasted.document.graph.groups).toHaveLength(2);
    expect(model.validateConventions(pasted.document)).toEqual([]);
  });

  test('[R-34] copy omits an edge to a node outside the subtree', () => {
    const source = `# Root\n\n- Group\n  - A <!-- ^a -->\n- B <!-- ^b -->\n\n<!-- markmap: graph\nedges:\n  - from: a\n    to: b\n-->\n`;
    const doc = model.parseDocument(source).document;
    const copied = edit.copyBlock(doc, find(doc, 'Group').id, { random });
    expect(copied).toBe('- Group\n  - A');
    const pasted = edit.applyCommand(doc, {
      type: 'insertBlock',
      node: find(doc, 'B').id,
      text: copied ?? '',
    });
    expect(pasted.document.graph.edges).toEqual(doc.graph.edges);
    expect(pasted.document.graph.groups).toEqual(doc.graph.groups);
    expect(model.validateConventions(pasted.document)).toEqual([]);
  });

  test('[R-34] copy omits a partially copied group', () => {
    const source = `# Root\n\n- Group\n  - A <!-- ^a -->\n- Outside <!-- ^o -->\n\n<!-- markmap: graph\nedges:\n  - from: a\n    to: o\ngroups:\n  - roots: [a, o]\n-->\n`;
    const doc = model.parseDocument(source).document;
    const copied = edit.copyBlock(doc, find(doc, 'Group').id, { random });
    expect(copied).toBe('- Group\n  - A');
    expect(model.parseDocument(copied ?? '').document.graph.edges).toEqual([]);
  });

  test('[R-34] subtree copy omits every edge and group that references root', () => {
    const source = `# Root\n\n- Group\n  - A <!-- ^a -->\n\n<!-- markmap: graph\nedges:\n  - from: a\n    to: root\ngroups:\n  - roots: [a, root]\n-->\n`;
    const doc = model.parseDocument(source).document;
    const copied = edit.copyBlock(doc, find(doc, 'Group').id, { random });
    expect(copied).toBe('- Group\n  - A');
    expect(graphBlocks(copied ?? '')).toBe(0);
  });

  test('[R-34] whole root copy keeps the original graph block exactly once', () => {
    const heading = `# Root\n\n- Group\n  - A <!-- ^a -->\n\n<!-- markmap: graph\nedges:\n  - from: a\n    to: root\n-->\n`;
    const title = `---\ntitle: Root\n---\n\n- Group\n  - A <!-- ^a -->\n\n<!-- markmap: graph\nedges:\n  - from: a\n    to: root\n-->\n`;
    for (const source of [heading, title]) {
      const doc = model.parseDocument(source).document;
      const copied = edit.copyBlock(doc, doc.root, { random });
      expect(copied).not.toBeNull();
      if (copied === null) throw new Error('No copied block');
      expect(graphBlocks(copied)).toBe(1);
      expect(copied).toContain('from: a');
      expect(copied).toContain('to: root');
      expect(copied).toContain('<!-- ^a -->');
    }
  });

  test('[R-34] copy never duplicates the document graph block', () => {
    const doc = model.parseDocument(DOC).document;
    const copied = edit.copyBlock(doc, doc.root, { random });
    expect(copied).not.toBeNull();
    if (copied === null) throw new Error('No copied block');
    expect(graphBlocks(copied)).toBe(1);
    expect(copied).toContain('edges:');
    expect(model.validateConventions(model.parseDocument(copied).document)).toEqual([]);
  });
});

describe('R-34 identity generation', () => {
  test('[R-34] mintIdentity is deterministic with injected randomness', () => {
    const first = model.mintIdentity(new Set(['0', '1']), () => 0);
    const second = model.mintIdentity(new Set(['0', '1']), () => 0);
    expect(first).toBe('2');
    expect(second).toBe(first);
    expect(first).toMatch(/^[A-Za-z0-9]{1,3}$/);
  });

  test('[R-34] mintIdentity grows the id and refuses when the space is exhausted', () => {
    const alphabet = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
    const one = new Set(alphabet.split(''));
    expect(model.mintIdentity(one, () => 0)).toHaveLength(2);
    const all = new Set<string>();
    for (const first of alphabet) all.add(first);
    for (const first of alphabet) for (const second of alphabet) all.add(first + second);
    for (const first of alphabet)
      for (const second of alphabet) for (const third of alphabet) all.add(first + second + third);
    expect(model.mintIdentity(all, () => 0)).toBeNull();
  });
});

describe('R-36 group boundaries', () => {
  test('[R-36] creates group boundary for single subtree and contiguous siblings', () => {
    const doc = model.parseDocument('# Root\n\n- A\n- B\n- C\n').document;
    const b = find(doc, 'B');
    const c = find(doc, 'C');
    const result = edit.applyCommand(doc, {
      type: 'createGroup',
      nodes: [b.id, c.id],
      label: 'Team',
      random,
    });
    expect(result.document.graph.groups).toHaveLength(1);
    expect(result.document.graph.groups[0]?.label).toBe('Team');
    const bId = find(result.document, 'B').identity?.id;
    const cId = find(result.document, 'C').identity?.id;
    expect(result.document.graph.groups[0]?.roots).toEqual([bId, cId]);
    expect(model.validateConventions(result.document)).toEqual([]);
  });

  test('[R-36] rejects overlapping group subtrees and non-contiguous siblings', () => {
    const doc = model.parseDocument(
      '# Root\n\n- P\n  - A <!-- ^a -->\n- S1\n- Mid\n- S2\n\n<!-- markmap: graph\ngroups:\n  - roots: [a]\n-->\n',
    ).document;
    const p = find(doc, 'P');
    expect(() =>
      edit.applyCommand(doc, {
        type: 'createGroup',
        nodes: [p.id],
      }),
    ).toThrow();

    const s1 = find(doc, 'S1');
    const s2 = find(doc, 'S2');
    expect(() =>
      edit.applyCommand(doc, {
        type: 'createGroup',
        nodes: [s1.id, s2.id],
      }),
    ).toThrow();
  });

  test('[R-36] deletes group boundary and prunes unreferenced markers', () => {
    const doc = model.parseDocument(
      '# Root\n\n- A <!-- ^a -->\n\n<!-- markmap: graph\ngroups:\n  - roots: [a]\n    label: G\n-->\n',
    ).document;
    const result = edit.applyCommand(doc, {
      type: 'deleteGroup',
      groupIndex: 0,
    });
    expect(result.document.graph.groups).toHaveLength(0);
    expect(result.document.graph.block).toBeNull();
    expect(find(result.document, 'A').identity).toBeNull();
    expect(result.document.source).toBe('# Root\n\n- A\n');
  });

  test('[R-36] updates group label in graph metadata', () => {
    const doc = model.parseDocument(
      '# Root\n\n- A <!-- ^a -->\n\n<!-- markmap: graph\ngroups:\n  - roots: [a]\n    label: Old\n-->\n',
    ).document;
    const result = edit.applyCommand(doc, {
      type: 'setGroupLabel',
      groupIndex: 0,
      text: 'New Label',
    });
    expect(result.document.graph.groups[0]?.label).toBe('New Label');
    expect(model.validateConventions(result.document)).toEqual([]);
  });
});
