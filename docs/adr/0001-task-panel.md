# Task priorities in identity comments with panel state in frontmatter

## Why

Task-marker nodes need an explicit priority that survives reloads, copies, and collaboration without adding a custom metadata format. Keeping the weight in the existing trailing identity comment reuses the hidden graph marker and stays readable Markdown. Keeping panel visibility in frontmatter lets OpenChamber and Orca share the same state through the neutral core.

## Options

- A separate task metadata block per file.
- A Markdown task list or GFM checkboxes as the source of order and state.
- A weight suffix on the existing node identity comment plus `markmap.tasks` frontmatter keys.

## Trade-offs

The task panel is flat and read-only for task state; labels and markers stay on the map. Reusing identity comments couples priorities to the graph identity namespace and requires rebalancing when integer gaps fill up, but keeps one source of truth and lets copy and delete rules reuse the graph cleanup. Frontmatter toggles write only non-default keys and preserve the rest of the file, while read-only maps keep panel state in memory only.
