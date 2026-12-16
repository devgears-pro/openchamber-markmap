import { HEADING_MARKER, LIST_MARKER, TASK_WEIGHT_GAP, contentIndent, contentNodeCount, firstLine, isTaskNode, labelText, lineEnd, lineStart, mintIdentity, newConventionIssues, nodeAtOffset, normalizeNoteText, noteText, notesText, orderedTaskEntries, parseDocument, readTaskPanelState, serializeGraphBlock, taskEntries, validateDocument } from "@markmap/model";
import { isAlias, isMap, isScalar, isSeq, parseDocument as parseDocument$1, visit } from "yaml";
// src/errors.ts
var EditError = class extends Error {
	code;
	nodeId;
	constructor(code, message, nodeId) {
		super(message);
		this.name = "EditError";
		this.code = code;
		if (nodeId) this.nodeId = nodeId;
	}
};
// src/splice.ts
function applySplices(source, splices) {
	const indexed = splices.map((splice, index) => ({
		...splice,
		index
	})).toSorted((a, b) => a.from - b.from || a.to - b.to);
	const starts = Array.from({ length: splices.length }, () => 0);
	let text = "";
	let last = 0;
	for (const splice of indexed) {
		if (splice.from < last || splice.to < splice.from || splice.to > source.length) throw new EditError("E_SPLICE", "Splices overlap or fall outside the source");
		text += source.slice(last, splice.from);
		starts[splice.index] = text.length;
		text += splice.insert;
		last = splice.to;
	}
	text += source.slice(last);
	return {
		text,
		starts
	};
}
function mapOffset(splices, offset) {
	let delta = 0;
	for (const splice of splices.toSorted((a, b) => a.from - b.from || a.to - b.to)) if (offset >= splice.to) delta += splice.insert.length - (splice.to - splice.from);
	else if (offset > splice.from) return splice.from + delta + splice.insert.length;
	else break;
	return offset + delta;
}
// src/graph.ts
function copyBlock(doc, nodeId, options) {
	const node = doc.nodes.get(nodeId);
	if (!node) return null;
	const ending = doc.source.includes("\r\n") ? "\r\n" : "\n";
	const slice = copySlice(doc, node, options.title ?? "");
	if (slice === null) return null;
	if (nodeId === doc.root) return copyStandalone(doc, slice, ending);
	const subtree = subtreeIds(doc, nodeId);
	const plan = copyPlan(doc, subtree, options.random);
	const text = slice.start === slice.end ? "" : doc.source.slice(slice.start, slice.end);
	const splices = [];
	const graph = doc.graph.block;
	let graphRemoved = false;
	if (graph !== null) {
		const from = Math.max(graph.start, slice.start);
		const to = Math.min(graph.end, slice.end);
		if (from < to) {
			splices.push({
				from: from - slice.start,
				to: to - slice.start,
				insert: ""
			});
			graphRemoved = true;
		}
	}
	for (const id of doc.order) {
		if (!subtree.has(id)) continue;
		const identity = doc.nodes.get(id)?.identity;
		if (!identity || identity.range === null) continue;
		const from = identity.range.start - slice.start;
		const to = identity.range.end - slice.start;
		const mapped = plan.mapping.get(identity.id);
		if (mapped !== void 0) splices.push({
			from,
			to,
			insert: `<!-- ^${mapped} -->`
		});
		else {
			let start = from;
			while (start > 0) {
				const char = text[start - 1];
				if (char !== " " && char !== "	") break;
				start -= 1;
			}
			splices.push({
				from: start,
				to,
				insert: ""
			});
		}
	}
	let body = applySplices(text, splices).text;
	if (graphRemoved) body = body.replace(/(?:\r?\n[ \t]*)+$/u, "");
	let result = slice.prefix ? body ? `${slice.prefix}${ending}${ending}${body}` : slice.prefix : body;
	const graphText = serializeGraphBlock(plan, ending);
	if (graphText) {
		const separator = result.endsWith(ending) ? ending : ending + ending;
		result = `${result}${separator}${graphText}`;
	}
	return result;
}
function copyStandalone(doc, slice, ending) {
	const raw = slice.start === slice.end ? "" : doc.source.slice(slice.start, slice.end);
	const referenced = /* @__PURE__ */ new Set();
	for (const edge of doc.graph.edges) {
		referenced.add(edge.from);
		referenced.add(edge.to);
	}
	for (const group of doc.graph.groups) for (const root of group.roots) referenced.add(root);
	const splices = [];
	for (const id of doc.order) {
		const identity = doc.nodes.get(id)?.identity;
		if (!identity || identity.range === null) continue;
		if (identity.range.start < slice.start || identity.range.end > slice.end) continue;
		const from = identity.range.start - slice.start;
		const to = identity.range.end - slice.start;
		if (referenced.has(identity.id)) splices.push({
			from,
			to,
			insert: `<!-- ^${identity.id} -->`
		});
		else {
			let start = from;
			while (start > 0) {
				const char = raw[start - 1];
				if (char !== " " && char !== "	") break;
				start -= 1;
			}
			splices.push({
				from: start,
				to,
				insert: ""
			});
		}
	}
	const text = applySplices(raw, splices).text;
	let result = slice.prefix ? text ? `${slice.prefix}${ending}${ending}${text}` : slice.prefix : text;
	const graph = doc.graph.block;
	if (graph === null) return result;
	if (graph.start >= slice.start && graph.end <= slice.end) return result;
	const block = doc.source.slice(graph.start, graph.end);
	const separator = result.endsWith(ending) ? ending : ending + ending;
	result = `${result}${separator}${block}`;
	return result;
}
function copySlice(doc, node, rawTitle) {
	if (node.block) {
		let start = node.block.start;
		if (node.id === doc.root) {
			const before = node.notes.filter((note) => note.range.end <= (node.block?.start ?? 0));
			if (before.length > 0) start = Math.min(...before.map((note) => note.range.start));
		}
		return {
			start,
			end: node.block.end,
			prefix: ""
		};
	}
	if (node.id !== doc.root) return null;
	const ranges = node.notes.map((note) => note.range);
	for (const id of node.children) {
		const child = doc.nodes.get(id);
		if (child?.block) ranges.push(child.block);
	}
	const start = ranges.length ? Math.min(...ranges.map((range) => range.start)) : 0;
	const end = ranges.length ? Math.max(...ranges.map((range) => range.end)) : 0;
	const title = rawTitle.replace(/\s+/gu, " ").trim();
	if (!title && start === end) return null;
	return {
		start,
		end,
		prefix: title ? `# ${title}` : ""
	};
}
function subtreeIds(doc, nodeId) {
	const result = /* @__PURE__ */ new Set();
	const stack = [nodeId];
	while (stack.length > 0) {
		const current = stack.pop();
		if (current === void 0) continue;
		result.add(current);
		const node = doc.nodes.get(current);
		if (node) for (const child of node.children) stack.push(child);
	}
	return result;
}
function readPastedGraph(doc, raw, ending, random) {
	const parsed = parseDocument(raw);
	const block = parsed.document.graph.block;
	if (block === null) {
		if (parsed.document.conventionIssues.some((issue) => issue.code === "E_IDENTITY")) throw new EditError("E_SHAPE", "The pasted text has an identity without graph metadata");
		const splices = [];
		for (const id of parsed.document.order) {
			const identity = parsed.document.nodes.get(id)?.identity;
			if (!identity || identity.range === null) continue;
			let from = identity.range.start;
			while (from > 0) {
				const char = raw[from - 1];
				if (char !== " " && char !== "	") break;
				from -= 1;
			}
			splices.push({
				from,
				to: identity.range.end,
				insert: ""
			});
		}
		return {
			body: applySplices(raw, splices).text,
			edges: [],
			groups: []
		};
	}
	if (parsed.document.conventionIssues.length > 0) throw new EditError("E_SHAPE", "The pasted graph metadata is invalid");
	const refs = /* @__PURE__ */ new Set();
	for (const edge of parsed.document.graph.edges) {
		refs.add(edge.from);
		refs.add(edge.to);
	}
	for (const group of parsed.document.graph.groups) for (const root of group.roots) refs.add(root);
	const taken = new Set(doc.identities.keys());
	const mapping = /* @__PURE__ */ new Map();
	for (const ref of refs) {
		if (ref === "root") continue;
		if (!taken.has(ref)) continue;
		const minted = mintIdentity(taken, random);
		if (minted === null) throw new EditError("E_SHAPE", "No node identity characters remain");
		mapping.set(ref, minted);
		taken.add(minted);
	}
	const splices = [{
		from: block.start,
		to: block.end,
		insert: ""
	}];
	for (const id of parsed.document.order) {
		const identity = parsed.document.nodes.get(id)?.identity;
		if (!identity || identity.range === null) continue;
		const mapped = mapping.get(identity.id);
		if (mapped !== void 0) splices.push({
			from: identity.range.start,
			to: identity.range.end,
			insert: `<!-- ^${mapped} -->`
		});
		else if (refs.has(identity.id)) {
			if (identity.weight !== null) splices.push({
				from: identity.range.start,
				to: identity.range.end,
				insert: `<!-- ^${identity.id} -->`
			});
		} else {
			let from = identity.range.start;
			while (from > 0) {
				const char = raw[from - 1];
				if (char !== " " && char !== "	") break;
				from -= 1;
			}
			splices.push({
				from,
				to: identity.range.end,
				insert: ""
			});
		}
	}
	const body = applySplices(raw, splices).text;
	const ref = (value) => mapping.get(value) ?? value;
	return {
		body,
		edges: parsed.document.graph.edges.map((edge) => ({
			...edge,
			from: ref(edge.from),
			to: ref(edge.to)
		})),
		groups: parsed.document.graph.groups.map((group) => ({
			...group,
			roots: group.roots.map(ref)
		}))
	};
}
function copyPlan(doc, subtree, random) {
	const mapping = /* @__PURE__ */ new Map();
	if (doc.conventionIssues.some((issue) => issue.code === "E_GRAPH")) return {
		mapping,
		edges: [],
		groups: []
	};
	const copied = (ref) => {
		if (ref === "root") return false;
		const id = doc.identities.get(ref);
		return id !== void 0 && subtree.has(id);
	};
	const edges = doc.graph.edges.filter((edge) => copied(edge.from) && copied(edge.to));
	const groups = doc.graph.groups.filter((group) => group.roots.length > 0 && group.roots.every((root) => copied(root)));
	const required = /* @__PURE__ */ new Set();
	for (const edge of edges) {
		required.add(edge.from);
		required.add(edge.to);
	}
	for (const group of groups) for (const root of group.roots) required.add(root);
	const taken = new Set(doc.identities.keys());
	for (const id of doc.order) {
		const identity = doc.nodes.get(id)?.identity;
		if (identity && identity.range !== null) taken.add(identity.id);
	}
	for (const id of doc.order) {
		if (!subtree.has(id)) continue;
		const identity = doc.nodes.get(id)?.identity;
		if (!identity || identity.range === null) continue;
		if (!required.has(identity.id) || mapping.has(identity.id)) continue;
		const minted = mintIdentity(taken, random);
		if (minted === null) throw new EditError("E_SHAPE", "No node identity characters remain");
		mapping.set(identity.id, minted);
		taken.add(minted);
	}
	const mapEdge = (edge) => {
		const from = mapping.get(edge.from);
		const to = mapping.get(edge.to);
		return from === void 0 || to === void 0 ? null : {
			...edge,
			from,
			to
		};
	};
	const mapGroup = (group) => {
		const roots = group.roots.map((root) => mapping.get(root));
		if (roots.some((root) => root === void 0)) return null;
		return {
			...group,
			roots: roots.filter((root) => root !== void 0)
		};
	};
	return {
		mapping,
		edges: edges.flatMap((edge) => {
			const mapped = mapEdge(edge);
			return mapped === null ? [] : [mapped];
		}),
		groups: groups.flatMap((group) => {
			const mapped = mapGroup(group);
			return mapped === null ? [] : [mapped];
		})
	};
}
function removeGraphNodes(doc, removed) {
	if (doc.conventionIssues.some((issue) => issue.code === "E_GRAPH")) return {
		graph: doc.graph,
		drop: [],
		changed: false
	};
	const removedIds = /* @__PURE__ */ new Set();
	for (const id of removed) {
		const identity = doc.nodes.get(id)?.identity;
		if (identity && identity.range !== null) removedIds.add(identity.id);
	}
	const edges = doc.graph.edges.filter((edge) => !removedIds.has(edge.from) && !removedIds.has(edge.to));
	const groups = doc.graph.groups.flatMap((group) => {
		const roots = group.roots.filter((root) => !removedIds.has(root));
		return roots.length === 0 ? [] : [{
			...group,
			roots
		}];
	});
	const referenced = /* @__PURE__ */ new Set();
	for (const edge of edges) {
		referenced.add(edge.from);
		referenced.add(edge.to);
	}
	for (const group of groups) for (const root of group.roots) referenced.add(root);
	const drop = [];
	for (const id of doc.order) {
		if (removed.has(id)) continue;
		const identity = doc.nodes.get(id)?.identity;
		if (!identity || identity.range === null || identity.weight !== null) continue;
		if (!referenced.has(identity.id)) drop.push({
			nodeId: id,
			range: identity.range
		});
	}
	const changed = JSON.stringify(edges) !== JSON.stringify(doc.graph.edges) || JSON.stringify(groups) !== JSON.stringify(doc.graph.groups);
	return {
		graph: {
			edges,
			groups,
			block: doc.graph.block
		},
		drop,
		changed
	};
}
function graphBlockSplices(source, doc, removal, cut) {
	if (!removal.changed) return [];
	const block = doc.graph.block;
	const empty = removal.graph.edges.length === 0 && removal.graph.groups.length === 0;
	const ending = source.includes("\r\n") ? "\r\n" : "\n";
	if (block === null) {
		const append = appendGraphSplice(source, removal.graph, ending);
		return append === null ? [] : [append];
	}
	if (block.start < cut.end && block.end > cut.start) {
		const append = appendGraphSplice(source, removal.graph, ending);
		return append === null ? [] : [append];
	}
	if (empty) return [removeGraphSplice(source, block)];
	if (!source.slice(block.start, block.end).endsWith("\n")) return [{
		from: block.start,
		to: block.end,
		insert: serializeGraphBlock(removal.graph, ending)
	}];
	const trailing = source.slice(block.start, block.end).endsWith("\r\n") ? "\r\n" : "\n";
	return [{
		from: block.start,
		to: block.end,
		insert: `${serializeGraphBlock(removal.graph, ending)}${trailing}`
	}];
}
function markerRemovalSplices(source, removal) {
	return removal.drop.flatMap((entry) => {
		let from = entry.range.start;
		while (from > 0) {
			const char = source[from - 1];
			if (char !== " " && char !== "	") break;
			from -= 1;
		}
		return [{
			from,
			to: entry.range.end,
			insert: ""
		}];
	});
}
function mergeGraphSplice(source, doc, edges, groups, ending) {
	const merged = {
		edges: [...doc.graph.edges, ...edges],
		groups: [...doc.graph.groups, ...groups],
		block: doc.graph.block
	};
	if (doc.conventionIssues.some((issue) => issue.code === "E_GRAPH")) throw new EditError("E_SHAPE", "The document graph metadata is invalid");
	if (doc.graph.block === null) {
		const append = appendGraphSplice(source, merged, ending);
		if (append === null) throw new EditError("E_SHAPE", "The graph metadata is empty");
		return append;
	}
	const original = source.slice(doc.graph.block.start, doc.graph.block.end);
	const trailing = original.endsWith("\r\n") ? "\r\n" : original.endsWith("\n") ? "\n" : "";
	return {
		from: doc.graph.block.start,
		to: doc.graph.block.end,
		insert: `${serializeGraphBlock(merged, ending)}${trailing}`
	};
}
function appendGraphSplice(source, graph, ending) {
	const block = serializeGraphBlock(graph, ending);
	if (!block) return null;
	const insert = `${source.length === 0 ? "" : source.endsWith(ending) ? ending : ending + ending}${block}${ending}`;
	return {
		from: source.length,
		to: source.length,
		insert
	};
}
function removeGraphSplice(source, block) {
	let start = block.start;
	let end = block.end;
	if (source.startsWith("\r\n", end)) end += 2;
	else if (source[end] === "\n") end += 1;
	if (start > 0) {
		const previous = source.lastIndexOf("\n", start - 2);
		const previousStart = previous === -1 ? 0 : previous + 1;
		if (source.slice(previousStart, start).trim() === "") start = previousStart;
	}
	return {
		from: start,
		to: end,
		insert: ""
	};
}
// src/layout.ts
var VALID_LAYOUTS = /* @__PURE__ */ new Set([
	"tree",
	"two-sided",
	"org-chart"
]);
function noopVerify$1() {}
function isRecord(value) {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}
function toRecord(value) {
	if (isRecord(value)) return value;
	return {};
}
function extractYamlContent(raw) {
	let content = raw;
	const openMatch = /^---[ \t]*(?:\r?\n|$)/.exec(content);
	const openLen = openMatch ? openMatch[0].length : 0;
	if (openMatch) content = content.slice(openMatch[0].length);
	const closeMatch = /(?:\r?\n|^)---[ \t]*$/.exec(content);
	if (closeMatch) content = content.slice(0, closeMatch.index);
	return {
		content,
		openLen
	};
}
function validateCandidate(doc, edits, targetLayout) {
	if (edits.length === 0) return;
	let candidate = doc.source;
	const sorted = edits.toSorted((a, b) => b.from - a.from);
	for (const edit of sorted) candidate = candidate.slice(0, edit.from) + edit.insert + candidate.slice(edit.to);
	const bomLen = candidate.startsWith("﻿") ? 1 : 0;
	const withoutBom = candidate.slice(bomLen);
	const openMatch = /^---[ \t]*(?:\r?\n|$)/.exec(withoutBom);
	if (!openMatch) throw new EditError("E_INVALID_COMMAND", "Candidate frontmatter delimiter missing");
	const afterOpen = withoutBom.slice(openMatch[0].length);
	const closeMatch = /(?:\r?\n|^)---[ \t]*(?:\r?\n|$)/.exec(afterOpen);
	if (!closeMatch) throw new EditError("E_INVALID_COMMAND", "Candidate frontmatter closing delimiter missing");
	const candidateYaml = afterOpen.slice(0, closeMatch.index);
	const candidateDoc = parseDocument$1(candidateYaml);
	if (candidateDoc.errors.length > 0 || candidateDoc.warnings.length > 0) throw new EditError("E_INVALID_COMMAND", "Layout change produces invalid YAML");
	const resolvedLayout = candidateDoc.getIn(["markmap", "layout"]);
	if (String(resolvedLayout ?? "") !== targetLayout) throw new EditError("E_INVALID_COMMAND", "Layout change does not resolve to target layout");
	const candBody = afterOpen.slice(closeMatch.index + closeMatch[0].length);
	const origWithoutBom = doc.source.slice(doc.source.startsWith("﻿") ? 1 : 0);
	if (doc.frontmatterRange !== null) {
		const origOpenMatch = /^---[ \t]*(?:\r?\n|$)/.exec(origWithoutBom);
		if (!origOpenMatch) throw new EditError("E_INVALID_COMMAND", "Original frontmatter delimiter missing");
		const origAfterOpen = origWithoutBom.slice(origOpenMatch[0].length);
		const origCloseMatch = /(?:\r?\n|^)---[ \t]*(?:\r?\n|$)/.exec(origAfterOpen);
		if (!origCloseMatch) throw new EditError("E_INVALID_COMMAND", "Original frontmatter closing delimiter missing");
		if (candBody !== origAfterOpen.slice(origCloseMatch.index + origCloseMatch[0].length)) throw new EditError("E_INVALID_COMMAND", "Layout change modified document body");
		const { content: origYaml } = extractYamlContent(doc.source.slice(doc.frontmatterRange.start, doc.frontmatterRange.end));
		const origJson = toRecord(parseDocument$1(origYaml).toJSON());
		const candJson = toRecord(candidateDoc.toJSON());
		for (const [key, val] of Object.entries(origJson)) if (key === "markmap") {
			const origMm = toRecord(val);
			const candMm = toRecord(candJson[key]);
			for (const [mmKey, mmVal] of Object.entries(origMm)) {
				if (mmKey === "layout") continue;
				if (JSON.stringify(candMm[mmKey]) !== JSON.stringify(mmVal)) throw new EditError("E_INVALID_COMMAND", `Layout change modified markmap.${mmKey}`);
			}
		} else if (JSON.stringify(candJson[key]) !== JSON.stringify(val)) throw new EditError("E_INVALID_COMMAND", `Layout change modified frontmatter key ${key}`);
	} else {
		const newline = doc.source.includes("\r\n") ? "\r\n" : "\n";
		if (candBody !== (origWithoutBom.length > 0 && !origWithoutBom.startsWith("\r\n") && !origWithoutBom.startsWith("\n") ? `${newline}${origWithoutBom}` : origWithoutBom)) throw new EditError("E_INVALID_COMMAND", "Layout change modified document body");
	}
}
function createCandidatePlan(doc, edits, selection, targetLayout) {
	validateCandidate(doc, edits, targetLayout);
	return {
		edits,
		selection,
		verify: () => validateCandidate(doc, edits, targetLayout)
	};
}
function planSetLayout(doc, layout, nodeId) {
	const node = nodeId ? doc.nodes.get(nodeId) : void 0;
	const selection = {
		kind: "source",
		offset: node?.label ? node.label.start : doc.rootPolicy.bodyStart
	};
	if (!VALID_LAYOUTS.has(layout)) return {
		edits: [],
		selection,
		verify: noopVerify$1
	};
	if (doc.frontmatterRange !== null) {
		const raw = doc.source.slice(doc.frontmatterRange.start, doc.frontmatterRange.end);
		const newline = raw.includes("\r\n") ? "\r\n" : "\n";
		const { content: yamlContent, openLen } = extractYamlContent(raw);
		const yamlDoc = parseDocument$1(yamlContent);
		if (yamlDoc.errors.length > 0) throw new EditError("E_INVALID_COMMAND", "Frontmatter contains YAML errors");
		if (isAlias(yamlDoc.contents)) throw new EditError("E_INVALID_COMMAND", "Cannot modify layout through YAML alias");
		if (typeof yamlDoc.contents === "object" && yamlDoc.contents !== null && "anchor" in yamlDoc.contents && Boolean(yamlDoc.contents.anchor)) throw new EditError("E_INVALID_COMMAND", "Cannot modify anchored frontmatter");
		if (yamlDoc.contents !== null && yamlDoc.contents !== void 0 && !isMap(yamlDoc.contents)) throw new EditError("E_INVALID_COMMAND", "Top-level frontmatter must be a mapping");
		const markmapNode = yamlDoc.get("markmap", true);
		if (isAlias(markmapNode)) throw new EditError("E_INVALID_COMMAND", "Cannot modify layout through YAML alias");
		if (typeof markmapNode === "object" && markmapNode !== null && "anchor" in markmapNode && Boolean(markmapNode.anchor)) throw new EditError("E_INVALID_COMMAND", "Cannot modify anchored markmap mapping");
		if (markmapNode !== void 0 && markmapNode !== null && !isMap(markmapNode) && !(isScalar(markmapNode) && markmapNode.value === null)) throw new EditError("E_INVALID_COMMAND", "markmap is not a mapping");
		if (isMap(markmapNode) || isScalar(markmapNode) && markmapNode.value === null) {
			const layoutNode = isMap(markmapNode) ? yamlDoc.getIn(["markmap", "layout"], true) : void 0;
			if (isAlias(layoutNode)) throw new EditError("E_INVALID_COMMAND", "Cannot modify layout through YAML alias");
			if (typeof layoutNode === "object" && layoutNode !== null && "anchor" in layoutNode && Boolean(layoutNode.anchor)) throw new EditError("E_INVALID_COMMAND", "Cannot modify anchored layout");
			if (layoutNode !== void 0 && layoutNode !== null) {
				if (!isScalar(layoutNode)) throw new EditError("E_INVALID_COMMAND", "markmap.layout is not a scalar");
				if (layoutNode.tag !== void 0) throw new EditError("E_INVALID_COMMAND", "Cannot modify tagged layout");
				if (layoutNode.type === "BLOCK_LITERAL" || layoutNode.type === "BLOCK_FOLDED") throw new EditError("E_INVALID_COMMAND", "Cannot modify block scalar layout");
				if (String(layoutNode.value ?? "") === layout) return {
					edits: [],
					selection,
					verify: noopVerify$1
				};
				const range = layoutNode.range ?? [0, 0];
				const absFrom = doc.frontmatterRange.start + openLen + range[0];
				const absTo = doc.frontmatterRange.start + openLen + range[1];
				const before = yamlContent.slice(0, range[0]);
				const after = yamlContent.slice(range[1]);
				let insert = layout;
				if (!/\s$/.test(before)) insert = ` ${insert}`;
				if (after.startsWith("#")) insert = `${insert} `;
				return createCandidatePlan(doc, [{
					from: absFrom,
					to: absTo,
					insert
				}], selection, layout);
			}
			if (layout === "two-sided") return {
				edits: [],
				selection,
				verify: noopVerify$1
			};
			if (isMap(markmapNode) && markmapNode.items.length > 0) {
				const firstKey = markmapNode.items[0].key;
				if (isScalar(firstKey) && firstKey.range) {
					if (markmapNode.flow) {
						const absInsert = doc.frontmatterRange.start + openLen + firstKey.range[0];
						return createCandidatePlan(doc, [{
							from: absInsert,
							to: absInsert,
							insert: `layout: ${layout}, `
						}], selection, layout);
					}
					const keyStart = firstKey.range[0];
					const lastNl = yamlContent.lastIndexOf("\n", keyStart);
					const lineStart = lastNl >= 0 ? lastNl + 1 : 0;
					const linePrefix = yamlContent.slice(lineStart, keyStart);
					const indentMatch = /^[ \t]*/.exec(linePrefix);
					const insert = `${indentMatch && indentMatch[0].length > 0 ? indentMatch[0] : "  "}layout: ${layout}${newline}`;
					const absInsert = doc.frontmatterRange.start + openLen + lineStart;
					return createCandidatePlan(doc, [{
						from: absInsert,
						to: absInsert,
						insert
					}], selection, layout);
				}
			}
			const pair = yamlDoc.contents && isMap(yamlDoc.contents) ? yamlDoc.contents.items.find((it) => it.key && isScalar(it.key) && it.key.value === "markmap") : void 0;
			const keyNode = pair?.key;
			if (isScalar(keyNode) && keyNode.range) {
				const valNode = pair?.value;
				if (valNode && "range" in valNode && Array.isArray(valNode.range) && valNode.range[1] > valNode.range[0]) {
					const colonIdx = yamlContent.indexOf(":", keyNode.range[1]);
					const startIdx = colonIdx >= 0 ? colonIdx + 1 : valNode.range[0];
					return createCandidatePlan(doc, [{
						from: doc.frontmatterRange.start + openLen + startIdx,
						to: doc.frontmatterRange.start + openLen + valNode.range[1],
						insert: `${newline}  layout: ${layout}`
					}], selection, layout);
				}
				const nextNl = yamlContent.indexOf("\n", keyNode.range[1]);
				if (nextNl >= 0) {
					const absInsert = doc.frontmatterRange.start + openLen + nextNl + 1;
					return createCandidatePlan(doc, [{
						from: absInsert,
						to: absInsert,
						insert: `  layout: ${layout}${newline}`
					}], selection, layout);
				}
				const absInsert = doc.frontmatterRange.start + openLen + yamlContent.length;
				return createCandidatePlan(doc, [{
					from: absInsert,
					to: absInsert,
					insert: `${newline}  layout: ${layout}`
				}], selection, layout);
			}
		}
		if (layout === "two-sided") return {
			edits: [],
			selection,
			verify: noopVerify$1
		};
		if (yamlDoc.contents && isMap(yamlDoc.contents) && yamlDoc.contents.flow) {
			if (yamlDoc.contents.items.length > 0) {
				const firstKey = yamlDoc.contents.items[0]?.key;
				if (isScalar(firstKey) && firstKey.range) {
					const absInsert = doc.frontmatterRange.start + openLen + firstKey.range[0];
					return createCandidatePlan(doc, [{
						from: absInsert,
						to: absInsert,
						insert: `markmap: {layout: ${layout}}, `
					}], selection, layout);
				}
			} else if (yamlDoc.contents.range) {
				const absInsert = doc.frontmatterRange.start + openLen + yamlDoc.contents.range[0] + 1;
				return createCandidatePlan(doc, [{
					from: absInsert,
					to: absInsert,
					insert: `markmap: {layout: ${layout}}`
				}], selection, layout);
			}
		}
		const closeIndex = raw.lastIndexOf("---");
		const beforeClose = raw.slice(0, closeIndex);
		const insertPoint = doc.frontmatterRange.start + closeIndex;
		return createCandidatePlan(doc, [{
			from: insertPoint,
			to: insertPoint,
			insert: `${beforeClose.endsWith("\n") ? "" : newline}markmap:${newline}  layout: ${layout}${newline}`
		}], selection, layout);
	}
	if (layout === "two-sided") return {
		edits: [],
		selection,
		verify: noopVerify$1
	};
	const newline = doc.source.includes("\r\n") ? "\r\n" : "\n";
	const start = doc.source.startsWith("﻿") ? 1 : 0;
	const rest = doc.source.slice(start);
	let insert;
	if (rest.length === 0) insert = `---${newline}markmap:${newline}  layout: ${layout}${newline}---${newline}`;
	else if (rest.startsWith("\r\n") || rest.startsWith("\n")) insert = `---${newline}markmap:${newline}  layout: ${layout}${newline}---${newline}`;
	else insert = `---${newline}markmap:${newline}  layout: ${layout}${newline}---${newline}${newline}`;
	return createCandidatePlan(doc, [{
		from: start,
		to: start,
		insert
	}], selection, layout);
}
// src/format.ts
function lineEnding(source) {
	return source.includes("\r\n") ? "\r\n" : "\n";
}
function newlineLengthAt(source, offset) {
	if (source.startsWith("\r\n", offset)) return 2;
	if (source[offset] === "\n") return 1;
	return 0;
}
function cutRange(source, block) {
	let start = block.start;
	let end = block.end;
	const newline = newlineLengthAt(source, end);
	if (newline) end += newline;
	else if (end === source.length && source[end - 1] !== "\n") {
		if (source[start - 1] === "\n") start -= 1;
		if (source[start - 1] === "\r") start -= 1;
	}
	return {
		start,
		end
	};
}
function blockInsertion(source, position, block, ending) {
	const atLineStart = position === 0 || source[position - 1] === "\n" || position === 1 && source.startsWith("﻿");
	const prefix = atLineStart ? "" : ending;
	const hasNewline = block.endsWith("\n") || block.endsWith("\r\n");
	const newlineAfter = newlineLengthAt(source, position) > 0;
	let suffix = "";
	if (!hasNewline) {
		if (atLineStart) {
			if (position < source.length || newlineLengthAt(source, position - 1) > 0) suffix = ending;
		} else if (!newlineAfter && position < source.length) suffix = ending;
	}
	return {
		insert: prefix + block + suffix,
		leading: prefix.length
	};
}
function insertLine(source, position, line, ending) {
	if (position === 0 || source[position - 1] === "\n" || position === 1 && source.startsWith("﻿")) return {
		insert: line + (position < source.length || source.endsWith("\n") ? ending : ""),
		leading: 0
	};
	const prefix = ending;
	const suffix = position === source.length && source.endsWith("\n") ? ending : "";
	return {
		insert: prefix + line + suffix,
		leading: prefix.length
	};
}
function placeBlock(block, ending, atLineStart, following) {
	const prefix = atLineStart ? "" : ending;
	let text = block;
	if (!(text.endsWith("\n") || text.endsWith("\r\n")) && (following || prefix)) text += ending;
	return {
		insert: prefix + text,
		leading: prefix.length
	};
}
function headingLine(level, text) {
	return `${"#".repeat(level)} ${text}`;
}
function listLine(indent, marker, text, ending) {
	if (!text.includes("\n")) return `${indent}${marker} ${text}`;
	const continuation = indent + " ".repeat(marker.length + 1);
	return text.split("\n").map((line, index) => {
		if (index === 0) return line;
		return line ? continuation + line : "";
	}).join(ending).replace(/^/, `${indent}${marker} `);
}
function cleanLabel(text) {
	return text.replace(/\r\n?/g, "\n").trim();
}
function listContinuation(node) {
	if (!node.list) return "";
	return node.list.indent + " ".repeat(node.list.marker.length + 1);
}
function formatListText(node, text, ending) {
	const continuation = listContinuation(node);
	return text.split("\n").map((line, index) => index === 0 ? line : line ? continuation + line : "").join(ending);
}
function assertSingleLine(node, text) {
	if (text.includes("\n")) throw new EditError("E_LABEL", "A heading label cannot contain a line break", node.id);
}
function childIndent(doc, node) {
	const first = node.children.map((id) => doc.nodes.get(id)).filter((child) => child?.kind === "listItem").find((child) => child.list);
	if (first?.list) return first.list.indent;
	return (node.list?.indent ?? "") + doc.unit;
}
function childMarker(doc, node) {
	for (const id of node.children) {
		const child = doc.nodes.get(id);
		if (child?.kind === "listItem" && child.list) return child.list.marker;
	}
	return "-";
}
function dedentList(text, fromIndent, toIndent, ending) {
	const delta = fromIndent.length - toIndent.length;
	if (delta <= 0) return text;
	return text.split(ending).map((line, index) => {
		if (index === 0) return line.startsWith(fromIndent) ? toIndent + line.slice(fromIndent.length) : line;
		if (!line.trim()) return line;
		const match = /^[ \t]*/.exec(line);
		const prefix = match ? match[0] : "";
		if (prefix.length >= delta) return prefix.slice(delta) + line.slice(prefix.length);
		return line;
	}).join(ending);
}
function dedentHeadings(doc, node, delta, ending) {
	if (!node.block) throw new EditError("E_SHAPE", "The node has no block", node.id);
	const levels = /* @__PURE__ */ new Map();
	const collect = (parent) => {
		for (const id of parent.children) {
			const child = doc.nodes.get(id);
			if (!child?.block) continue;
			if (child.kind === "heading") {
				const level = child.level - delta;
				if (level < 1) throw new EditError("E_LEVEL", "Heading level would drop below one", child.id);
				levels.set(child.block.start - node.block.start, level);
			}
			collect(child);
		}
	};
	const own = node.level - delta;
	if (own < 1) throw new EditError("E_LEVEL", "Heading level would drop below one", node.id);
	levels.set(0, own);
	collect(node);
	const block = doc.source.slice(node.block.start, node.block.end);
	let offset = 0;
	return block.split(ending).map((line) => {
		const level = levels.get(offset);
		offset += line.length + ending.length;
		if (level == null) return line;
		return line.replace(/^([ \t]{0,3})(#{1,6})(?=[ \t]|$)/, (_, space) => {
			return `${space}${"#".repeat(level)}`;
		});
	}).join(ending);
}
function firstLineMarker(text) {
	const line = firstLine(text, 0);
	const list = LIST_MARKER.exec(line);
	if (list) return list[0].length;
	const heading = HEADING_MARKER.exec(line);
	return heading ? heading[0].length : 0;
}
function shiftHeadings(text, delta, ending) {
	if (delta === 0) return text;
	const { document } = parseDocument(text);
	const levels = /* @__PURE__ */ new Map();
	for (const id of document.order) {
		const node = document.nodes.get(id);
		if (!node?.block || node.kind !== "heading" && node.kind !== "root") continue;
		const level = node.level + delta;
		if (level < 1) throw new EditError("E_LEVEL", "Heading level would drop below one", node.id);
		if (level > 6) throw new EditError("E_LEVEL", "Heading level cannot exceed six", node.id);
		levels.set(node.block.start, level);
	}
	let offset = 0;
	return text.split(ending).map((line) => {
		const level = levels.get(offset);
		offset += line.length + ending.length;
		if (level == null) return line;
		return line.replace(/^([ \t]{0,3})(#{1,6})(?=[ \t]|$)/, (_, space) => {
			return `${space}${"#".repeat(level)}`;
		});
	}).join(ending);
}
function listStartLine(line, node, base) {
	if (node.kind === "heading" || node.kind === "root") {
		const match = /^[ \t]{0,3}(#{1,6})(?:[ \t]+|$)/.exec(line);
		if (!match) return line;
		return `${base}- ${line.slice(match[0].length)}`;
	}
	if (node.kind === "listItem") {
		const match = /^[ \t]*([-+*]|\d{1,9}[.)])(?:[ \t]+|$)(\[[ xX]\][ \t]+)?/.exec(line);
		if (!match) return line;
		return `${base}${match[1]} ${match[2] ?? ""}${line.slice(match[0].length)}`;
	}
	return line;
}
function listContinuationLine(line, node, base) {
	const list = node.list;
	const originalBase = list ? list.indent.length : 0;
	const originalWidth = list ? list.marker.length + 1 : 0;
	const width = list ? list.marker.length + 1 : 2;
	const prefix = /^[ \t]*/.exec(line)?.[0] ?? "";
	const relative = Math.max(0, prefix.length - originalBase - originalWidth);
	return `${base}${" ".repeat(width + relative)}${line.slice(prefix.length)}`;
}
function headingsToList(text, indent, unit, ending) {
	const { document } = parseDocument(text);
	const root = document.nodes.get(document.root);
	if (!root) throw new EditError("E_SHAPE", "The pasted text has no root");
	const top = root.block ? root : root.children.map((id) => document.nodes.get(id)).find((child) => Boolean(child?.block));
	if (!top) throw new EditError("E_SHAPE", "The pasted text has no editable node");
	const depths = /* @__PURE__ */ new Map();
	const visit = (node, depth) => {
		depths.set(node.id, depth);
		for (const id of node.children) {
			const child = document.nodes.get(id);
			if (child) visit(child, depth + 1);
		}
	};
	visit(top, 0);
	let offset = 0;
	return text.split(ending).map((line) => {
		const start = offset;
		offset += line.length + ending.length;
		if (!line.trim()) return line;
		const owner = nodeAtOffset(document, start);
		const depth = owner ? depths.get(owner.id) : void 0;
		if (!owner || depth === void 0) return line;
		const base = indent + unit.repeat(depth);
		if (owner.block?.start === start) return listStartLine(line, owner, base);
		return listContinuationLine(line, owner, base);
	}).join(ending);
}
function listToHeadings(text, level, ending) {
	const { document } = parseDocument(text);
	const root = document.nodes.get(document.root);
	if (!root) throw new EditError("E_SHAPE", "The moved text has no root");
	const tops = (root.block ? [root] : root.children.map((id) => document.nodes.get(id))).filter((node) => node !== void 0 && Boolean(node.block));
	if (!tops.length || tops.some((node) => node.kind !== "listItem")) throw new EditError("E_SHAPE", "The moved text is not a list");
	const depths = /* @__PURE__ */ new Map();
	const visit = (node, depth) => {
		depths.set(node.id, depth);
		for (const id of node.children) {
			const child = document.nodes.get(id);
			if (child) visit(child, depth + 1);
		}
	};
	for (const top of tops) visit(top, 0);
	let offset = 0;
	return text.split(ending).map((line) => {
		const start = offset;
		offset += line.length + ending.length;
		if (!line.trim()) return line;
		const owner = nodeAtOffset(document, start);
		const depth = owner ? depths.get(owner.id) : void 0;
		if (!owner || depth === void 0) return line;
		const target = level + depth;
		if (target < 1 || target > 6) throw new EditError("E_LEVEL", "Heading level cannot exceed six", owner.id);
		if (owner.block?.start === start) {
			const match = /^([ \t]*)([-+*]|\d{1,9}[.)])(?:[ \t]+|$)(\[[ xX]\][ \t]+)?/.exec(line);
			if (!match) return line;
			return `${"#".repeat(target)} ${line.slice(match[0].length)}`;
		}
		const list = owner.list;
		if (!list) return line;
		const prefix = /^[ \t]*/.exec(line)?.[0] ?? "";
		const base = list.indent.length + list.marker.length + 1;
		const relative = Math.max(0, prefix.length - base);
		return `${" ".repeat(relative)}${line.slice(prefix.length)}`;
	}).join(ending);
}
function reindentList(text, delta, ending) {
	if (delta === 0) return text;
	if (delta > 0) {
		const pad = " ".repeat(delta);
		return text.split(ending).map((line) => line.trim() ? pad + line : line).join(ending);
	}
	const cut = -delta;
	return text.split(ending).map((line) => {
		if (!line.trim()) return line;
		const prefix = /^[ \t]*/.exec(line)?.[0] ?? "";
		if (prefix.length >= cut) return prefix.slice(cut) + line.slice(prefix.length);
		return line;
	}).join(ending);
}
// src/tasks.ts
var MAX_WEIGHT = Number.MAX_SAFE_INTEGER;
var TASK_KEYS = ["open", "hideCompleted"];
function noopVerify() {}
function yamlRange(node) {
	if (!isScalar(node) && !isMap(node) && !isSeq(node)) throw new EditError("E_INVALID_COMMAND", "Cannot locate frontmatter node");
	const range = node.range;
	if (!range) throw new EditError("E_INVALID_COMMAND", "Cannot locate frontmatter node");
	return [range[0], range[1]];
}
function isNullScalar(node) {
	return isScalar(node) && node.value === null;
}
function mapPair(map, key) {
	return map.items.find((item) => isScalar(item.key) && item.key.value === key);
}
function validateYaml(yaml) {
	const yamlDoc = parseDocument$1(yaml);
	if (yamlDoc.errors.length > 0) throw new EditError("E_INVALID_COMMAND", "Frontmatter contains YAML errors");
	let unsupported = false;
	visit(yamlDoc, { Node(_key, node) {
		if (isAlias(node) || node.anchor !== void 0 || node.tag !== void 0) {
			unsupported = true;
			return visit.BREAK;
		}
	} });
	if (unsupported) throw new EditError("E_INVALID_COMMAND", "Cannot modify task panel through YAML aliases, anchors or tags");
	const root = yamlDoc.contents;
	if (root !== null && !isMap(root)) throw new EditError("E_INVALID_COMMAND", "Top-level frontmatter must be a mapping");
	if (root === null) return yamlDoc;
	const markmap = root.get("markmap", true);
	if (markmap !== void 0 && !isMap(markmap) && !isNullScalar(markmap)) throw new EditError("E_INVALID_COMMAND", "markmap is not a mapping");
	if (isMap(markmap)) {
		const tasks = markmap.get("tasks", true);
		if (tasks !== void 0 && !isMap(tasks) && !isNullScalar(tasks)) throw new EditError("E_INVALID_COMMAND", "markmap.tasks is not a mapping");
		if (isMap(tasks)) for (const key of TASK_KEYS) {
			const value = tasks.get(key, true);
			if (value === void 0 || isNullScalar(value)) continue;
			if (!isScalar(value)) throw new EditError("E_INVALID_COMMAND", `markmap.tasks.${key} is not a scalar`);
			if (value.type === "BLOCK_LITERAL" || value.type === "BLOCK_FOLDED") throw new EditError("E_INVALID_COMMAND", `Cannot modify markmap.tasks.${key}`);
		}
	}
	return yamlDoc;
}
function lineStartAt(text, offset) {
	const index = text.lastIndexOf("\n", offset - 1);
	return index === -1 ? 0 : index + 1;
}
function lineEndAt(text, offset) {
	const index = text.indexOf("\n", offset);
	return index === -1 ? text.length : index;
}
function lineContentEnd(text, offset) {
	let end = lineEndAt(text, offset);
	if (end > 0 && text[end - 1] === "\r") end -= 1;
	return end;
}
function lineEndIncludingNewline(text, offset) {
	const end = lineEndAt(text, offset);
	return end < text.length ? end + 1 : end;
}
function keyIndent(text, key) {
	const start = yamlRange(key)[0];
	return text.slice(lineStartAt(text, start), start);
}
function childIndentFromMap(text, map) {
	const first = map.items[0];
	if (first && isScalar(first.key)) return keyIndent(text, first.key);
	return "  ";
}
function appendLines(text, position, lines, indent, newline) {
	const body = lines.map((line) => `${indent}${line}`).join(newline);
	return `${text.slice(0, position)}${newline}${body}${text.slice(position)}`;
}
function appendBlockMapLines(text, map, lines, newline, indent) {
	let lastEnd = 0;
	for (const item of map.items) lastEnd = Math.max(lastEnd, yamlRange(item.key)[1], yamlRange(item.value)[1]);
	return appendLines(text, lineContentEnd(text, lastEnd), lines, indent, newline);
}
function insertAfterContainerKey(text, key, lines, newline) {
	return appendLines(text, lineContentEnd(text, yamlRange(key)[1]), lines, `${keyIndent(text, key)}  `, newline);
}
function flowInsert(text, map, key, valueText) {
	const range = yamlRange(map);
	if (map.items.length === 0) {
		const close = text.indexOf("}", range[0]);
		return `${text.slice(0, range[0] + 1)} ${key}: ${valueText} ${text.slice(close)}`;
	}
	let lastEnd = range[0];
	for (const item of map.items) lastEnd = Math.max(lastEnd, yamlRange(item.key)[1], yamlRange(item.value)[1]);
	return `${text.slice(0, lastEnd)}, ${key}: ${valueText}${text.slice(lastEnd)}`;
}
function blockRemovePair(text, pair) {
	const start = lineStartAt(text, yamlRange(scalarKey(pair))[0]);
	let removeStart = start;
	let end = yamlRange(pair.value)[1];
	if (!(end > 0 && text[end - 1] === "\n")) end = lineEndIncludingNewline(text, end);
	if (end >= text.length) {
		end = text.length;
		if (start >= 2 && text[start - 2] === "\r" && text[start - 1] === "\n") removeStart = start - 2;
		else if (start > 0 && text[start - 1] === "\n") removeStart = start - 1;
	}
	return `${text.slice(0, removeStart)}${text.slice(end)}`;
}
function flowRemovePair(text, map, pair) {
	const index = map.items.indexOf(pair);
	const keyRange = yamlRange(scalarKey(pair));
	const valueEnd = yamlRange(pair.value)[1];
	const previous = map.items[index - 1];
	if (previous) return `${text.slice(0, yamlRange(previous.value)[1])}${text.slice(valueEnd)}`;
	const next = map.items[index + 1];
	if (next) return `${text.slice(0, keyRange[0])}${text.slice(yamlRange(next.key)[0])}`;
	return `${text.slice(0, keyRange[0])}${text.slice(valueEnd)}`;
}
function removePairFromMap(text, parent, pair) {
	if (parent.flow) return flowRemovePair(text, parent, pair);
	return blockRemovePair(text, pair);
}
function taskKeyLines(target) {
	const lines = [];
	for (const key of TASK_KEYS) if (target[key]) lines.push(`${key}: true`);
	return lines;
}
function flowTasksValue(target) {
	return `{ ${TASK_KEYS.flatMap((key) => target[key] ? [`${key}: true`] : []).join(", ")} }`;
}
function scalarKey(pair) {
	if (!isScalar(pair.key)) throw new EditError("E_INVALID_COMMAND", "Invalid frontmatter key");
	return pair.key;
}
function removeTaskKey(text, key) {
	const { contents } = validateYaml(text);
	if (!isMap(contents)) return text;
	const markmap = contents.get("markmap", true);
	if (!isMap(markmap)) return text;
	const tasks = markmap.get("tasks", true);
	if (!isMap(tasks)) return text;
	const pair = mapPair(tasks, key);
	if (!pair) return text;
	return removePairFromMap(text, tasks, pair);
}
function isEmptyContainer(value) {
	return isNullScalar(value) || isMap(value) && value.items.length === 0;
}
function pruneEmptyContainers(text) {
	let current = text;
	for (;;) {
		const { contents } = validateYaml(current);
		if (!isMap(contents)) return current;
		const markmapPair = mapPair(contents, "markmap");
		if (!markmapPair) return current;
		const markmap = markmapPair.value;
		if (!isMap(markmap)) {
			if (isNullScalar(markmap)) {
				current = removePairFromMap(current, contents, markmapPair);
				continue;
			}
			return current;
		}
		const tasksPair = mapPair(markmap, "tasks");
		if (tasksPair && isEmptyContainer(tasksPair.value)) {
			current = removePairFromMap(current, markmap, tasksPair);
			continue;
		}
		if (isEmptyContainer(markmap)) {
			current = removePairFromMap(current, contents, markmapPair);
			continue;
		}
		return current;
	}
}
function setTaskKey(text, key, newline) {
	const { contents: root } = validateYaml(text);
	const lines = [
		"markmap:",
		"  tasks:",
		`    ${key}: true`
	];
	if (root === null) {
		if (text.trim() === "") return lines.join(newline);
		return `${text}${newline}${lines.join(newline)}`;
	}
	if (!isMap(root)) throw new EditError("E_INVALID_COMMAND", "Frontmatter must be a mapping");
	const markmapPair = mapPair(root, "markmap");
	if (!markmapPair) {
		if (root.flow) return flowInsert(text, root, "markmap", `{ tasks: ${flowTasksValue({
			open: key === "open",
			hideCompleted: key === "hideCompleted"
		})} }`);
		return `${text}${newline}${lines.join(newline)}`;
	}
	const markmap = markmapPair.value;
	if (isNullScalar(markmap)) return insertAfterContainerKey(text, scalarKey(markmapPair), [`tasks:`, `  ${key}: true`], newline);
	if (!isMap(markmap)) throw new EditError("E_INVALID_COMMAND", "markmap is not a mapping");
	const tasksPair = mapPair(markmap, "tasks");
	if (!tasksPair) {
		if (markmap.flow) return flowInsert(text, markmap, "tasks", flowTasksValue({
			open: key === "open",
			hideCompleted: key === "hideCompleted"
		}));
		return appendBlockMapLines(text, markmap, ["tasks:", `  ${key}: true`], newline, childIndentFromMap(text, markmap));
	}
	const tasks = tasksPair.value;
	if (isNullScalar(tasks)) return insertAfterContainerKey(text, scalarKey(tasksPair), [`${key}: true`], newline);
	if (!isMap(tasks)) throw new EditError("E_INVALID_COMMAND", "markmap.tasks is not a mapping");
	const existing = mapPair(tasks, key);
	if (existing) {
		const valueNode = existing.value;
		if (!isScalar(valueNode)) throw new EditError("E_INVALID_COMMAND", `markmap.tasks.${key} is not a scalar`);
		const range = yamlRange(valueNode);
		return `${text.slice(0, range[0])}true${text.slice(range[1])}`;
	}
	if (tasks.flow) return flowInsert(text, tasks, key, "true");
	return appendBlockMapLines(text, tasks, [`${key}: true`], newline, childIndentFromMap(text, tasks));
}
function splitFrontmatter(raw) {
	const match = /^(---[ \t]*\r?\n)([\s\S]*?)((?:\r?\n)?---[ \t]*)$/u.exec(raw);
	if (!match) throw new EditError("E_INVALID_COMMAND", "Frontmatter delimiters are invalid");
	return {
		prefix: String(match[1]),
		yaml: String(match[2]),
		suffix: String(match[3])
	};
}
function buildTaskPanelSource(doc, target) {
	const source = doc.source;
	const bomLen = source.startsWith("﻿") ? 1 : 0;
	const newline = lineEnding(source);
	if (doc.frontmatterRange === null) {
		if (!target.open && !target.hideCompleted) return source;
		const block = `---${newline}${[
			"markmap:",
			"  tasks:",
			...taskKeyLines(target).map((line) => `    ${line}`)
		].join(newline)}${newline}---${newline}`;
		const rest = source.slice(bomLen);
		if (rest.length === 0 || rest.startsWith("\n") || rest.startsWith("\r\n")) return `${source.slice(0, bomLen)}${block}${rest}`;
		return `${source.slice(0, bomLen)}${block}${newline}${rest}`;
	}
	const start = doc.frontmatterRange.start;
	const end = doc.frontmatterRange.end;
	const parts = splitFrontmatter(source.slice(start, end));
	const originalState = readTaskPanelState(parseDocument$1(parts.yaml).toJSON());
	if (originalState.open === target.open && originalState.hideCompleted === target.hideCompleted) return source;
	let yaml = parts.yaml;
	for (const key of TASK_KEYS) if (target[key]) {
		if (!readTaskPanelState(parseDocument$1(yaml).toJSON())[key]) yaml = setTaskKey(yaml, key, newline);
	} else yaml = removeTaskKey(yaml, key);
	yaml = pruneEmptyContainers(yaml);
	if (yaml.trim() === "") {
		let removeEnd = end;
		if (source.startsWith("\r\n", removeEnd)) removeEnd += 2;
		else if (source[removeEnd] === "\n") removeEnd += 1;
		if (source.startsWith("\r\n", removeEnd)) removeEnd += 2;
		else if (source[removeEnd] === "\n") removeEnd += 1;
		return `${source.slice(0, start)}${source.slice(removeEnd)}`;
	}
	const suffixStartsNewline = parts.suffix.startsWith("\n") || parts.suffix.startsWith("\r");
	const newRaw = yaml !== "" && !suffixStartsNewline ? `${parts.prefix}${yaml}${newline}${parts.suffix}` : `${parts.prefix}${yaml}${parts.suffix}`;
	validateYaml(yaml);
	return `${source.slice(0, start)}${newRaw}${source.slice(end)}`;
}
function singleSplice(source, next) {
	if (source === next) return [];
	let prefix = 0;
	const limit = Math.min(source.length, next.length);
	while (prefix < limit && source[prefix] === next[prefix]) prefix += 1;
	let suffix = 0;
	while (suffix < source.length - prefix && suffix < next.length - prefix && source[source.length - 1 - suffix] === next[next.length - 1 - suffix]) suffix += 1;
	return [{
		from: prefix,
		to: source.length - suffix,
		insert: next.slice(prefix, next.length - suffix)
	}];
}
function planSetTaskPanel(doc, state, nodeId) {
	const selection = {
		kind: "source",
		offset: (nodeId ? doc.nodes.get(nodeId) : void 0)?.label?.start ?? doc.rootPolicy.bodyStart
	};
	if (doc.frontmatterRange !== null) validateYaml(splitFrontmatter(doc.source.slice(doc.frontmatterRange.start, doc.frontmatterRange.end)).yaml);
	const next = buildTaskPanelSource(doc, state);
	const edits = singleSplice(doc.source, next);
	const verify = (candidate) => {
		const parsed = parseDocument(candidate.source);
		const nextState = readTaskPanelState(parsed.frontmatter);
		if (nextState.open !== state.open || nextState.hideCompleted !== state.hideCompleted) throw new EditError("E_INVALID_COMMAND", "Task panel state did not resolve");
	};
	if (edits.length === 0) return {
		edits,
		selection,
		verify: noopVerify
	};
	verify(parseDocument(next).document);
	return {
		edits,
		selection,
		verify: (candidate) => verify(candidate)
	};
}
function referencedIdentitySet(doc) {
	const referenced = /* @__PURE__ */ new Set();
	for (const edge of doc.graph.edges) {
		referenced.add(edge.from);
		referenced.add(edge.to);
	}
	for (const group of doc.graph.groups) for (const root of group.roots) referenced.add(root);
	return referenced;
}
function sortedTaskIds(doc, weights) {
	return taskEntries(doc).map((entry, index) => ({
		id: entry.nodeId,
		weight: Number(weights.get(entry.nodeId)),
		index
	})).toSorted((left, right) => left.weight - right.weight || left.index - right.index).map((item) => item.id);
}
function taskLineMarkerRange(source, node) {
	const anchor = node.label?.start ?? 0;
	const start = lineStartAt(source, anchor);
	const end = lineContentEnd(source, anchor);
	const line = source.slice(start, end);
	const match = /(<!--[ \t]*\^[\s\S]*?-->)[ \t]*$/u.exec(line);
	if (!match) return null;
	const marker = match[0].trimEnd();
	return {
		start: start + match.index,
		end: start + match.index + marker.length
	};
}
function markerRemoval(source, range) {
	let from = range.start;
	while (from > 0) {
		const char = source[from - 1];
		if (char !== " " && char !== "	") break;
		from -= 1;
	}
	return {
		from,
		to: range.end,
		insert: ""
	};
}
function planMarkerEdit(doc, node, desiredWeight, referenced, random, taken) {
	const identity = node.identity;
	if (desiredWeight !== null) {
		if (identity?.range) return {
			from: identity.range.start,
			to: identity.range.end,
			insert: `<!-- ^${identity.id},${desiredWeight} -->`
		};
		const minted = mintIdentity(taken, random);
		if (minted === null) throw new EditError("E_SHAPE", "No node identity characters remain");
		taken.add(minted);
		const marker = `<!-- ^${minted},${desiredWeight} -->`;
		const existing = taskLineMarkerRange(doc.source, node);
		if (existing) return {
			from: existing.start,
			to: existing.end,
			insert: marker
		};
		const position = lineContentEnd(doc.source, node.label?.start ?? 0);
		return {
			from: position,
			to: position,
			insert: ` ${marker}`
		};
	}
	if (!identity?.range) return null;
	if (referenced) return {
		from: identity.range.start,
		to: identity.range.end,
		insert: `<!-- ^${identity.id} -->`
	};
	return markerRemoval(doc.source, identity.range);
}
function assignEven(low, high, count) {
	if (low < 1 || high > MAX_WEIGHT || high < low || high - low + 1 < count) throw new EditError("E_SHAPE", "Cannot rebalance task weights between anchors");
	const total = high - low + 1;
	const result = [];
	for (let index = 1; index <= count; index += 1) result.push(low + Math.floor(index * total / (count + 1)));
	return result;
}
function rebalanceAssignments(targetEntries, movedId) {
	const anchors = [];
	targetEntries.forEach((entry, index) => {
		if (entry.weight === null && entry.nodeId !== movedId) anchors.push({
			index,
			weight: entry.defaultWeight
		});
	});
	const assignments = /* @__PURE__ */ new Map();
	const segments = [];
	if (anchors.length === 0) segments.push({
		start: 0,
		end: targetEntries.length,
		low: 1,
		high: 0
	});
	else {
		const first = anchors[0];
		if (first && first.index > 0) segments.push({
			start: 0,
			end: first.index,
			low: 1,
			high: first.weight - 1
		});
		for (let index = 0; index < anchors.length - 1; index += 1) {
			const current = anchors[index];
			const next = anchors[index + 1];
			if (current && next && next.index > current.index + 1) segments.push({
				start: current.index + 1,
				end: next.index,
				low: current.weight + 1,
				high: next.weight - 1
			});
		}
		const last = anchors[anchors.length - 1];
		if (last && last.index < targetEntries.length - 1) {
			const count = targetEntries.length - 1 - last.index;
			const low = last.weight + 1;
			const maxSpan = low + count * TASK_WEIGHT_GAP;
			segments.push({
				start: last.index + 1,
				end: targetEntries.length,
				low,
				high: Math.min(MAX_WEIGHT, maxSpan)
			});
		}
	}
	for (const segment of segments) {
		const entries = targetEntries.slice(segment.start, segment.end);
		const high = entries.length > 0 && segment.high <= 0 ? Math.min(MAX_WEIGHT, (entries.length + 1) * TASK_WEIGHT_GAP) : segment.high;
		const weights = assignEven(segment.low, high, entries.length);
		entries.forEach((entry, index) => {
			assignments.set(entry.nodeId, Number(weights[index]));
		});
	}
	return assignments;
}
function planMoveTask(doc, nodeId, index, random) {
	const node = doc.nodes.get(nodeId);
	if (!node) throw new EditError("E_NODE", `No node with id ${nodeId}`, nodeId);
	const allEntries = taskEntries(doc);
	const moved = allEntries.find((entry) => entry.nodeId === nodeId);
	if (!moved || !isTaskNode(doc, node)) throw new EditError("E_INVALID_COMMAND", "The node is not a task", nodeId);
	const ordered = orderedTaskEntries(doc);
	if (!Number.isInteger(index) || index < 0 || index >= ordered.length) throw new EditError("E_INVALID_COMMAND", "Task index is out of range", nodeId);
	const selection = {
		kind: "source",
		offset: node.label?.start ?? node.block?.start ?? 0
	};
	if (ordered.findIndex((entry) => entry.nodeId === nodeId) === index) return {
		edits: [],
		selection,
		verify: noopVerify
	};
	const remaining = ordered.filter((entry) => entry.nodeId !== nodeId);
	const targetEntries = [
		...remaining.slice(0, index),
		moved,
		...remaining.slice(index)
	];
	const targetIds = targetEntries.map((entry) => entry.nodeId);
	const defaultWeights = /* @__PURE__ */ new Map();
	for (const entry of allEntries) defaultWeights.set(entry.nodeId, entry.nodeId === nodeId ? entry.defaultWeight : entry.effectiveWeight);
	const sortedDefault = sortedTaskIds(doc, defaultWeights);
	const assignments = /* @__PURE__ */ new Map();
	if (sortedDefault.join("\0") === targetIds.join("\0")) assignments.set(nodeId, null);
	else {
		const previous = index > 0 ? remaining[index - 1] : void 0;
		const next = index < remaining.length ? remaining[index] : void 0;
		let candidate = null;
		if (!previous && next) {
			const firstWeight = next.effectiveWeight;
			const top = Math.max(1, Math.floor(firstWeight / 2));
			if (top >= 1 && top < firstWeight) candidate = top;
		} else if (previous && !next) {
			const bottom = previous.effectiveWeight + TASK_WEIGHT_GAP;
			if (Number.isSafeInteger(bottom) && bottom <= MAX_WEIGHT) candidate = bottom;
		} else if (previous && next) {
			if (next.effectiveWeight - previous.effectiveWeight >= 2) {
				const middle = previous.effectiveWeight + Math.floor((next.effectiveWeight - previous.effectiveWeight) / 2);
				if (middle > previous.effectiveWeight && middle < next.effectiveWeight) candidate = middle;
			}
		}
		if (candidate === null) {
			const rebalanced = rebalanceAssignments(targetEntries, nodeId);
			for (const [id, weight] of rebalanced) assignments.set(id, weight);
		} else assignments.set(nodeId, candidate);
	}
	const proposedWeights = /* @__PURE__ */ new Map();
	for (const entry of allEntries) {
		const assigned = assignments.get(entry.nodeId);
		proposedWeights.set(entry.nodeId, assigned === void 0 ? entry.effectiveWeight : assigned === null ? entry.defaultWeight : assigned);
	}
	if (sortedTaskIds(doc, proposedWeights).join("\0") !== targetIds.join("\0")) throw new EditError("E_SHAPE", "The task move did not produce the target order");
	const referenced = referencedIdentitySet(doc);
	const taken = new Set(doc.identities.keys());
	const randomSource = random ?? Math.random;
	const edits = [];
	for (const [id, weight] of assignments) {
		const taskNode = doc.nodes.get(id);
		if (!taskNode) continue;
		const edit = planMarkerEdit(doc, taskNode, weight, referenced.has(taskNode.identity?.id ?? ""), randomSource, taken);
		if (edit) edits.push(edit);
	}
	return {
		edits,
		selection,
		verify(next) {
			if (orderedTaskEntries(next).map((entry) => entry.nodeId).join("\0") !== targetIds.join("\0")) throw new EditError("E_SHAPE", "The task order did not survive parsing");
		}
	};
}
// src/commands.ts
function applyCommand(doc, command) {
	const plan = planCommand(doc, command);
	const { text, starts } = applySplices(doc.source, plan.edits);
	const { document: next, tree } = parseDocument(text);
	const issues = validateDocument(next);
	if (issues.length) throw new EditError("E_SHAPE", `The edit produced an invalid document: ${issues[0].message}`, issues[0].nodeId);
	const selection = plan.selection.kind === "insert" ? starts[plan.selection.edit] + plan.selection.offset : mapOffset(plan.edits, plan.selection.offset);
	plan.verify(next, selection);
	return {
		document: next,
		tree,
		edits: plan.edits,
		selection
	};
}
function planCommand(doc, command) {
	if (command.type === "deleteNodes") return planDeleteNodes(doc, command.nodes);
	if (command.type === "moveNodes") return planMoveNodes(doc, command.nodes, command.parent, command.index);
	if (command.type === "createGroup") return planCreateGroup(doc, command.nodes, command.label, command.random);
	if (command.type === "deleteGroup") return planDeleteGroup(doc, command.groupIndex);
	if (command.type === "setGroupLabel") return planSetGroupLabel(doc, command.groupIndex, command.text);
	if (command.type === "createEdge") return planCreateEdge(doc, command.from, command.to, command.label ?? null, command.random);
	if (command.type === "deleteEdge") return planDeleteEdge(doc, command.from, command.to);
	if (command.type === "setEdgeLabel") return planSetEdgeLabel(doc, command.from, command.to, command.label);
	if (command.type === "setLayout") return planSetLayout(doc, command.layout, command.node);
	if (command.type === "moveTask") return planMoveTask(doc, command.node, command.index, command.random);
	if (command.type === "setTaskPanel") return planSetTaskPanel(doc, {
		open: command.open,
		hideCompleted: command.hideCompleted
	}, command.node);
	const node = nodeOf(doc, command.node);
	switch (command.type) {
		case "setLabel": return planSetLabel(doc, node, command.text);
		case "setNotes": return planSetNotes(doc, node, command.text);
		case "createRootHeading": return planCreateRootHeading(doc, node, command.text);
		case "insertChild": return planInsert(doc, node, command.text ?? "", "child");
		case "insertSibling": return planInsert(doc, node, command.text ?? "", "sibling");
		case "insertBlock": return planInsertBlock(doc, node, command.text, command.random);
		case "delete": return planDelete(doc, node);
		case "outdent": return planOutdent(doc, node);
		case "move": return planMove(doc, node, command.parent, command.index);
		case "toggleCheck": return planToggleCheck(doc, node);
	}
}
function planSetLabel(doc, node, raw) {
	requireCapability(node, "editLabel");
	if (!node.label) throw new EditError("E_LABEL", "The node has no editable label", node.id);
	const text = cleanLabel(raw);
	let insert;
	let expected;
	if (node.kind === "heading" || node.kind === "root") {
		assertSingleLine(node, text);
		insert = headingLabelInsertion(doc, node, text);
		expected = text;
	} else {
		insert = formatListText(node, text, lineEnding(doc.source));
		expected = insert;
	}
	const blockStart = node.block?.start;
	return {
		edits: [{
			from: node.label.start,
			to: node.label.end,
			insert
		}],
		selection: {
			kind: "insert",
			edit: 0,
			offset: insert.length
		},
		verify(next) {
			if (contentNodeCount(next) !== contentNodeCount(doc)) throw shape("The node count changed");
			const found = blockStart == null ? void 0 : nodeByBlockStart(next, blockStart);
			if (!found || found.kind !== node.kind || found.parent !== node.parent) throw shape("The edited node changed shape");
			if (!found.label || next.source.slice(found.label.start, found.label.end) !== expected) throw shape("The label did not survive parsing");
		}
	};
}
function headingLabelInsertion(doc, node, text) {
	if (!node.label || node.label.start !== node.label.end) return text;
	const before = doc.source[node.label.start - 1];
	const after = doc.source[node.label.start];
	return before === "#" && after !== " " && after !== "	" ? ` ${text}` : text;
}
function planSetNotes(doc, node, raw) {
	if (!node.capabilities.editNotes) throw new EditError("E_CAPABILITY", "The node cannot hold notes", node.id);
	const text = normalizeNoteText(raw);
	const offset = noteAnchor(node);
	const notes = [...node.notes].toSorted((a, b) => a.range.start - b.range.start);
	let edits;
	if (!text) edits = noteCuts(doc.source, notes).map((cut) => ({
		from: cut.start,
		to: cut.end,
		insert: ""
	}));
	else if (notes.length === 1 && notes[0]?.fence && notesText(doc, node) === text) edits = [];
	else {
		const ending = lineEnding(doc.source);
		const position = notesInsertion(doc, node);
		const fence = fenceText(text, contentIndent(node), ending);
		const atLineStart = position === 0 || doc.source[position - 1] === "\n";
		let insert = atLineStart ? fence : ending + fence;
		if (atLineStart || position < doc.source.length) insert += ending;
		edits = [{
			from: position,
			to: position,
			insert
		}];
		for (const cut of noteCuts(doc.source, notes)) edits.push({
			from: cut.start,
			to: cut.end,
			insert: ""
		});
	}
	const verify = (next) => verifyNotes(doc, node, next, text, edits);
	return {
		edits,
		selection: {
			kind: "source",
			offset
		},
		verify
	};
}
function noteAnchor(node) {
	return node.label?.start ?? node.block?.start ?? 0;
}
function notesInsertion(doc, node) {
	if (node.kind === "root" && !node.block) {
		const first = node.children.length ? doc.nodes.get(node.children[0]) : void 0;
		return first?.block ? lineStart(doc.source, first.block.start) : doc.source.length;
	}
	const anchor = node.label?.end ?? node.block?.start ?? 0;
	const end = lineEnd(doc.source, anchor);
	if (end >= doc.source.length) return doc.source.length;
	return end + newlineLengthAt(doc.source, end);
}
function noteCuts(source, notes) {
	const cuts = notes.map((note) => noteCut(source, note.range)).toSorted((a, b) => a.start - b.start);
	const merged = [];
	for (const cut of cuts) {
		const last = merged.at(-1);
		if (last && cut.start <= last.end) last.end = Math.max(last.end, cut.end);
		else merged.push({ ...cut });
	}
	return merged;
}
function noteCut(source, range) {
	let start = lineStart(source, range.start);
	let end = lineEnd(source, range.end);
	const newline = newlineLengthAt(source, end);
	if (newline) end += newline;
	if (end < source.length) {
		const after = lineEnd(source, end);
		if (!source.slice(end, after).trim()) end = after + newlineLengthAt(source, after);
	} else if (start > 0) {
		const before = lineStart(source, start - 1);
		if (!source.slice(before, start).trim()) start = before;
	}
	return {
		start,
		end
	};
}
function fenceText(text, indent, ending) {
	const fence = "`".repeat(fenceLength(text));
	const lines = text.split("\n").map((line) => line ? indent + line : "");
	return [
		indent + fence + "markmap-note",
		...lines,
		indent + fence
	].join(ending);
}
function fenceLength(text) {
	let longest = 0;
	for (const run of text.match(/`+/gu) ?? []) longest = Math.max(longest, run.length);
	return Math.max(3, longest + 1);
}
function verifyNotes(doc, node, next, text, edits) {
	const found = node.block ? nodeByBlockStart(next, mapOffset(edits, node.block.start)) : next.nodes.get(next.root);
	const sameChildren = found !== void 0 && found.children.length === node.children.length && found.children.every((id, index) => id === node.children[index]);
	const notes = found ? found.notes : [];
	const sameNotes = text ? notes.length === 1 && notes[0]?.fence === true : notes.length === 0;
	const sameText = !text || found !== void 0 && notesText(next, found) === text;
	if (!found || contentNodeCount(next) !== contentNodeCount(doc) || !sameChildren || !sameNotes || !sameText) throw shape("The note change did not survive parsing");
}
function rootHeadingRefusal(doc, nodeId) {
	const policy = doc.rootPolicy;
	if (policy.kind === "source-heading") return new EditError("E_ROOT_EXISTS", "The document already has a root heading", nodeId);
	if (policy.kind === "title" && !policy.canCreateHeading) return new EditError("E_ROOT_TITLE", "Merge the body under one H1 to give the map a body root", nodeId);
	if (!policy.canCreateHeading) return new EditError("E_ROOT_H1", "Add a frontmatter title or group the document under one H1", nodeId);
	return null;
}
function bodyContentStart(doc) {
	const source = doc.source;
	let offset = doc.rootPolicy.bodyStart;
	while (offset < source.length) {
		const end = lineEnd(source, offset);
		if (source.slice(offset, end).trim()) return offset;
		offset = end + newlineLengthAt(source, end);
	}
	return source.length;
}
function planCreateRootHeading(doc, node, raw) {
	if (node.kind !== "root") throw new EditError("E_CAPABILITY", "Only the root can create a root heading", node.id);
	const refusal = rootHeadingRefusal(doc, node.id);
	if (refusal) throw refusal;
	const text = cleanLabel(raw);
	if (!text) throw new EditError("E_LABEL", "The label cannot be empty", node.id);
	assertSingleLine(node, text);
	const line = headingLine(1, text);
	const ending = lineEnding(doc.source);
	const position = bodyContentStart(doc);
	let edits;
	let selectionOffset;
	if (position === doc.source.length) {
		const inserted = insertLine(doc.source, position, line, ending);
		edits = [{
			from: position,
			to: position,
			insert: inserted.insert
		}];
		selectionOffset = inserted.leading + 2;
	} else {
		edits = [{
			from: position,
			to: position,
			insert: line + ending + ending
		}];
		selectionOffset = 2;
	}
	const verify = (next, selection) => {
		if (contentNodeCount(next) !== contentNodeCount(doc) + 1) throw shape("The root heading changed the content node count");
		const created = nodeByLabelStart(next, selection);
		if (!created || created.id !== next.root || created.kind !== "root" || created.level !== 1 || !created.block || !created.label || next.source.slice(created.label.start, created.label.end) !== text) throw shape("The first node is not an editable root heading");
		const expected = [created.id];
		for (const id of doc.order) {
			if (id === doc.root) continue;
			const old = doc.nodes.get(id);
			if (!old?.block) throw shape("The original node has no block");
			const found = nodeByBlockStart(next, mapOffset(edits, old.block.start));
			if (!found) throw shape("The original node did not survive the root heading");
			expected.push(found.id);
			if (old.parent === doc.root) {
				if (found.parent !== created.id) throw shape("The original node is not a child of the new root");
			} else {
				const oldParent = old.parent ? doc.nodes.get(old.parent) : void 0;
				const newParent = found.parent ? next.nodes.get(found.parent) : void 0;
				if (!oldParent?.block || !newParent?.block || newParent.block.start !== mapOffset(edits, oldParent.block.start)) throw shape("The original parent edge changed");
			}
		}
		if (expected.join("\0") !== next.order.join("\0")) throw shape("The original node order changed");
	};
	return {
		edits,
		selection: {
			kind: "insert",
			edit: 0,
			offset: selectionOffset
		},
		verify
	};
}
function headingContentInsertion(doc, node) {
	for (const id of node.children) {
		const child = doc.nodes.get(id);
		if (child?.kind === "heading" && child.block) return child.block.start;
	}
	return node.block?.end ?? doc.source.length;
}
function headingListLine(doc, node, text, ending) {
	const indent = childListIndent(doc, node);
	const marker = childMarker(doc, node);
	return {
		line: listLine(indent, marker, text, ending),
		markerLength: indent.length + marker.length + 1
	};
}
function planInsert(doc, node, raw, mode) {
	requireCapability(node, mode === "child" ? "addChild" : "addSibling");
	const ending = lineEnding(doc.source);
	const text = cleanLabel(raw);
	let position;
	let line;
	let markerLength;
	let parentId;
	let expectedKind = "listItem";
	let expectedLevel = 0;
	if (node.kind === "root") {
		parentId = node.id;
		if (node.block) {
			if (node.level === 1) {
				position = node.block.end;
				expectedKind = "heading";
				expectedLevel = 2;
				assertSingleLine(node, text);
				line = headingLine(expectedLevel, text);
				markerLength = expectedLevel + 1;
			} else {
				position = headingContentInsertion(doc, node);
				const list = headingListLine(doc, node, text, ending);
				line = list.line;
				markerLength = list.markerLength;
			}
		} else {
			const last = node.children.length ? doc.nodes.get(node.children[node.children.length - 1]) : void 0;
			if (last?.kind === "heading" && (last.level === 1 || last.level === 2)) {
				position = doc.source.length;
				expectedKind = "heading";
				expectedLevel = last.level;
				assertSingleLine(node, text);
				line = headingLine(expectedLevel, text);
				markerLength = expectedLevel + 1;
			} else if (last?.kind === "heading") {
				position = headingContentInsertion(doc, node);
				const list = headingListLine(doc, node, text, ending);
				line = list.line;
				markerLength = list.markerLength;
			} else {
				position = doc.source.length;
				const indent = last?.kind === "listItem" ? last.list?.indent ?? "" : "";
				const marker = last?.kind === "listItem" ? last.list?.marker ?? "-" : "-";
				line = listLine(indent, marker, text, ending);
				markerLength = indent.length + marker.length + 1;
			}
		}
	} else if (node.kind === "heading") {
		if (!node.block) throw shape("The heading has no block");
		const level = mode === "sibling" ? node.level : node.level + 1;
		if (level <= 2) {
			position = node.block.end;
			expectedKind = "heading";
			expectedLevel = level;
			assertSingleLine(node, text);
			line = headingLine(level, text);
			markerLength = level + 1;
			parentId = mode === "sibling" ? node.parent ?? node.id : node.id;
		} else {
			const parent = mode === "sibling" ? node.parent ? doc.nodes.get(node.parent) : void 0 : node;
			if (!parent || parent.kind !== "heading" && parent.kind !== "root") throw shape("The list fallback has no heading parent");
			position = headingContentInsertion(doc, parent);
			const list = headingListLine(doc, parent, text, ending);
			line = list.line;
			markerLength = list.markerLength;
			parentId = parent.id;
		}
	} else {
		if (!node.block || !node.list) throw shape("The list item has no block");
		position = node.block.end;
		const indent = mode === "sibling" ? node.list.indent : childIndent(doc, node);
		const marker = mode === "sibling" ? node.list.marker : childMarker(doc, node);
		line = listLine(indent, marker, text, ending);
		markerLength = indent.length + marker.length + 1;
		parentId = mode === "sibling" ? node.parent ?? node.id : node.id;
	}
	const inserted = insertLine(doc.source, position, line, ending);
	const expectedLabel = line.slice(markerLength);
	return {
		edits: [{
			from: position,
			to: position,
			insert: inserted.insert
		}],
		selection: {
			kind: "insert",
			edit: 0,
			offset: inserted.leading + markerLength
		},
		verify(next, selection) {
			if (contentNodeCount(next) !== contentNodeCount(doc) + 1) throw shape("The node count did not grow");
			const created = nodeByLabelStart(next, selection);
			if (!created || created.kind !== expectedKind || created.parent !== parentId) throw shape("The new node landed in the wrong place");
			if (expectedKind === "heading" && created.level !== expectedLevel) throw shape("The new heading has the wrong level");
			if (!created.label || next.source.slice(created.label.start, created.label.end) !== expectedLabel) throw shape("The new label did not survive parsing");
		}
	};
}
function normalizeBlockText(raw, ending) {
	const trimmed = raw.replace(/\r\n?/g, "\n").replace(/^(?:[ \t]*\n)+/u, "").replace(/(?:\n[ \t]*)+$/u, "");
	return ending === "\n" ? trimmed : trimmed.replace(/\n/g, ending);
}
function contentRootNode(doc) {
	const root = doc.nodes.get(doc.root);
	if (!root) return void 0;
	if (root.block) return root;
	return root.children.map((id) => doc.nodes.get(id)).find((child) => Boolean(child?.block));
}
function removeRanges(text, ranges) {
	let result = "";
	let last = 0;
	for (const range of ranges.toSorted((a, b) => a.start - b.start)) {
		result += text.slice(last, range.start);
		last = range.end;
	}
	return result + text.slice(last);
}
function attachLeadingNotes(moved, notes, indent, ending) {
	if (!notes.length) return moved;
	const firstBreak = moved.indexOf(ending);
	const head = firstBreak === -1 ? moved : moved.slice(0, firstBreak);
	let rest = firstBreak === -1 ? "" : moved.slice(firstBreak + ending.length);
	while (rest.startsWith(ending)) rest = rest.slice(ending.length);
	const joined = notes.join(ending + ending);
	return `${head}${ending}${ending}${indent === null ? joined : reindentList(joined, indent.length, ending)}${rest ? ending + ending + rest : ""}`;
}
function planInsertBlock(doc, node, raw, random) {
	requireCapability(node, "addChild");
	const ending = lineEnding(doc.source);
	const graphRead = readPastedGraph(doc, normalizeBlockText(raw, ending), ending, random ?? Math.random);
	const block = normalizeBlockText(graphRead.body, ending);
	if (!block.trim()) throw new EditError("E_LABEL", "The pasted text is empty", node.id);
	const fragment = parseDocument(block).document;
	const fragmentRoot = fragment.nodes.get(fragment.root);
	if (!fragmentRoot) throw shape("The pasted text has no root");
	const top = fragmentRoot.block ? fragmentRoot : fragmentRoot.children.map((id) => fragment.nodes.get(id)).find((child) => Boolean(child?.block));
	if (!top || !top.label || top.kind !== "heading" && top.kind !== "root" && top.kind !== "listItem") throw new EditError("E_SHAPE", "The pasted text has no editable node", node.id);
	const count = contentNodeCount(fragment);
	const blockStart = top.block?.start ?? 0;
	const prefixNotes = top.notes.filter((note) => note.range.end <= blockStart).toSorted((a, b) => a.range.start - b.range.start);
	if (top.kind === "heading" || top.kind === "root") {
		if (removeRanges(block.slice(0, blockStart), prefixNotes.map((note) => note.range)).trim()) throw new EditError("E_SHAPE", "The pasted prefix has content that cannot become a note", node.id);
	}
	const leading = prefixNotes.map((note) => block.slice(note.range.start, note.range.end));
	const body = top.kind === "heading" || top.kind === "root" ? block.slice(blockStart) : block;
	const prefixTexts = prefixNotes.map((note) => normalizeNoteText(noteText(fragment, top, note)));
	const prefixFences = prefixNotes.map((note) => note.fence);
	let converted;
	let moved;
	if (top.kind === "heading" || top.kind === "root") {
		if (node.kind === "listItem") {
			const indent = childIndent(doc, node);
			converted = headingsToList(body, indent, doc.unit, ending);
			moved = attachLeadingNotes(converted, leading, indent + "  ", ending);
		} else {
			converted = shiftHeadings(body, (node.kind === "root" ? node.block ? node.level : 0 : node.level) + 1 - top.level, ending);
			moved = attachLeadingNotes(converted, leading, null, ending);
		}
	} else {
		if (!top.list) throw shape("The pasted list item has no list info");
		converted = reindentList(body, (node.kind === "listItem" ? childIndent(doc, node) : "").length - top.list.indent.length, ending);
		moved = converted;
	}
	const convertedDoc = parseDocument(converted).document;
	const convertedRoot = contentRootNode(convertedDoc);
	const bodyNotes = convertedRoot?.notes ?? [];
	const bodyTexts = convertedRoot ? bodyNotes.map((note) => normalizeNoteText(noteText(convertedDoc, convertedRoot, note))) : [];
	const bodyFences = bodyNotes.map((note) => note.fence);
	const movedDoc = parseDocument(moved).document;
	const movedNotes = contentRootNode(movedDoc)?.notes ?? [];
	const expectedTexts = [...prefixTexts, ...bodyTexts];
	const expectedFences = [...prefixFences, ...bodyFences];
	if (movedNotes.length !== expectedTexts.length) throw shape("The moved root notes changed");
	const position = node.block ? node.block.end : doc.source.length;
	const placed = blockInsertion(doc.source, position, moved, ending);
	const marker = firstLineMarker(moved);
	const expected = firstLine(fragment.source, top.label.start).replace(/\r$/u, "");
	const emptyRoot = node.kind === "root" && !node.block && node.children.length === 0;
	const edits = [{
		from: position,
		to: position,
		insert: placed.insert
	}];
	if (graphRead.edges.length > 0 || graphRead.groups.length > 0) edits.push(mergeGraphSplice(doc.source, doc, graphRead.edges, graphRead.groups, ending));
	return {
		edits,
		selection: {
			kind: "insert",
			edit: 0,
			offset: placed.leading + marker
		},
		verify(next, selection) {
			const created = nodeByLabelStart(next, selection);
			if (!created) throw shape("The pasted root did not survive parsing");
			if (created.parent !== node.id && !(emptyRoot && created.id === next.root)) throw shape("The pasted subtree landed in the wrong place");
			if (countSubtree(next, created) !== count) throw shape("The pasted subtree changed shape");
			if (contentNodeCount(next) !== contentNodeCount(doc) + count) throw shape("The pasted content changed the node count");
			const insertedStart = selection - marker;
			if (next.source.slice(insertedStart, insertedStart + moved.length) !== moved) throw shape("The pasted block changed");
			const target = next.nodes.get(node.id);
			if (target && target.id !== created.id) {
				if (!(target.notes.length === node.notes.length && target.notes.every((note, index) => {
					const before = node.notes[index];
					return before !== void 0 && note.range.start === before.range.start && note.range.end === before.range.end && note.fence === before.fence;
				}))) throw shape("The pasted notes attached to the target");
			}
			const targetNotes = emptyRoot && created.id === next.root ? node.notes : [];
			const expectedAllTexts = [...targetNotes.map((note) => normalizeNoteText(noteText(doc, node, note))), ...expectedTexts];
			const expectedAllFences = [...targetNotes.map((note) => note.fence), ...expectedFences];
			const expectedRanges = [...targetNotes.map((note) => note.range), ...movedNotes.map((note) => ({
				start: insertedStart + note.range.start,
				end: insertedStart + note.range.end
			}))];
			if (created.notes.length !== expectedAllTexts.length) throw shape("The pasted root lost or gained notes");
			for (let index = 0; index < created.notes.length; index += 1) {
				const note = created.notes[index];
				const range = expectedRanges[index];
				if (!note || !range || note.fence !== expectedAllFences[index]) throw shape("The pasted note fences changed");
				if (note.range.start !== range.start || note.range.end !== range.end) throw shape("The pasted note ranges changed");
				if (normalizeNoteText(noteText(next, created, note)) !== expectedAllTexts[index]) throw shape("The pasted note text changed");
				if (index >= targetNotes.length && (note.range.start < insertedStart || note.range.end > insertedStart + moved.length)) throw shape("The pasted note is outside the inserted block");
			}
			if (!created.label || firstLine(next.source, created.label.start).replace(/\r$/u, "") !== expected) throw shape("The pasted label did not survive parsing");
			const fresh = newConventionIssues(doc, next);
			if ((graphRead.edges.length > 0 || graphRead.groups.length > 0) && fresh.length > 0) throw shape(`The paste produced invalid graph metadata: ${fresh[0]?.message ?? ""}`);
		}
	};
}
function selectedSiblings(doc, ids, emptyMessage) {
	if (!ids.length) throw new EditError("E_SHAPE", emptyMessage);
	const seen = /* @__PURE__ */ new Set();
	for (const id of ids) {
		if (seen.has(id)) throw new EditError("E_SHAPE", "The node set repeats a node", id);
		seen.add(id);
	}
	const nodes = ids.map((id) => nodeOf(doc, id));
	const parentId = nodes[0].parent;
	if (parentId === null) throw new EditError("E_CAPABILITY", "The root cannot be selected", doc.root);
	if (nodes.some((node) => node.parent !== parentId)) {
		if (nodes.some((node) => node.parent === null)) throw new EditError("E_CAPABILITY", "The root cannot be selected", doc.root);
		throw new EditError("E_SHAPE", "The selected nodes have different parents", nodes[0].id);
	}
	return {
		nodes,
		parent: nodeOf(doc, parentId)
	};
}
function requireDeletable(node) {
	if (node.opaque) throw new EditError("E_CAPABILITY", "The node cannot be deleted in a batch", node.id);
}
function requireMovable(node) {
	if (node.opaque) throw new EditError("E_CAPABILITY", "The node cannot be moved in a batch", node.id);
}
function mergeCuts(cuts) {
	const merged = [];
	for (const cut of cuts.toSorted((a, b) => a.start - b.start)) {
		const last = merged.at(-1);
		if (last && cut.start <= last.end) last.end = Math.max(last.end, cut.end);
		else merged.push({
			start: cut.start,
			end: cut.end
		});
	}
	return merged;
}
function deleteSelectionOffset(doc, selection, firstIndex, lastIndex) {
	const parent = selection.parent;
	const previousId = firstIndex > 0 ? parent.children[firstIndex - 1] : void 0;
	const previousLabel = (previousId ? doc.nodes.get(previousId) : void 0)?.label;
	if (previousLabel) return previousLabel.start;
	if (parent.label) return parent.label.start;
	const nextId = parent.children[lastIndex + 1];
	const nextLabel = (nextId ? doc.nodes.get(nextId) : void 0)?.label;
	if (nextLabel) return nextLabel.start;
	return doc.source.length;
}
function planDelete(doc, node) {
	requireCapability(node, "delete");
	if (!node.block || !node.parent) throw shape("The node cannot be removed");
	const cut = cutRange(doc.source, node.block);
	const parent = nodeOf(doc, node.parent);
	const index = parent.children.indexOf(node.id);
	const target = (index > 0 ? doc.nodes.get(parent.children[index - 1]) : void 0)?.label?.start ?? parent.label?.start ?? parent.block?.start ?? 0;
	const removed = countSubtree(doc, node);
	const removal = removeGraphNodes(doc, subtreeIds(doc, node.id));
	const edits = [{
		from: cut.start,
		to: cut.end,
		insert: ""
	}];
	edits.push(...graphBlockSplices(doc.source, doc, removal, cut));
	edits.push(...markerRemovalSplices(doc.source, removal));
	return {
		edits,
		selection: {
			kind: "source",
			offset: target
		},
		verify(next) {
			if (contentNodeCount(next) !== contentNodeCount(doc) - removed) throw shape("The node count did not shrink");
			if (next.nodes.has(node.id)) throw shape("The removed node is still present");
			const fresh = newConventionIssues(doc, next);
			if (removal.changed && fresh.length > 0) throw shape(`The delete produced invalid graph metadata: ${fresh[0]?.message ?? ""}`);
		}
	};
}
function planDeleteNodes(doc, ids) {
	const selection = selectedSiblings(doc, ids, "The delete set is empty");
	for (const node of selection.nodes) requireDeletable(node);
	const indices = selection.nodes.map((node) => selection.parent.children.indexOf(node.id)).toSorted((left, right) => left - right);
	const target = deleteSelectionOffset(doc, selection, indices[0], indices[indices.length - 1]);
	const cuts = mergeCuts(selection.nodes.map((node) => node.block).filter((block) => Boolean(block)).map((block) => cutRange(doc.source, block)));
	const removed = selection.nodes.reduce((total, node) => total + countSubtree(doc, node), 0);
	return {
		edits: cuts.map((cut) => ({
			from: cut.start,
			to: cut.end,
			insert: ""
		})),
		selection: {
			kind: "source",
			offset: target
		},
		verify(next) {
			const vanished = selection.nodes.every((node) => !next.nodes.has(node.id));
			if (contentNodeCount(next) !== contentNodeCount(doc) - removed || !vanished) throw shape("The batch delete did not survive parsing");
		}
	};
}
function planOutdent(doc, node) {
	requireCapability(node, "outdent");
	if (!node.block || !node.parent) throw shape("The node cannot be outdented");
	const parent = nodeOf(doc, node.parent);
	const grand = parent.parent ? doc.nodes.get(parent.parent) : void 0;
	if (!grand) throw new EditError("E_CAPABILITY", "The node has no grandparent", node.id);
	const ending = lineEnding(doc.source);
	const cut = cutRange(doc.source, node.block);
	const blockText = doc.source.slice(node.block.start, node.block.end);
	let moved;
	if (node.kind === "listItem" && parent.kind === "listItem") {
		if (!node.list || !parent.list) throw shape("The list item has no list info");
		moved = dedentList(blockText, node.list.indent, parent.list.indent, ending);
	} else if (node.kind === "heading" && parent.kind === "heading") moved = dedentHeadings(doc, node, node.level - parent.level, ending);
	else throw new EditError("E_CAPABILITY", "The node cannot be outdented", node.id);
	const markerLength = firstLineMarker(moved);
	let target = parent.block ? parent.block.end : 0;
	const newline = newlineLengthAt(doc.source, target);
	if (newline) target += newline;
	if (target > cut.start && target < cut.end) throw shape("The move target is inside the source block");
	const before = target === cut.end ? cut.start - 1 : target - 1;
	const atLineStart = before < 0 || doc.source[before] === "\n";
	const following = target < doc.source.length || target === doc.source.length && doc.source.endsWith(ending);
	const placed = placeBlock(moved, ending, atLineStart, following);
	return {
		edits: [{
			from: cut.start,
			to: cut.end,
			insert: ""
		}, {
			from: target,
			to: target,
			insert: placed.insert
		}],
		selection: {
			kind: "insert",
			edit: 1,
			offset: placed.leading + markerLength
		},
		verify(next, selection) {
			if (contentNodeCount(next) !== contentNodeCount(doc)) throw shape("The node count changed");
			const found = nodeByLabelStart(next, selection);
			if (!found || found.parent !== grand.id) throw shape("The outdented node has the wrong parent");
			if (!found.label || labelText(doc, node) !== next.source.slice(found.label.start, found.label.end)) throw shape("The outdented label changed");
		}
	};
}
function childHeadingLevel(parent) {
	if (parent.kind === "root") return parent.block ? parent.level + 1 : 1;
	return parent.level + 1;
}
function childListIndent(doc, parent) {
	for (const id of parent.children) {
		const child = doc.nodes.get(id);
		if (child?.kind === "listItem" && child.list) return child.list.indent;
	}
	if (parent.kind !== "listItem" || !parent.list) return "";
	const unit = doc.unit;
	const indent = parent.list.indent;
	if (unit === "	" || unit.length >= parent.list.marker.length + 1) return indent + unit;
	return indent + " ".repeat(parent.list.marker.length + 1);
}
function reindentListTo(text, fromIndent, toIndent, ending) {
	if (fromIndent === toIndent) return text;
	return text.split(ending).map((line) => {
		if (!line.trim()) return line;
		if (!line.startsWith(fromIndent)) return line;
		return toIndent + line.slice(fromIndent.length);
	}).join(ending);
}
function trimBlockEdges(block, ending) {
	const lines = block.split(ending);
	while (!lines[0]?.trim()) lines.shift();
	while (!lines[lines.length - 1]?.trim()) lines.pop();
	return lines.join(ending);
}
function cutForMove(source, node, block) {
	const cut = cutRange(source, block);
	if (node.kind !== "listItem") return cut;
	if (cut.end >= source.length) {
		const start = lineStart(source, cut.start);
		if (start === 0) return cut;
		const previous = lineStart(source, start - 1);
		if (!source.slice(previous, start).trim()) return {
			start: previous,
			end: cut.end
		};
		return cut;
	}
	const end = lineEnd(source, cut.end);
	if (source.slice(cut.end, end).trim()) return cut;
	return {
		start: cut.start,
		end: end + newlineLengthAt(source, end)
	};
}
function hasBlankBefore(source, position) {
	return /(?:\r?\n)[ \t]*(?:\r?\n)$/u.test(source.slice(0, position));
}
function nextTextStartsWithHeading(source, position) {
	const rest = source.slice(position).replace(/^(?:[ \t]*(?:\r\n|\n))*/u, "");
	return /^#{1,6}(?:[ \t]|$)/u.test(rest);
}
function isInSubtree(doc, ancestorId, id) {
	let cursor = doc.nodes.get(id);
	while (cursor) {
		if (cursor.id === ancestorId) return true;
		cursor = cursor.parent ? doc.nodes.get(cursor.parent) : void 0;
	}
	return false;
}
function planMove(doc, node, parentId, index) {
	requireCapability(node, "move");
	if (node.opaque || node.kind === "opaque" || !node.block) throw new EditError("E_CAPABILITY", "The node cannot be moved", node.id);
	const parent = nodeOf(doc, parentId);
	if (parent.opaque || parent.kind === "opaque" || !parent.capabilities.addChild) throw new EditError("E_CAPABILITY", "The target cannot hold a child", parent.id);
	if (isInSubtree(doc, node.id, parent.id)) throw new EditError("E_CYCLE", "A node cannot move under its own subtree", node.id);
	if (!Number.isInteger(index) || index < 0) throw new EditError("E_SHAPE", "The move index is invalid", node.id);
	const siblings = parent.children.filter((id) => id !== node.id);
	if (index > siblings.length) throw new EditError("E_SHAPE", "The move index is outside the target", node.id);
	if (node.parent === parent.id && parent.children.indexOf(node.id) === index) return {
		edits: [],
		selection: {
			kind: "source",
			offset: node.label?.start ?? node.block.start
		},
		verify() {}
	};
	const list = node.list;
	if (node.kind === "listItem" && !list) throw shape("The list item has no list info");
	const previous = index > 0 ? doc.nodes.get(siblings[index - 1]) : void 0;
	const next = index < siblings.length ? doc.nodes.get(siblings[index]) : void 0;
	const ending = lineEnding(doc.source);
	const block = doc.source.slice(node.block.start, node.block.end);
	let moved;
	if (node.kind === "heading") {
		if (parent.kind === "listItem") moved = headingsToList(block, childIndent(doc, parent), doc.unit, ending);
		else moved = shiftHeadings(block, childHeadingLevel(parent) - node.level, ending);
	} else if (node.kind === "listItem" && list) {
		if (parent.kind === "listItem") moved = reindentListTo(block, list.indent, childListIndent(doc, parent), ending);
		else if (previous?.kind === "heading") {
			if (labelText(doc, node).includes("\n")) throw new EditError("E_LABEL", "A heading label cannot contain a line break", node.id);
			moved = listToHeadings(block, childHeadingLevel(parent), ending);
		} else moved = reindentListTo(block, list.indent, childListIndent(doc, parent), ending);
	} else throw new EditError("E_CAPABILITY", "The node cannot be moved", node.id);
	let position;
	if (next?.block) position = next.block.start;
	else if (previous?.block) position = previous.block.end + newlineLengthAt(doc.source, previous.block.end);
	else if (parent.block) position = parent.block.end + newlineLengthAt(doc.source, parent.block.end);
	else position = doc.source.length;
	const cut = cutForMove(doc.source, node, node.block);
	let gapEnd = position;
	while (gapEnd < doc.source.length) {
		const end = lineEnd(doc.source, gapEnd);
		if (doc.source.slice(gapEnd, end).trim()) break;
		gapEnd = end + newlineLengthAt(doc.source, end);
	}
	if (position < cut.end && gapEnd > cut.start) gapEnd = cut.start;
	const gap = gapEnd - position;
	let text = trimBlockEdges(moved, ending);
	const startsHeading = /^#{1,6}(?:[ \t]|$)/u.test(text);
	const blankBefore = gap === 0 && hasBlankBefore(doc.source, position);
	let leading = 0;
	if (startsHeading && parent.kind !== "listItem" && !blankBefore) {
		text = ending + text;
		leading = ending.length;
	}
	const afterCut = gapEnd >= cut.start && gapEnd <= cut.end ? cut.end : gapEnd;
	if (afterCut < doc.source.length && nextTextStartsWithHeading(doc.source, afterCut)) text += ending + ending;
	const before = position === cut.end ? cut.start - 1 : position - 1;
	const atLineStart = before < 0 || doc.source[before] === "\n";
	const following = gapEnd < doc.source.length || gapEnd === doc.source.length && doc.source.endsWith(ending);
	const placed = placeBlock(text, ending, atLineStart, following);
	const edits = [{
		from: cut.start,
		to: cut.end,
		insert: ""
	}, gap > 0 ? {
		from: position,
		to: gapEnd,
		insert: placed.insert
	} : {
		from: position,
		to: position,
		insert: placed.insert
	}];
	return {
		edits,
		selection: {
			kind: "insert",
			edit: 1,
			offset: placed.leading + leading + firstLineMarker(moved)
		},
		verify(nextDoc, selection) {
			if (contentNodeCount(nextDoc) !== contentNodeCount(doc)) throw shape("The move changed the node count");
			const target = parent.block ? nodeByBlockStart(nextDoc, mapOffset(edits, parent.block.start)) : nextDoc.nodes.get(nextDoc.root);
			if (!target) throw shape("The target parent is missing");
			const found = nodeByLabelStart(nextDoc, selection);
			if (!found || found.parent !== target.id) throw shape("The moved node has the wrong parent");
			if (target.children.indexOf(found.id) !== index) throw shape("The moved node has the wrong order");
			if (!found.label || labelText(doc, node) !== nextDoc.source.slice(found.label.start, found.label.end)) throw shape("The moved label changed");
		}
	};
}
function moveNodeBlock(doc, node, range, parent, afterHeading, ending) {
	const block = doc.source.slice(range.start, range.end);
	if (node.kind === "heading") return {
		text: trimBlockEdges(parent.kind === "listItem" ? headingsToList(block, childIndent(doc, parent), doc.unit, ending) : shiftHeadings(block, childHeadingLevel(parent) - node.level, ending), ending),
		heading: parent.kind !== "listItem"
	};
	const indent = node.list?.indent ?? /^[ \t]*/u.exec(block)?.[0] ?? "";
	if (parent.kind === "listItem") return {
		text: trimBlockEdges(reindentListTo(block, indent, childListIndent(doc, parent), ending), ending),
		heading: false
	};
	if (afterHeading) {
		if (labelText(doc, node).includes("\n")) throw new EditError("E_LABEL", "A heading label cannot contain a line break", node.id);
		return {
			text: trimBlockEdges(listToHeadings(block, childHeadingLevel(parent), ending), ending),
			heading: true
		};
	}
	return {
		text: trimBlockEdges(reindentListTo(block, indent, childListIndent(doc, parent), ending), ending),
		heading: false
	};
}
function joinMovedBlocks(blocks, ending) {
	let text = blocks[0].text;
	for (let index = 1; index < blocks.length; index += 1) {
		const block = blocks[index];
		const before = blocks[index - 1];
		text += before.heading || block.heading ? ending + ending : ending;
		text += block.text;
	}
	return text;
}
function comparableLabel(doc, node) {
	return labelText(doc, node).split(/\r?\n/u).map((line) => line.trimStart()).join("\n");
}
function planMoveNodes(doc, ids, parentId, index) {
	const selection = selectedSiblings(doc, ids, "The move set is empty");
	const parent = nodeOf(doc, parentId);
	if (parent.opaque) throw new EditError("E_CAPABILITY", "The target cannot hold a child", parent.id);
	for (const node of selection.nodes) {
		requireMovable(node);
		if (isInSubtree(doc, node.id, parent.id)) throw new EditError("E_CYCLE", "A node cannot move under its own subtree", node.id);
	}
	if (!Number.isInteger(index) || index < 0) throw new EditError("E_SHAPE", "The move index is invalid", parent.id);
	const selected = new Set(selection.nodes.map((node) => node.id));
	const siblings = parent.children.filter((id) => !selected.has(id));
	if (index > siblings.length) throw new EditError("E_SHAPE", "The move index is outside the target", parent.id);
	const sourceParent = selection.parent;
	const orderedIds = sourceParent.children.filter((id) => selected.has(id));
	const items = orderedIds.map((id) => nodeOf(doc, id)).map((node) => ({
		node,
		block: node.block
	})).filter((item) => Boolean(item.block));
	const first = items[0];
	const firstBlock = doc.source.slice(first.block.start, first.block.end);
	const labelOffset = first.block.start + firstLineMarker(firstBlock);
	const destinationPrevious = index > 0 ? doc.nodes.get(siblings[index - 1]) : void 0;
	const destinationNext = index < siblings.length ? doc.nodes.get(siblings[index]) : void 0;
	let position = doc.source.length;
	if (destinationNext?.block) position = destinationNext.block.start;
	else if (destinationPrevious?.block) position = destinationPrevious.block.end + newlineLengthAt(doc.source, destinationPrevious.block.end);
	else if (parent.block) position = parent.block.end + newlineLengthAt(doc.source, parent.block.end);
	const after = [
		...siblings.slice(0, index),
		...orderedIds,
		...siblings.slice(index)
	];
	if (sourceParent.id === parent.id && after.join("\0") === parent.children.join("\0")) return {
		edits: [],
		selection: {
			kind: "source",
			offset: labelOffset
		},
		verify() {}
	};
	const ending = lineEnding(doc.source);
	let afterHeading = destinationPrevious?.kind === "heading";
	const blocks = [];
	for (const item of items) {
		const block = moveNodeBlock(doc, item.node, item.block, parent, afterHeading, ending);
		blocks.push(block);
		afterHeading = block.heading;
	}
	const moved = joinMovedBlocks(blocks, ending);
	const cuts = mergeCuts(items.map((item) => cutForMove(doc.source, item.node, item.block)));
	for (const cut of cuts) if (position > cut.start && position < cut.end) position = cut.start;
	let gapEnd = position;
	while (gapEnd < doc.source.length) {
		const end = lineEnd(doc.source, gapEnd);
		if (doc.source.slice(gapEnd, end).trim()) break;
		gapEnd = end + newlineLengthAt(doc.source, end);
	}
	for (const cut of cuts) if (gapEnd > cut.start && gapEnd <= cut.end && cut.start >= position) gapEnd = cut.start;
	const gap = gapEnd - position;
	let afterCut = gapEnd;
	for (const cut of cuts) if (gapEnd >= cut.start && gapEnd <= cut.end) afterCut = Math.max(afterCut, cut.end);
	let text = moved;
	const startsHeading = /^#{1,6}(?:[ \t]|$)/u.test(text);
	const cutAtEnd = cuts.find((cut) => cut.end === position);
	const anchor = cutAtEnd ? cutAtEnd.start : position;
	const blankBefore = gap === 0 && hasBlankBefore(doc.source, anchor);
	let leading = 0;
	if (startsHeading && parent.kind !== "listItem" && !blankBefore) {
		text = ending + text;
		leading = ending.length;
	}
	if (afterCut < doc.source.length && nextTextStartsWithHeading(doc.source, afterCut)) text += ending + ending;
	const before = cutAtEnd ? cutAtEnd.start - 1 : position - 1;
	const atLineStart = before < 0 || doc.source[before] === "\n";
	const following = gapEnd < doc.source.length || gapEnd === doc.source.length && doc.source.endsWith(ending);
	const placed = placeBlock(text, ending, atLineStart, following);
	const edits = cuts.map((cut) => ({
		from: cut.start,
		to: cut.end,
		insert: ""
	}));
	edits.push(gap > 0 ? {
		from: position,
		to: gapEnd,
		insert: placed.insert
	} : {
		from: position,
		to: position,
		insert: placed.insert
	});
	return {
		edits,
		selection: {
			kind: "insert",
			edit: cuts.length,
			offset: placed.leading + leading + firstLineMarker(blocks[0].text)
		},
		verify(next) {
			if (contentNodeCount(next) !== contentNodeCount(doc)) throw shape("The batch move changed the node count");
			if (items.length !== ids.length) throw shape("The batch move lost a selected block");
			const target = parent.block ? nodeByBlockStart(next, mapOffset(edits, parent.block.start)) : next.nodes.get(next.root);
			if (!target) throw shape("The batch move lost the target");
			const children = target.children.slice(index, index + ids.length);
			if (children.length !== ids.length) throw shape("The batch move did not place every moved node");
			for (let offset = 0; offset < items.length; offset += 1) {
				const child = next.nodes.get(children[offset]);
				if (!child || child.parent !== target.id) throw shape("The moved node has the wrong parent");
				if (comparableLabel(next, child) !== comparableLabel(doc, items[offset].node)) throw shape("The moved label changed");
				if (countSubtree(next, child) !== countSubtree(doc, items[offset].node)) throw shape("The moved subtree changed");
			}
		}
	};
}
function planToggleCheck(doc, node) {
	requireCapability(node, "toggleCheck");
	if (!node.block || !node.label) throw shape("The task has no block");
	const line = doc.source.slice(node.block.start, lineEnd(doc.source, node.block.start));
	const match = /^([ \t]*(?:[-+*]|\d{1,9}[.)])[ \t]+)(\[[ xX]\])/.exec(line);
	if (!match) throw shape("The task checkbox is missing");
	const from = node.block.start + match[1].length;
	const insert = match[2] === "[ ]" ? "[x]" : "[ ]";
	return {
		edits: [{
			from,
			to: from + 3,
			insert
		}],
		selection: {
			kind: "source",
			offset: node.label.start
		},
		verify(next, selection) {
			if (contentNodeCount(next) !== contentNodeCount(doc)) throw shape("The node count changed");
			const found = nodeByLabelStart(next, selection);
			if (!found || found.block?.start !== node.block?.start) throw shape("The task changed shape");
		}
	};
}
function nodeOf(doc, id) {
	const node = doc.nodes.get(id);
	if (!node) throw new EditError("E_NODE", `No node with id ${id}`, id);
	return node;
}
function requireCapability(node, key) {
	if (!node.capabilities[key]) throw new EditError("E_CAPABILITY", `The node does not support ${key}`, node.id);
}
function nodeByLabelStart(doc, offset) {
	for (const id of doc.order) {
		const node = doc.nodes.get(id);
		if (node?.label?.start === offset) return node;
	}
}
function nodeByBlockStart(doc, offset) {
	for (const id of doc.order) {
		const node = doc.nodes.get(id);
		if (node?.block?.start === offset) return node;
	}
}
function countSubtree(doc, node) {
	let count = 1;
	for (const id of node.children) {
		const child = doc.nodes.get(id);
		if (child) count += countSubtree(doc, child);
	}
	return count;
}
function resolveNode(doc, ref) {
	const direct = doc.nodes.get(ref);
	if (direct) return direct;
	const targetId = doc.identities.get(ref);
	if (targetId !== void 0) return doc.nodes.get(targetId);
}
function resolveIdentity(doc, ref) {
	if (ref === "root" || ref === doc.root) return "root";
	const node = doc.nodes.get(ref);
	if (node && node.identity && node.identity.range !== null) return node.identity.id;
	return ref;
}
function nodeLineInsertOffset(source, blockStart) {
	let end = lineEnd(source, blockStart);
	if (end > blockStart && source[end - 1] === "\r") end -= 1;
	while (end > blockStart && (source[end - 1] === " " || source[end - 1] === "	")) end -= 1;
	return end;
}
function hasGraphIssue(doc) {
	for (const issue of doc.conventionIssues) if (issue.code === "E_GRAPH") return true;
	return false;
}
function hasConventionIssue(doc) {
	for (const issue of doc.conventionIssues) if (issue.code === "E_GRAPH" || issue.code === "E_IDENTITY") return true;
	return false;
}
function planCreateEdge(doc, fromRef, toRef, rawLabel, random) {
	if (hasGraphIssue(doc)) throw new EditError("E_SHAPE", "The document graph metadata is invalid");
	const fromNode = resolveNode(doc, fromRef);
	if (!fromNode) throw new EditError("E_NODE", "The source node does not exist", fromRef);
	const toNode = resolveNode(doc, toRef);
	if (!toNode) throw new EditError("E_NODE", "The target node does not exist", toRef);
	if (fromNode.opaque || !fromNode.block) throw new EditError("E_CAPABILITY", "The node does not support relationship edges", fromNode.id);
	if (toNode.opaque || !toNode.block) throw new EditError("E_CAPABILITY", "The node does not support relationship edges", toNode.id);
	if (fromNode.id === toNode.id) throw new EditError("E_SHAPE", "Self-loops are not supported");
	const label = rawLabel && rawLabel.trim().length > 0 ? rawLabel.trim() : null;
	if (label && (label.includes("<!--") || label.includes("-->"))) throw new EditError("E_SHAPE", "The edge label cannot contain HTML comments");
	const taken = new Set(doc.identities.keys());
	for (const id of doc.order) {
		const identity = doc.nodes.get(id)?.identity;
		if (identity && identity.range !== null) taken.add(identity.id);
	}
	const splices = [];
	let fromIdentity;
	if (fromNode.id === doc.root) fromIdentity = "root";
	else if (fromNode.identity && fromNode.identity.range !== null) fromIdentity = fromNode.identity.id;
	else {
		const minted = mintIdentity(taken, random ?? Math.random);
		if (!minted) throw new EditError("E_SHAPE", "No node identity characters remain");
		fromIdentity = minted;
		taken.add(minted);
		const end = nodeLineInsertOffset(doc.source, fromNode.block.start);
		splices.push({
			from: end,
			to: end,
			insert: ` <!-- ^${minted} -->`
		});
	}
	let toIdentity;
	if (toNode.id === doc.root) toIdentity = "root";
	else if (toNode.identity && toNode.identity.range !== null) toIdentity = toNode.identity.id;
	else {
		const minted = mintIdentity(taken, random ?? Math.random);
		if (!minted) throw new EditError("E_SHAPE", "No node identity characters remain");
		toIdentity = minted;
		taken.add(minted);
		const end = nodeLineInsertOffset(doc.source, toNode.block.start);
		splices.push({
			from: end,
			to: end,
			insert: ` <!-- ^${minted} -->`
		});
	}
	if (doc.graph.edges.some((edge) => edge.from === fromIdentity && edge.to === toIdentity)) throw new EditError("E_SHAPE", "An edge already exists between these nodes");
	const nextEdge = {
		from: fromIdentity,
		to: toIdentity,
		label
	};
	const nextGraph = {
		edges: [...doc.graph.edges, nextEdge],
		groups: doc.graph.groups,
		block: doc.graph.block
	};
	const ending = doc.source.includes("\r\n") ? "\r\n" : "\n";
	if (doc.graph.block === null) {
		const append = appendGraphSplice(doc.source, nextGraph, ending);
		if (append) splices.push(append);
	} else splices.push({
		from: doc.graph.block.start,
		to: doc.graph.block.end,
		insert: serializeGraphBlock(nextGraph, ending)
	});
	return {
		edits: splices,
		selection: {
			kind: "source",
			offset: fromNode.label ? fromNode.label.start : fromNode.block.start
		},
		verify(next) {
			if (hasConventionIssue(next)) throw new EditError("E_SHAPE", "The created edge produced convention issues");
			const created = next.graph.edges.find((e) => e.from === fromIdentity && e.to === toIdentity);
			if (!created || created.label !== label) throw new EditError("E_SHAPE", "The created edge did not survive parsing");
		}
	};
}
function planDeleteEdge(doc, fromRef, toRef) {
	if (hasGraphIssue(doc)) throw new EditError("E_SHAPE", "The document graph metadata is invalid");
	const fromNode = resolveNode(doc, fromRef);
	const fromIdentity = resolveIdentity(doc, fromRef);
	const toIdentity = resolveIdentity(doc, toRef);
	if (!doc.graph.edges.some((edge) => edge.from === fromIdentity && edge.to === toIdentity)) throw new EditError("E_SHAPE", "The edge does not exist");
	const remainingEdges = doc.graph.edges.filter((edge) => !(edge.from === fromIdentity && edge.to === toIdentity));
	const referenced = /* @__PURE__ */ new Set();
	for (const edge of remainingEdges) {
		referenced.add(edge.from);
		referenced.add(edge.to);
	}
	for (const group of doc.graph.groups) for (const root of group.roots) referenced.add(root);
	const drop = [];
	for (const id of doc.order) {
		const identity = doc.nodes.get(id)?.identity;
		if (!identity || identity.range === null || identity.weight !== null) continue;
		if (!referenced.has(identity.id)) drop.push({
			nodeId: id,
			range: identity.range
		});
	}
	const removal = {
		graph: {
			edges: remainingEdges,
			groups: doc.graph.groups,
			block: doc.graph.block
		},
		drop,
		changed: true
	};
	const markerSplices = markerRemovalSplices(doc.source, removal);
	const graphSplices = graphBlockSplices(doc.source, doc, removal, {
		start: 0,
		end: 0
	});
	return {
		edits: [...markerSplices, ...graphSplices],
		selection: {
			kind: "source",
			offset: fromNode?.label ? fromNode.label.start : 0
		},
		verify(next) {
			if (hasConventionIssue(next)) throw new EditError("E_SHAPE", "Deleting edge produced convention issues");
			if (next.graph.edges.some((edge) => edge.from === fromIdentity && edge.to === toIdentity)) throw new EditError("E_SHAPE", "The edge was not deleted");
		}
	};
}
function planSetEdgeLabel(doc, fromRef, toRef, rawLabel) {
	if (hasGraphIssue(doc)) throw new EditError("E_SHAPE", "The document graph metadata is invalid");
	const fromNode = resolveNode(doc, fromRef);
	const fromIdentity = resolveIdentity(doc, fromRef);
	const toIdentity = resolveIdentity(doc, toRef);
	const edgeIndex = doc.graph.edges.findIndex((edge) => edge.from === fromIdentity && edge.to === toIdentity);
	if (edgeIndex === -1) throw new EditError("E_SHAPE", "The edge does not exist");
	const label = rawLabel && rawLabel.trim().length > 0 ? rawLabel.trim() : null;
	if (label && (label.includes("<!--") || label.includes("-->"))) throw new EditError("E_SHAPE", "The edge label cannot contain HTML comments");
	const nextGraph = {
		edges: doc.graph.edges.map((edge, index) => index === edgeIndex ? {
			...edge,
			label
		} : edge),
		groups: doc.graph.groups,
		block: doc.graph.block
	};
	const ending = doc.source.includes("\r\n") ? "\r\n" : "\n";
	const splices = [];
	if (doc.graph.block) splices.push({
		from: doc.graph.block.start,
		to: doc.graph.block.end,
		insert: serializeGraphBlock(nextGraph, ending)
	});
	return {
		edits: splices,
		selection: {
			kind: "source",
			offset: fromNode?.label ? fromNode.label.start : 0
		},
		verify(next) {
			if (hasConventionIssue(next)) throw new EditError("E_SHAPE", "Setting edge label produced convention issues");
			const updated = next.graph.edges.find((edge) => edge.from === fromIdentity && edge.to === toIdentity);
			if (!updated || updated.label !== label) throw new EditError("E_SHAPE", "The edge label was not updated");
		}
	};
}
function shape(message) {
	return new EditError("E_SHAPE", message);
}
function planCreateGroup(doc, nodeIds, label, random) {
	if (nodeIds.length === 0) throw new EditError("E_SHAPE", "A group must have at least one root");
	for (const id of nodeIds) if (!doc.nodes.has(id)) throw new EditError("E_NODE", `No node with id ${id}`, id);
	if (nodeIds.length > 1) {
		const commonParent = doc.nodes.get(nodeIds[0])?.parent;
		if (commonParent === null || commonParent === void 0) throw new EditError("E_SHAPE", "Group roots must share a common parent");
		if (!nodeIds.every((id) => doc.nodes.get(id)?.parent === commonParent)) throw new EditError("E_SHAPE", "Group roots must share a common parent");
		const parentNode = doc.nodes.get(commonParent);
		if (!parentNode) throw new EditError("E_SHAPE", "Group parent not found");
		const indices = nodeIds.map((id) => parentNode.children.indexOf(id));
		if (!indices.every((idx, i) => idx !== -1 && idx === indices[0] + i)) throw new EditError("E_SHAPE", "Group roots must be contiguous siblings");
	}
	const newSubtree = /* @__PURE__ */ new Set();
	for (const rootId of nodeIds) for (const id of subtreeIds(doc, rootId)) newSubtree.add(id);
	const resolve = (ref) => ref === "root" ? doc.root : doc.identities.get(ref);
	for (const existing of doc.graph.groups) for (const rootRef of existing.roots) {
		const resolved = resolve(rootRef);
		if (!resolved) continue;
		for (const id of subtreeIds(doc, resolved)) if (newSubtree.has(id)) throw new EditError("E_SHAPE", "Group subtrees overlap");
	}
	const ending = lineEnding(doc.source);
	const taken = new Set(doc.identities.keys());
	for (const node of doc.nodes.values()) if (node.identity && node.identity.range !== null) taken.add(node.identity.id);
	const rng = random ?? Math.random;
	const markerSplices = [];
	const roots = [];
	for (const id of nodeIds) {
		if (id === doc.root) {
			roots.push("root");
			continue;
		}
		const node = doc.nodes.get(id);
		if (!node || !node.block) throw new EditError("E_NODE", `Node ${id} has no block`);
		if (node.identity) roots.push(node.identity.id);
		else {
			const minted = mintIdentity(taken, rng);
			if (minted === null) throw new EditError("E_SHAPE", "No node identity characters remain");
			taken.add(minted);
			roots.push(minted);
			const lineEndOffset = lineEnd(doc.source, node.block.start);
			markerSplices.push({
				from: lineEndOffset,
				to: lineEndOffset,
				insert: ` <!-- ^${minted} -->`
			});
		}
	}
	const cleanedLabel = label ? cleanLabel(label) : "";
	if (cleanedLabel.includes("<!--") || cleanedLabel.includes("-->")) throw new EditError("E_SHAPE", "Group label cannot contain HTML comment markers");
	const newGroup = {
		roots,
		label: cleanedLabel ? cleanedLabel : null
	};
	const nextGraph = {
		edges: doc.graph.edges,
		groups: [...doc.graph.groups, newGroup],
		block: doc.graph.block
	};
	const graphSplice = doc.graph.block === null ? appendGraphSplice(doc.source, nextGraph, ending) : {
		from: doc.graph.block.start,
		to: doc.graph.block.end,
		insert: doc.source.slice(doc.graph.block.start, doc.graph.block.end).endsWith("\r\n") ? `${serializeGraphBlock(nextGraph, ending)}\r\n` : doc.source.slice(doc.graph.block.start, doc.graph.block.end).endsWith("\n") ? `${serializeGraphBlock(nextGraph, ending)}\n` : serializeGraphBlock(nextGraph, ending)
	};
	if (graphSplice === null) throw new EditError("E_SHAPE", "Failed to generate graph block");
	return {
		edits: [...markerSplices, graphSplice].toSorted((a, b) => a.from - b.from),
		selection: {
			kind: "source",
			offset: doc.nodes.get(nodeIds[0])?.label?.start ?? 0
		},
		verify(next) {
			if (next.graph.groups.length !== doc.graph.groups.length + 1) throw shape("The group was not created");
		}
	};
}
function planDeleteGroup(doc, groupIndex) {
	if (groupIndex < 0 || groupIndex >= doc.graph.groups.length) throw new EditError("E_SHAPE", "Group index out of range");
	const nextGroups = doc.graph.groups.filter((_, i) => i !== groupIndex);
	const referenced = /* @__PURE__ */ new Set();
	for (const edge of doc.graph.edges) {
		referenced.add(edge.from);
		referenced.add(edge.to);
	}
	for (const group of nextGroups) for (const root of group.roots) referenced.add(root);
	const drop = [];
	for (const id of doc.order) {
		const identity = doc.nodes.get(id)?.identity;
		if (!identity || identity.range === null || identity.weight !== null) continue;
		if (!referenced.has(identity.id)) drop.push({
			nodeId: id,
			range: identity.range
		});
	}
	const removal = {
		graph: {
			edges: doc.graph.edges,
			groups: nextGroups,
			block: doc.graph.block
		},
		drop,
		changed: true
	};
	const markerSplices = markerRemovalSplices(doc.source, removal);
	const graphSplices = graphBlockSplices(doc.source, doc, removal, {
		start: 0,
		end: 0
	});
	return {
		edits: [...markerSplices, ...graphSplices].toSorted((a, b) => a.from - b.from),
		selection: {
			kind: "source",
			offset: 0
		},
		verify(next) {
			if (next.graph.groups.length !== doc.graph.groups.length - 1) throw shape("The group was not deleted");
		}
	};
}
function planSetGroupLabel(doc, groupIndex, rawText) {
	if (groupIndex < 0 || groupIndex >= doc.graph.groups.length) throw new EditError("E_SHAPE", "Group index out of range");
	const text = cleanLabel(rawText);
	if (text.includes("<!--") || text.includes("-->")) throw new EditError("E_SHAPE", "Group label cannot contain HTML comment markers");
	const ending = lineEnding(doc.source);
	const nextGroups = doc.graph.groups.map((group, i) => i === groupIndex ? {
		...group,
		label: text ? text : null
	} : group);
	const nextGraph = {
		edges: doc.graph.edges,
		groups: nextGroups,
		block: doc.graph.block
	};
	if (doc.graph.block === null) throw new EditError("E_SHAPE", "The document has no graph block");
	return {
		edits: [{
			from: doc.graph.block.start,
			to: doc.graph.block.end,
			insert: serializeGraphBlock(nextGraph, ending)
		}],
		selection: {
			kind: "source",
			offset: 0
		},
		verify(next) {
			const updated = next.graph.groups[groupIndex];
			if (!updated || updated.label !== (text ? text : null)) throw shape("The group label was not updated");
		}
	};
}
export { EditError, appendGraphSplice, applyCommand, applySplices, copyBlock, graphBlockSplices, lineEnding, mapOffset, markerRemovalSplices, mergeGraphSplice, planCommand, planMoveTask, planSetLayout, planSetTaskPanel, readPastedGraph, removeGraphNodes, rootHeadingRefusal, subtreeIds, validateCandidate };
