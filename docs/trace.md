# Traceability Map

Requirements: 45/45 R covered, 11/11 UR covered, 36 proof test files.

## UR-1 Edit the plan in place

### R-01 Manifest

- `[R-01] declares the Markmap file editor for the chosen suffixes` (tests/manifest.test.ts)
- `[R-01] matches the intended file names and leaves other Markdown alone` (tests/manifest.test.ts)
- `[R-01] parses with the host schema` (tests/manifest.test.ts)
- `[R-01] requires a current OpenChamber` (tests/manifest.test.ts)
- `[R-01] ships the declared entry and icon` (tests/manifest.test.ts)

### R-02 Render

- `[R-02] opens a file as a two-sided map by default` (tests/acceptance/markmap.spec.ts)
- `[R-02] opens a large file at 100% and Fit shows it whole` (tests/acceptance/markmap.spec.ts)
- `[R-02] opens a read-only file at 100% centered on the root` (tests/acceptance/markmap.spec.ts)
- `[R-02] renders a real Markmap and mounts its toolbar` (tests/acceptance/markmap.spec.ts)
- `[R-02] keeps the frame empty before a file arrives` (tests/app.test.ts)
- `[R-02] renders a text file as an editable Markmap` (tests/app.test.ts)
- `[R-02] creates a view and an editable node editor` (tests/markmap-view.test.ts)
- `[R-02] falls back to two-sided and reports an unknown layout` (tests/markmap-view.test.ts)
- `[R-02] honors explicit layouts` (tests/markmap-view.test.ts)
- `[R-02] opens a file without a layout as two-sided` (tests/markmap-view.test.ts)
- `[R-02] reads the root rect for a large tree` (tests/markmap-view.test.ts)
- `[R-02] applies the editor defaults and the host mode` (tests/options.test.ts)
- `[R-02] reads every supported layout from frontmatter` (tests/options.test.ts)
- `[R-02] reports ignored frontmatter values` (tests/options.test.ts)
- `[R-02] adds the style once` (tests/styles.test.ts)
- `[R-02] does not wait without a ResizeObserver` (tests/zoom.test.ts)
- `[R-02] puts a sized map at 100% on its root` (tests/zoom.test.ts)
- `[R-02] waits for the first layout` (tests/zoom.test.ts)

### R-03 Node selection

- `[R-03] [R-10] selects a node and exposes accessible names` (tests/acceptance/markmap.spec.ts)
- `[R-03] [R-32] keeps an empty first-level topic frame and edit field aligned at initial scale` (tests/acceptance/markmap.spec.ts)
- `[R-03] clears selection and focus when clicking the empty canvas` (tests/acceptance/markmap.spec.ts)
- `[R-03] draws no browser focus ring around the focused editor surface` (tests/acceptance/markmap.spec.ts)

### R-08 Bundle

- `[R-08] builds an IIFE without module syntax` (tests/bundle.test.ts)
- `[R-08] loads one classic script` (tests/bundle.test.ts)

### R-11 Keyboard editing

- `[R-11] inserts a child with Tab and deletes it` (tests/acceptance/markmap.spec.ts)
- `[R-11] keeps the edit field anchored while the label grows` (tests/acceptance/markmap.spec.ts)
- `[R-11] keeps the edit text aligned with the node label` (tests/acceptance/markmap.spec.ts)
- `[R-11] reflows child branches right while the label grows` (tests/acceptance/markmap.spec.ts)
- `[R-11] removes a new empty node with Backspace while its field is open` (tests/acceptance/markmap.spec.ts)
- `[R-28] [R-11] nests heading branches by level` (tests/acceptance/markmap.spec.ts)
- `[R-11] applies a map edit to the snapshot and dirty state` (tests/app.test.ts)
- `[R-11] [R-13] forwards source changes and editor errors` (tests/markmap-view.test.ts)
- `[R-11] [R-20] forwards a label draft separately from committed changes` (tests/markmap-view.test.ts)

### R-17 External links

- `[R-17] forwards a node link to the host` (tests/app.test.ts)
- `[R-17] ignores a rejected host link` (tests/app.test.ts)
- `[R-17] ignores non-http links and non-element targets` (tests/markmap-view.test.ts)
- `[R-17] opens an http link through the host callback` (tests/markmap-view.test.ts)

### R-19 Selection and editing modes

- `[R-19] Enter exits editing before the next Enter inserts a sibling` (tests/acceptance/markmap.spec.ts)
- `[R-19] enters editing with a double click` (tests/acceptance/markmap.spec.ts)
- `[R-19] enters editing with Space, exits with Escape, and keeps the selection` (tests/acceptance/markmap.spec.ts)
- `[R-19] ignores printable keys in selection mode` (tests/acceptance/markmap.spec.ts)
- `[R-19] leaves F2 unbound` (tests/acceptance/markmap.spec.ts)
- `[R-19] navigates with arrows without folding` (tests/acceptance/markmap.spec.ts)
- `[R-19] starts editing when typing on an empty selected node` (tests/acceptance/markmap.spec.ts)

### R-28 Heading root

- `[R-28] [R-11] nests heading branches by level` (tests/acceptance/markmap.spec.ts)
- `[R-28] edits a body heading root when frontmatter has a title` (tests/acceptance/markmap.spec.ts)
- `[R-28] edits a single H2 root in place and adds a list child` (tests/acceptance/markmap.spec.ts)

### R-29 Root creation

- `[R-29] [R-13] refuses root creation when a title root has heading children` (tests/acceptance/markmap.spec.ts)
- `[R-29] [R-15] undoes and redoes root creation in one entry` (tests/acceptance/markmap.spec.ts)
- `[R-29] [R-20] autosaves root creation above a list-only file` (tests/acceptance/markmap.spec.ts)
- `[R-29] creates a root above a titled list-only file` (tests/acceptance/markmap.spec.ts)
- `[R-29] refuses root creation beside a top-level H1` (tests/acceptance/markmap.spec.ts)

### R-32 Soft tree

- `[R-03] [R-32] keeps an empty first-level topic frame and edit field aligned at initial scale` (tests/acceptance/markmap.spec.ts)
- `[R-32] draws the soft hierarchy in light and dark` (tests/acceptance/theme.spec.ts)
- `[R-32] draws the theme in a read-only map` (tests/acceptance/theme.spec.ts)
- `[R-32] keeps a frontmatter color override in light and dark` (tests/acceptance/theme.spec.ts)
- `[R-32] keeps an empty read-only file blank` (tests/acceptance/theme.spec.ts)
- `[R-32] keeps an explicit frontmatter theme` (tests/acceptance/theme.spec.ts)
- `[R-32] keeps the default branch palette distinct and balanced in light and dark` (tests/acceptance/theme.spec.ts)
- `[R-32] keeps the edit field aligned after zoom` (tests/acceptance/theme.spec.ts)
- `[R-32] matches the edit field to root, topic and detail labels` (tests/acceptance/theme.spec.ts)
- `[R-32] uses the soft theme in the chat block` (tests/acceptance/theme.spec.ts)
- `[R-32] uses the soft theme by default and keeps explicit themes` (tests/options.test.ts)

## UR-2 Trust the file

### R-05 Snapshot fidelity

- `[R-05] [R-09] snapshots the original text unchanged` (tests/app.test.ts)
- `[R-05] exposes the current snapshot from the mounted editor` (tests/app.test.ts)
- `[R-05] round-trips an unchanged file byte for byte` (tests/app.test.ts)
- `[R-05] commits an in-progress label through the view` (tests/markmap-view.test.ts)

### R-06 Unsupported fallback

- `[R-06] derives a binary version from the bytes` (tests/app.test.ts)
- `[R-06] reports a binary file and hands its bytes back` (tests/app.test.ts)
- `[R-06] reports a Markmap creation failure and asks for the source view` (tests/app.test.ts)
- `[R-06] reports a failure while resolving options` (tests/markmap-view.test.ts)
- `[R-06] reports a non-Error rejection as text` (tests/markmap-view.test.ts)
- `[R-06] reports a parse error without touching the DOM` (tests/markmap-view.test.ts)

### R-07 Lifecycle

- `[R-07] destroys the previous view when another file opens` (tests/app.test.ts)
- `[R-07] destroys the view and clears the frame on dispose` (tests/app.test.ts)
- `[R-07] drops a label draft when another file opens` (tests/app.test.ts)
- `[R-07] fails when the host renders no root` (tests/main.test.ts)
- `[R-07] mounts the app on the host root` (tests/main.test.ts)
- `[R-07] cancels a pending placement when destroyed` (tests/markmap-view.test.ts)
- `[R-07] cleans up when the editor fails to construct` (tests/markmap-view.test.ts)
- `[R-07] destroys the editor, toolbar, view and SVG children` (tests/markmap-view.test.ts)

### R-09 Deterministic output

- `[R-05] [R-09] snapshots the original text unchanged` (tests/app.test.ts)

### R-12 Read-only files

- `[R-12] [R-26] renders a note in a read-only map without the notes editor` (tests/acceptance/markmap.spec.ts)
- `[R-12] renders a read-only file without an editor field` (tests/acceptance/markmap.spec.ts)
- `[R-12] creates a read-only map without the node editor` (tests/app.test.ts)
- `[R-12] ignores a label draft on a read-only file` (tests/app.test.ts)
- `[R-12] snapshots a read-only file without reporting a change` (tests/app.test.ts)
- `[R-12] [R-26] skips the notes editor for a read-only file` (tests/markmap-view.test.ts)
- `[R-12] [R-36] skips group creation for a read-only file` (tests/markmap-view.test.ts)
- `[R-12] skips the editor for a read-only file` (tests/markmap-view.test.ts)

### R-13 Editor errors

- `[R-13] shows an editor error for a line break in a heading` (tests/acceptance/markmap.spec.ts)
- `[R-29] [R-13] refuses root creation when a title root has heading children` (tests/acceptance/markmap.spec.ts)
- `[R-13] shows and clears an editor error` (tests/app.test.ts)
- `[R-11] [R-13] forwards source changes and editor errors` (tests/markmap-view.test.ts)

### R-20 Autosave preserves editing

- `[R-20] keeps editing active during an autosave snapshot` (tests/acceptance/markmap.spec.ts)
- `[R-20] reports a dirty label draft while typing without a snapshot` (tests/acceptance/markmap.spec.ts)
- `[R-20] reports the baseline when a fold hides the edited node` (tests/acceptance/markmap.spec.ts)
- `[R-29] [R-20] autosaves root creation above a list-only file` (tests/acceptance/markmap.spec.ts)
- `[R-20] clears dirty when the draft version is saved` (tests/app.test.ts)
- `[R-20] does not publish an invalid draft after a valid one` (tests/app.test.ts)
- `[R-20] ignores a committed source already reported as a draft` (tests/app.test.ts)
- `[R-20] ignores a repeated identical draft snapshot` (tests/app.test.ts)
- `[R-20] ignores an unchanged draft after a label session starts` (tests/app.test.ts)
- `[R-20] keeps a newer draft dirty after an older save acknowledgment` (tests/app.test.ts)
- `[R-20] marks the baseline dirty when a hidden draft is cancelled after a save` (tests/app.test.ts)
- `[R-20] reports a label draft before the first snapshot` (tests/app.test.ts)
- `[R-20] reports the baseline when a label draft is cancelled` (tests/app.test.ts)
- `[R-20] returns a reported draft from the snapshot without a second event` (tests/app.test.ts)
- `[R-20] runs the draft protocol through the real editor and save tracker` (tests/app.test.ts)
- `[R-20] snapshots an active label draft without a source event` (tests/app.test.ts)
- `[R-20] tolerates repeated snapshots from a draft callback` (tests/app.test.ts)
- `[R-11] [R-20] forwards a label draft separately from committed changes` (tests/markmap-view.test.ts)
- `[R-20] snapshots an in-progress label without committing the editor` (tests/markmap-view.test.ts)

### R-21 Clipboard

- `[R-21] copies a subtree and pastes it as a child` (tests/acceptance/markmap.spec.ts)
- `[R-21] copies a title root with every child block and pastes it back` (tests/acceptance/markmap.spec.ts)
- `[R-21] cuts a subtree and pastes it back` (tests/acceptance/markmap.spec.ts)
- `[R-21] pastes a heading subtree under a list item` (tests/acceptance/markmap.spec.ts)
- `[R-21] pastes external plain text as a child label` (tests/acceptance/markmap.spec.ts)
- `[R-21] copies a title root from the editor block` (tests/clipboard.test.ts)
- `[R-21] copies the root and refuses to cut it` (tests/clipboard.test.ts)
- `[R-21] copies the selected subtree with its notes` (tests/clipboard.test.ts)
- `[R-21] copies without a clipboard data object` (tests/clipboard.test.ts)
- `[R-21] cuts a subtree with one delete` (tests/clipboard.test.ts)
- `[R-21] does not take the paste shortcut for other keys` (tests/clipboard.test.ts)
- `[R-21] ignores copy when the map is not focused` (tests/clipboard.test.ts)
- `[R-21] keeps the paste shortcut out of the label field` (tests/clipboard.test.ts)
- `[R-21] leaves native clipboard alone while editing` (tests/clipboard.test.ts)
- `[R-21] leaves the sink on Escape` (tests/clipboard.test.ts)
- `[R-21] pastes an in-map copy as a block` (tests/clipboard.test.ts)
- `[R-21] pastes external text as one child label` (tests/clipboard.test.ts)
- `[R-21] refuses to cut without a selected node` (tests/clipboard.test.ts)
- `[R-21] removes the sink and listeners on destroy` (tests/clipboard.test.ts)
- `[R-21] shows a notice for an empty clipboard` (tests/clipboard.test.ts)
- `[R-21] shows a notice when copy fails` (tests/clipboard.test.ts)
- `[R-21] shows a notice when no node is selected` (tests/clipboard.test.ts)
- `[R-21] shows a notice when the paste event has no data` (tests/clipboard.test.ts)
- `[R-21] shows a notice when the selected node has no block` (tests/clipboard.test.ts)
- `[R-21] copies and pastes from the mounted map` (tests/markmap-view.test.ts)
- `[R-21] mounts no clipboard sink for a read-only map` (tests/markmap-view.test.ts)
- `[R-21] removes the clipboard sink with the view` (tests/markmap-view.test.ts)

## UR-3 Keep my place in a large map

### R-02 Render

- `[R-02] opens a file as a two-sided map by default` (tests/acceptance/markmap.spec.ts)
- `[R-02] opens a large file at 100% and Fit shows it whole` (tests/acceptance/markmap.spec.ts)
- `[R-02] opens a read-only file at 100% centered on the root` (tests/acceptance/markmap.spec.ts)
- `[R-02] renders a real Markmap and mounts its toolbar` (tests/acceptance/markmap.spec.ts)
- `[R-02] keeps the frame empty before a file arrives` (tests/app.test.ts)
- `[R-02] renders a text file as an editable Markmap` (tests/app.test.ts)
- `[R-02] creates a view and an editable node editor` (tests/markmap-view.test.ts)
- `[R-02] falls back to two-sided and reports an unknown layout` (tests/markmap-view.test.ts)
- `[R-02] honors explicit layouts` (tests/markmap-view.test.ts)
- `[R-02] opens a file without a layout as two-sided` (tests/markmap-view.test.ts)
- `[R-02] reads the root rect for a large tree` (tests/markmap-view.test.ts)
- `[R-02] applies the editor defaults and the host mode` (tests/options.test.ts)
- `[R-02] reads every supported layout from frontmatter` (tests/options.test.ts)
- `[R-02] reports ignored frontmatter values` (tests/options.test.ts)
- `[R-02] adds the style once` (tests/styles.test.ts)
- `[R-02] does not wait without a ResizeObserver` (tests/zoom.test.ts)
- `[R-02] puts a sized map at 100% on its root` (tests/zoom.test.ts)
- `[R-02] waits for the first layout` (tests/zoom.test.ts)

### R-03 Node selection

- `[R-03] [R-10] selects a node and exposes accessible names` (tests/acceptance/markmap.spec.ts)
- `[R-03] [R-32] keeps an empty first-level topic frame and edit field aligned at initial scale` (tests/acceptance/markmap.spec.ts)
- `[R-03] clears selection and focus when clicking the empty canvas` (tests/acceptance/markmap.spec.ts)
- `[R-03] draws no browser focus ring around the focused editor surface` (tests/acceptance/markmap.spec.ts)

### R-14 Wheel navigation

- `[R-14] pans with the wheel and zooms with the modifier` (tests/acceptance/markmap.spec.ts)
- `[R-14] clamps and scales zoom deltas` (tests/gestures.test.ts)
- `[R-14] coalesces a wheel burst into one frame` (tests/gestures.test.ts)
- `[R-14] ignores a disabled pan option and non-wheel events` (tests/gestures.test.ts)
- `[R-14] keeps the pan speed independent of zoom` (tests/gestures.test.ts)
- `[R-14] leaves modified wheels to the zoom gestures` (tests/gestures.test.ts)
- `[R-14] normalizes pan units and Shift horizontal scrolling` (tests/gestures.test.ts)
- `[R-14] pans on a trackpad wheel without a modifier` (tests/gestures.test.ts)
- `[R-14] scales line and page deltas` (tests/gestures.test.ts)
- `[R-14] skips an empty frame and cancels on dispose` (tests/gestures.test.ts)

### R-15 Keyboard navigation and history

- `[R-15] navigates with arrows, folds a branch, and edits with Space` (tests/acceptance/markmap.spec.ts)
- `[R-15] undoes and redoes an inserted node` (tests/acceptance/markmap.spec.ts)
- `[R-15] undoes the first typed character while editing` (tests/acceptance/markmap.spec.ts)
- `[R-29] [R-15] undoes and redoes root creation in one entry` (tests/acceptance/markmap.spec.ts)

### R-22 Layout switcher

- `[R-22] clicking active layout leaves draft open while switching layout commits it` (tests/acceptance/markmap.spec.ts)
- `[R-22] commits an open note before switching layout` (tests/acceptance/markmap.spec.ts)
- `[R-22] inserts layout into top-level flow mapping preserving existing keys` (tests/acceptance/markmap.spec.ts)
- `[R-22] keeps node selection and fold state across layout switch` (tests/acceptance/markmap.spec.ts)
- `[R-22] preserves empty layout comments and spacing when switching layout` (tests/acceptance/markmap.spec.ts)
- `[R-22] preserves flow mapping style when inserting layout` (tests/acceptance/markmap.spec.ts)
- `[R-22] preserves sibling group selection across layout switch` (tests/acceptance/markmap.spec.ts)
- `[R-22] refuses layout switch on anchored frontmatter and keeps active button` (tests/acceptance/markmap.spec.ts)
- `[R-22] refuses layout switch on block scalar layout and shows notice` (tests/acceptance/markmap.spec.ts)
- `[R-22] refuses layout switch on tagged layout and shows notice` (tests/acceptance/markmap.spec.ts)
- `[R-22] saves selected layout and restores it when reopening the file` (tests/acceptance/markmap.spec.ts)
- `[R-22] switches the live map between the native layouts` (tests/acceptance/markmap.spec.ts)
- `[R-22] switching layout in read-only file updates map view without modifying file` (tests/acceptance/markmap.spec.ts)
- `[R-22] undo and redo restore layout frontmatter, view, and active toolbar button` (tests/acceptance/markmap.spec.ts)
- `[R-22] updates untagged null layout value preserving comment` (tests/acceptance/markmap.spec.ts)
- `[R-22] preserves relationship selection across layout switch` (tests/acceptance/relationship.spec.ts)
- `[R-22] clicking the active layout button is a no-op` (tests/app.test.ts)
- `[R-22] keeps the layout buttons on a read-only file` (tests/app.test.ts)
- `[R-22] rolls back layout button when layout switch fails` (tests/app.test.ts)
- `[R-22] switches the layout from the toolbar and saves it to frontmatter` (tests/app.test.ts)
- `[R-22] updates active layout button when view emits layout change on undo` (tests/app.test.ts)
- `[R-22] forwards a choice and updates the active button` (tests/layout-menu.test.ts)
- `[R-22] lists the three layouts and marks the active one` (tests/layout-menu.test.ts)
- `[R-22] prevents default on mousedown to preserve field focus` (tests/layout-menu.test.ts)
- `[R-22] clicking the currently active layout is a no-op that does not commit an editor` (tests/markmap-view.test.ts)
- `[R-22] keeps the layout unchanged when the editor fails to update frontmatter` (tests/markmap-view.test.ts)
- `[R-22] notifies layout change listeners and allows unsubscription` (tests/markmap-view.test.ts)
- `[R-22] switches a read-only map without committing an editor` (tests/markmap-view.test.ts)
- `[R-22] switches the layout and fits the map` (tests/markmap-view.test.ts)
- `[R-22] preserves task weights and panel keys across a layout switch` (tests/task-state.test.ts)

### R-30 Pointer move

- `[R-30] cancels a drag with Escape` (tests/acceptance/markmap.spec.ts)
- `[R-30] drags a branch to a new order` (tests/acceptance/markmap.spec.ts)
- `[R-30] drags a branch to a new parent` (tests/acceptance/markmap.spec.ts)
- `[R-30] has no drag on a read-only map` (tests/acceptance/markmap.spec.ts)
- `[R-30] undoes a drag as one change` (tests/acceptance/markmap.spec.ts)

### R-31 Keyboard move

- `[R-31] moves a branch with the keyboard` (tests/acceptance/markmap.spec.ts)

### R-33 View reset

- `[R-33] centers a tree that fits at 100%` (tests/acceptance/markmap.spec.ts)
- `[R-33] resets the view to 100% on the selected node` (tests/acceptance/markmap.spec.ts)
- `[R-33] starts a large org chart at the top on reset` (tests/acceptance/markmap.spec.ts)
- `[R-33] starts a large tree at the left on reset` (tests/acceptance/markmap.spec.ts)
- `[R-33] falls back to the root when the selection is gone` (tests/markmap-view.test.ts)
- `[R-33] resets a read-only map to the root` (tests/markmap-view.test.ts)
- `[R-33] resets the view to 100% on the selected node` (tests/markmap-view.test.ts)
- `[R-33] anchors a large org chart on top` (tests/zoom.test.ts)
- `[R-33] anchors a large tree on the left` (tests/zoom.test.ts)
- `[R-33] cancels a pending placement` (tests/zoom.test.ts)
- `[R-33] centers a selected child without fitting the drawing` (tests/zoom.test.ts)
- `[R-33] keeps a large two-sided map on its root` (tests/zoom.test.ts)
- `[R-33] keeps the root when its screen rect is missing` (tests/zoom.test.ts)
- `[R-33] keeps the root when the drawing bounds are missing` (tests/zoom.test.ts)
- `[R-33] reports a missing node` (tests/zoom.test.ts)
- `[R-33] waits while the frame still has no size` (tests/zoom.test.ts)

## UR-4 Shape the plan

### R-18 Node markers

- `[R-18] adds a marker from the toolbar` (tests/acceptance/markmap.spec.ts)
- `[R-18] adds the chosen marker from the toolbar` (tests/app.test.ts)
- `[R-18] hides the marker menu on a read-only file` (tests/app.test.ts)
- `[R-18] opens marker picker popover on click and forwards the chosen glyph` (tests/marker-menu.test.ts)
- `[R-18] toggles popover when button is clicked repeatedly` (tests/marker-menu.test.ts)
- `[R-18] chooses a marker on button click and notifies listeners` (tests/marker-picker.test.ts)
- `[R-18] clamps right and bottom position when near viewport edge` (tests/marker-picker.test.ts)
- `[R-18] closes on Escape key` (tests/marker-picker.test.ts)
- `[R-18] closes on outside pointer down` (tests/marker-picker.test.ts)
- `[R-18] ignores non-Escape keys` (tests/marker-picker.test.ts)
- `[R-18] ignores non-Escape keys` (tests/marker-picker.test.ts)
- `[R-18] ignores pointer down on trigger element` (tests/marker-picker.test.ts)
- `[R-18] ignores pointer down on window or non-node target` (tests/marker-picker.test.ts)
- `[R-18] removes the marker on remove button click` (tests/marker-picker.test.ts)
- `[R-18] renders categorized vector marker buttons and a remove action` (tests/marker-picker.test.ts)
- `[R-18] extracts the leading marker from a label` (tests/markers.test.ts)
- `[R-18] generates vector SVG for every supported marker` (tests/markers.test.ts)
- `[R-18] groups markers into XMind-aligned categories` (tests/markers.test.ts)
- `[R-18] handles a label that is only a marker` (tests/markers.test.ts)
- `[R-18] handles unknown marker glyph gracefully` (tests/markers.test.ts)
- `[R-18] includes 7 markers for Star and 7 markers for People` (tests/markers.test.ts)
- `[R-18] includes priority 1 through 7` (tests/markers.test.ts)
- `[R-18] keeps the same marker unchanged` (tests/markers.test.ts)
- `[R-18] leaves an unknown leading glyph in place` (tests/markers.test.ts)
- `[R-18] measures and renders marker atom primitives` (tests/markers.test.ts)
- `[R-18] normalizes whitespace before prefixing` (tests/markers.test.ts)
- `[R-18] prefixes a plain label` (tests/markers.test.ts)
- `[R-18] removes the leading marker and trims following whitespace` (tests/markers.test.ts)
- `[R-18] renders pie-chart progress markers with sector paths` (tests/markers.test.ts)
- `[R-18] renders priority markers as rounded badges with number paths` (tests/markers.test.ts)
- `[R-18] replaces an existing leading marker` (tests/markers.test.ts)
- `[R-18] transforms leading marker text into html atom inline` (tests/markers.test.ts)
- `[R-18] adds a marker to the selected node` (tests/markmap-view.test.ts)
- `[R-18] ignores clicks on invalid actions or read-only markers` (tests/markmap-view.test.ts)
- `[R-18] opens marker picker when clicking marker hit area in svg` (tests/markmap-view.test.ts)
- `[R-18] removes a marker from the selected node when glyph is empty` (tests/markmap-view.test.ts)
- `[R-18] skips a marker that is already present` (tests/markmap-view.test.ts)
- `[R-18] skips markers with no selected node or no editor` (tests/markmap-view.test.ts)
- `[R-18] toggles checked task back to unchecked with trailing lines` (tests/markmap-view.test.ts)
- `[R-18] toggles marker picker closed when clicking the same marker hit area again` (tests/markmap-view.test.ts)
- `[R-18] toggles task list checkbox on click in svg` (tests/markmap-view.test.ts)

### R-21 Clipboard

- `[R-21] copies a subtree and pastes it as a child` (tests/acceptance/markmap.spec.ts)
- `[R-21] copies a title root with every child block and pastes it back` (tests/acceptance/markmap.spec.ts)
- `[R-21] cuts a subtree and pastes it back` (tests/acceptance/markmap.spec.ts)
- `[R-21] pastes a heading subtree under a list item` (tests/acceptance/markmap.spec.ts)
- `[R-21] pastes external plain text as a child label` (tests/acceptance/markmap.spec.ts)
- `[R-21] copies a title root from the editor block` (tests/clipboard.test.ts)
- `[R-21] copies the root and refuses to cut it` (tests/clipboard.test.ts)
- `[R-21] copies the selected subtree with its notes` (tests/clipboard.test.ts)
- `[R-21] copies without a clipboard data object` (tests/clipboard.test.ts)
- `[R-21] cuts a subtree with one delete` (tests/clipboard.test.ts)
- `[R-21] does not take the paste shortcut for other keys` (tests/clipboard.test.ts)
- `[R-21] ignores copy when the map is not focused` (tests/clipboard.test.ts)
- `[R-21] keeps the paste shortcut out of the label field` (tests/clipboard.test.ts)
- `[R-21] leaves native clipboard alone while editing` (tests/clipboard.test.ts)
- `[R-21] leaves the sink on Escape` (tests/clipboard.test.ts)
- `[R-21] pastes an in-map copy as a block` (tests/clipboard.test.ts)
- `[R-21] pastes external text as one child label` (tests/clipboard.test.ts)
- `[R-21] refuses to cut without a selected node` (tests/clipboard.test.ts)
- `[R-21] removes the sink and listeners on destroy` (tests/clipboard.test.ts)
- `[R-21] shows a notice for an empty clipboard` (tests/clipboard.test.ts)
- `[R-21] shows a notice when copy fails` (tests/clipboard.test.ts)
- `[R-21] shows a notice when no node is selected` (tests/clipboard.test.ts)
- `[R-21] shows a notice when the paste event has no data` (tests/clipboard.test.ts)
- `[R-21] shows a notice when the selected node has no block` (tests/clipboard.test.ts)
- `[R-21] copies and pastes from the mounted map` (tests/markmap-view.test.ts)
- `[R-21] mounts no clipboard sink for a read-only map` (tests/markmap-view.test.ts)
- `[R-21] removes the clipboard sink with the view` (tests/markmap-view.test.ts)

### R-22 Layout switcher

- `[R-22] clicking active layout leaves draft open while switching layout commits it` (tests/acceptance/markmap.spec.ts)
- `[R-22] commits an open note before switching layout` (tests/acceptance/markmap.spec.ts)
- `[R-22] inserts layout into top-level flow mapping preserving existing keys` (tests/acceptance/markmap.spec.ts)
- `[R-22] keeps node selection and fold state across layout switch` (tests/acceptance/markmap.spec.ts)
- `[R-22] preserves empty layout comments and spacing when switching layout` (tests/acceptance/markmap.spec.ts)
- `[R-22] preserves flow mapping style when inserting layout` (tests/acceptance/markmap.spec.ts)
- `[R-22] preserves sibling group selection across layout switch` (tests/acceptance/markmap.spec.ts)
- `[R-22] refuses layout switch on anchored frontmatter and keeps active button` (tests/acceptance/markmap.spec.ts)
- `[R-22] refuses layout switch on block scalar layout and shows notice` (tests/acceptance/markmap.spec.ts)
- `[R-22] refuses layout switch on tagged layout and shows notice` (tests/acceptance/markmap.spec.ts)
- `[R-22] saves selected layout and restores it when reopening the file` (tests/acceptance/markmap.spec.ts)
- `[R-22] switches the live map between the native layouts` (tests/acceptance/markmap.spec.ts)
- `[R-22] switching layout in read-only file updates map view without modifying file` (tests/acceptance/markmap.spec.ts)
- `[R-22] undo and redo restore layout frontmatter, view, and active toolbar button` (tests/acceptance/markmap.spec.ts)
- `[R-22] updates untagged null layout value preserving comment` (tests/acceptance/markmap.spec.ts)
- `[R-22] preserves relationship selection across layout switch` (tests/acceptance/relationship.spec.ts)
- `[R-22] clicking the active layout button is a no-op` (tests/app.test.ts)
- `[R-22] keeps the layout buttons on a read-only file` (tests/app.test.ts)
- `[R-22] rolls back layout button when layout switch fails` (tests/app.test.ts)
- `[R-22] switches the layout from the toolbar and saves it to frontmatter` (tests/app.test.ts)
- `[R-22] updates active layout button when view emits layout change on undo` (tests/app.test.ts)
- `[R-22] forwards a choice and updates the active button` (tests/layout-menu.test.ts)
- `[R-22] lists the three layouts and marks the active one` (tests/layout-menu.test.ts)
- `[R-22] prevents default on mousedown to preserve field focus` (tests/layout-menu.test.ts)
- `[R-22] clicking the currently active layout is a no-op that does not commit an editor` (tests/markmap-view.test.ts)
- `[R-22] keeps the layout unchanged when the editor fails to update frontmatter` (tests/markmap-view.test.ts)
- `[R-22] notifies layout change listeners and allows unsubscription` (tests/markmap-view.test.ts)
- `[R-22] switches a read-only map without committing an editor` (tests/markmap-view.test.ts)
- `[R-22] switches the layout and fits the map` (tests/markmap-view.test.ts)
- `[R-22] preserves task weights and panel keys across a layout switch` (tests/task-state.test.ts)

### R-26 Notes editing

- `[R-12] [R-26] renders a note in a read-only map without the notes editor` (tests/acceptance/markmap.spec.ts)
- `[R-26] edits a note and keeps its list inside the note` (tests/acceptance/markmap.spec.ts)
- `[R-26] moves a note with its node under a list item` (tests/acceptance/markmap.spec.ts)
- `[R-26] opens the notes editor from the toolbar` (tests/app.test.ts)
- `[R-26] leaves clipboard keys native inside the notes panel` (tests/clipboard.test.ts)
- `[R-12] [R-26] skips the notes editor for a read-only file` (tests/markmap-view.test.ts)
- `[R-26] opens the notes editor for the selected node` (tests/markmap-view.test.ts)
- `[R-26] forwards the edit request` (tests/notes-menu.test.ts)
- `[R-26] offers a labelled Edit notes control` (tests/notes-menu.test.ts)

### R-34 Node identity and graph metadata

- `[R-34] renders a read-only graph file without a note dot` (tests/acceptance/markmap.spec.ts)
- `[R-34] accepts the marker without spaces and with trailing spaces` (tests/graph.test.ts)
- `[R-34] copy mints only referenced identities and merges the graph on paste` (tests/graph.test.ts)
- `[R-34] copy never duplicates the document graph block` (tests/graph.test.ts)
- `[R-34] copy omits a partially copied group` (tests/graph.test.ts)
- `[R-34] copy omits an edge to a node outside the subtree` (tests/graph.test.ts)
- `[R-34] delete keeps a group that still has a root` (tests/graph.test.ts)
- `[R-34] delete removes affected edges, groups, and unused markers` (tests/graph.test.ts)
- `[R-34] delete survives a graph block inside the deleted section` (tests/graph.test.ts)
- `[R-34] drops weights on copy and paste while keeping referenced identities` (tests/graph.test.ts)
- `[R-34] gives a title or synthetic root the implicit root identity` (tests/graph.test.ts)
- `[R-34] keeps a marker through rename, reorder, and move` (tests/graph.test.ts)
- `[R-34] keeps the document bytes through parse and save` (tests/graph.test.ts)
- `[R-34] mintIdentity grows the id and refuses when the space is exhausted` (tests/graph.test.ts)
- `[R-34] mintIdentity is deterministic with injected randomness` (tests/graph.test.ts)
- `[R-34] parses a trailing marker as a node identity` (tests/graph.test.ts)
- `[R-34] parses and validates task weight markers` (tests/graph.test.ts)
- `[R-34] parses edges, groups, identities, and leaves no note` (tests/graph.test.ts)
- `[R-34] preserves existing convention issues through offset-shifting edits` (tests/graph.test.ts)
- `[R-34] preserves weighted unreferenced markers on cleanup and removes deleted subtrees` (tests/graph.test.ts)
- `[R-34] rejects a marker in a note fence and frontmatter` (tests/graph.test.ts)
- `[R-34] rejects a marker on the source-heading root` (tests/graph.test.ts)
- `[R-34] rejects a marker that is not the final token` (tests/graph.test.ts)
- `[R-34] rejects a marker that spans more than one line` (tests/graph.test.ts)
- `[R-34] rejects a pasted marker without graph metadata` (tests/graph.test.ts)
- `[R-34] rejects a standalone marker` (tests/graph.test.ts)
- `[R-34] rejects an identity that no edge or group references` (tests/graph.test.ts)
- `[R-34] rejects dangling edges, empty groups, and repeated roots` (tests/graph.test.ts)
- `[R-34] rejects duplicate and misplaced graph blocks` (tests/graph.test.ts)
- `[R-34] rejects duplicate edges` (tests/graph.test.ts)
- `[R-34] rejects malformed and duplicate identities` (tests/graph.test.ts)
- `[R-34] rejects overlapping group subtrees` (tests/graph.test.ts)
- `[R-34] rejects self-loop edges` (tests/graph.test.ts)
- `[R-34] rejects two markers on one line` (tests/graph.test.ts)
- `[R-34] rejects unsafe HTML delimiters and unknown fields` (tests/graph.test.ts)
- `[R-34] rejects weights on the root or a non-task node and allows weighted task markers` (tests/graph.test.ts)
- `[R-34] reports malformed YAML without throwing or becoming a note` (tests/graph.test.ts)
- `[R-34] subtree copy omits every edge and group that references root` (tests/graph.test.ts)
- `[R-34] treats the id colon form as a comparison candidate only` (tests/graph.test.ts)
- `[R-34] whole root copy keeps the original graph block exactly once` (tests/graph.test.ts)

### R-35 Sibling multi-selection

- `[R-35] cuts only the primary anchor subtree when siblings are selected` (tests/acceptance/markmap.spec.ts)
- `[R-35] deletes selected siblings and their subtrees as one change` (tests/acceptance/markmap.spec.ts)
- `[R-35] exposes no group selection on a read-only map` (tests/acceptance/markmap.spec.ts)
- `[R-35] keeps moved siblings selected with the first moved node as primary` (tests/acceptance/markmap.spec.ts)
- `[R-35] moves a non-contiguous sibling selection as one block by pointer` (tests/acceptance/markmap.spec.ts)
- `[R-35] moves selected siblings down with Cmd/Ctrl+Shift+Down` (tests/acceptance/markmap.spec.ts)
- `[R-35] moves selected siblings up with Cmd/Ctrl+Shift+Up` (tests/acceptance/markmap.spec.ts)
- `[R-35] restores the deleted group selection on undo` (tests/acceptance/markmap.spec.ts)
- `[R-35] restores the original and moved group selection on undo and redo` (tests/acceptance/markmap.spec.ts)
- `[R-35] selects a reverse sibling range with Shift-click` (tests/acceptance/markmap.spec.ts)
- `[R-35] selects a sibling range with Shift-click` (tests/acceptance/markmap.spec.ts)
- `[R-35] selects one node with a plain click on another sibling` (tests/acceptance/markmap.spec.ts)
- `[R-35] selects siblings without changing Markdown or dirty state` (tests/acceptance/markmap.spec.ts)
- `[R-35] starts a new selection on a node with another parent` (tests/acceptance/markmap.spec.ts)
- `[R-35] toggles a sibling with Cmd/Ctrl-click` (tests/acceptance/markmap.spec.ts)

### R-36 Group boundary rendering and editing

- `[R-36] renders group boundaries and supports creation and deletion` (tests/acceptance/markmap.spec.ts)
- `[R-36] renders group boundaries with dashed outlines` (tests/acceptance/relationship.spec.ts)
- `[R-36] creates group from the toolbar` (tests/app.test.ts)
- `[R-36] creates group boundary for single subtree and contiguous siblings` (tests/graph.test.ts)
- `[R-36] deletes group boundary and prunes unreferenced markers` (tests/graph.test.ts)
- `[R-36] rejects overlapping group subtrees and non-contiguous siblings` (tests/graph.test.ts)
- `[R-36] updates group label in graph metadata` (tests/graph.test.ts)
- `[R-36] draws the Create group icon with a dashed outline` (tests/group-menu.test.ts)
- `[R-36] forwards the create request` (tests/group-menu.test.ts)
- `[R-36] offers a labelled Create group control` (tests/group-menu.test.ts)
- `[R-12] [R-36] skips group creation for a read-only file` (tests/markmap-view.test.ts)
- `[R-36] creates group through the editor` (tests/markmap-view.test.ts)
- `[R-36] syncs group elements on render and exposes groupScreenRect and hitAt` (tests/markmap-view.test.ts)

### R-37 Relationship arrows

- `[R-37] creates a relationship arrow by dragging connection handle` (tests/acceptance/relationship.spec.ts)
- `[R-37] edits relationship label via Enter key` (tests/acceptance/relationship.spec.ts)
- `[R-37] keeps relationship dash gaps clickable` (tests/acceptance/relationship.spec.ts)
- `[R-37] keeps the connection handle clear of fold controls across layouts` (tests/acceptance/relationship.spec.ts)
- `[R-37] renders relationship arrow in read-only mode` (tests/acceptance/relationship.spec.ts)
- `[R-37] routes around a blocker and adapts to layout without editing Markdown` (tests/acceptance/relationship.spec.ts)
- `[R-37] selects relationship arrow on click and deletes it with Backspace` (tests/acceptance/relationship.spec.ts)
- `[R-37] starts the connection preview at its handle` (tests/acceptance/relationship.spec.ts)
- `[R-37] passes graph metadata and identities to Markmap.create` (tests/markmap-view.test.ts)
- `[R-37] passes graph and identities to the view renderer` (tests/preview.test.ts)
- `[R-37] adapts anchor orientation when vertical distance exceeds horizontal distance` (tests/relationship-arrows.test.ts)
- `[R-37] computes cubic Bezier curve points, arrowheads, and midpoints` (tests/relationship-arrows.test.ts)
- `[R-37] computes side vectors for all cardinal directions` (tests/relationship-arrows.test.ts)
- `[R-37] creates directed edge to root without minting identity on root` (tests/relationship-arrows.test.ts)
- `[R-37] creates directed relationship edges and mints missing identities` (tests/relationship-arrows.test.ts)
- `[R-37] deletes directed edges and purges unreferenced node identities` (tests/relationship-arrows.test.ts)
- `[R-37] handles coincident anchors without NaN or infinite values` (tests/relationship-arrows.test.ts)
- `[R-37] hides relationship arrows when an endpoint node is folded` (tests/relationship-arrows.test.ts)
- `[R-37] rejects duplicate edge or non-existent endpoint nodes` (tests/relationship-arrows.test.ts)
- `[R-37] renders relation primitives with curves, arrowheads, and labels` (tests/relationship-arrows.test.ts)
- `[R-37] resolves root node when from or to is root` (tests/relationship-arrows.test.ts)
- `[R-37] skips rendering when endpoint nodes are missing from map` (tests/relationship-arrows.test.ts)
- `[R-37] styles relation edge and label tokens in stylesheets` (tests/relationship-arrows.test.ts)
- `[R-37] updates, clears, and validates edge labels with setEdgeLabel` (tests/relationship-arrows.test.ts)

## UR-5 Start a new map

### R-16 New files

- `[R-16] keeps a read-only empty file blank` (tests/acceptance/markmap.spec.ts)
- `[R-16] opens a new empty file with an editable first node` (tests/acceptance/markmap.spec.ts)
- `[R-16] shows a topic placeholder in a new empty file` (tests/acceptance/markmap.spec.ts)
- `[R-16] passes an empty file through without changing it` (tests/app.test.ts)
- `[R-16] creates a hidden Topic button with an accessible name` (tests/empty-topic.test.ts)
- `[R-16] positions the placeholder at the root center and hides it again` (tests/empty-topic.test.ts)
- `[R-16] removes the placeholder on destroy` (tests/empty-topic.test.ts)
- `[R-16] stays visible without a rect and activates without bubbling` (tests/empty-topic.test.ts)
- `[R-16] hides the topic placeholder while the label field is open` (tests/markmap-view.test.ts)
- `[R-16] keeps the topic placeholder visible without a node rect` (tests/markmap-view.test.ts)
- `[R-16] opens the empty root from the topic placeholder and follows the view` (tests/markmap-view.test.ts)

### R-29 Root creation

- `[R-29] [R-13] refuses root creation when a title root has heading children` (tests/acceptance/markmap.spec.ts)
- `[R-29] [R-15] undoes and redoes root creation in one entry` (tests/acceptance/markmap.spec.ts)
- `[R-29] [R-20] autosaves root creation above a list-only file` (tests/acceptance/markmap.spec.ts)
- `[R-29] creates a root above a titled list-only file` (tests/acceptance/markmap.spec.ts)
- `[R-29] refuses root creation beside a top-level H1` (tests/acceptance/markmap.spec.ts)

## UR-6 Share a read-only map

### R-12 Read-only files

- `[R-12] [R-26] renders a note in a read-only map without the notes editor` (tests/acceptance/markmap.spec.ts)
- `[R-12] renders a read-only file without an editor field` (tests/acceptance/markmap.spec.ts)
- `[R-12] creates a read-only map without the node editor` (tests/app.test.ts)
- `[R-12] ignores a label draft on a read-only file` (tests/app.test.ts)
- `[R-12] snapshots a read-only file without reporting a change` (tests/app.test.ts)
- `[R-12] [R-26] skips the notes editor for a read-only file` (tests/markmap-view.test.ts)
- `[R-12] [R-36] skips group creation for a read-only file` (tests/markmap-view.test.ts)
- `[R-12] skips the editor for a read-only file` (tests/markmap-view.test.ts)

### R-23 Chat block manifest

- `[R-23] declares the Mindmap chat block` (tests/manifest.test.ts)
- `[R-23] ships the chat block entry` (tests/manifest.test.ts)

### R-24 Chat render

- `[R-24] draws a read-only Markmap in a chat block frame` (tests/acceptance/chat.spec.ts)
- `[R-24] follows the host light theme` (tests/acceptance/chat.spec.ts)
- `[R-24] fails when the host renders no root` (tests/chat-main.test.ts)
- `[R-24] mounts the block on the host root` (tests/chat-main.test.ts)
- `[R-24] disposes the preview, listeners, and DOM` (tests/chat.test.ts)
- `[R-24] draws an empty map without a source` (tests/chat.test.ts)
- `[R-24] draws the call when the host announces it` (tests/chat.test.ts)
- `[R-24] keeps one stylesheet across mounts` (tests/chat.test.ts)
- `[R-24] redraws the open map when the host theme changes` (tests/chat.test.ts)
- `[R-24] replaces the drawn map when another call arrives` (tests/chat.test.ts)
- `[R-24] shows a notice when the map fails` (tests/chat.test.ts)
- `[R-24] shows a warning while the map stays` (tests/chat.test.ts)
- `[R-24] waits for the host theme before drawing` (tests/chat.test.ts)
- `[R-24] draws the parsed tree with the resolved options` (tests/preview.test.ts)
- `[R-24] redraws the map with another theme mode` (tests/preview.test.ts)
- `[R-24] releases the view when the block goes away` (tests/preview.test.ts)
- `[R-24] reports a failure instead of a blank frame` (tests/preview.test.ts)
- `[R-24] reports a thrown value that is not an error` (tests/preview.test.ts)
- `[R-24] reports ignored frontmatter values` (tests/preview.test.ts)

### R-25 Chat bundle

- `[R-25] builds the chat bundle as an IIFE without module syntax` (tests/bundle.test.ts)
- `[R-25] loads one classic script in the chat entry` (tests/bundle.test.ts)

## UR-7 Use my theme and keyboard

### R-04 Theme

- `[R-04] follows the host light and dark theme` (tests/acceptance/markmap.spec.ts)
- `[R-04] applies the host colour scheme without recreating the view` (tests/app.test.ts)
- `[R-04] uses the ready scheme for the first render` (tests/app.test.ts)
- `[R-04] updates the color scheme without recreating the view` (tests/markmap-view.test.ts)

### R-10 Accessibility

- `[R-03] [R-10] selects a node and exposes accessible names` (tests/acceptance/markmap.spec.ts)

### R-27 Theme and toolbar visuals

- `[R-27] styles notes and toolbar icons for dark and light themes` (tests/acceptance/markmap.spec.ts)
- `[R-27] uses a consistent outline group icon` (tests/group-menu.test.ts)
- `[R-27] draws the layout symbols as one family of curved branch diagrams` (tests/layout-menu.test.ts)
- `[R-27] draws three distinct 16-unit outline icons for the layouts` (tests/layout-menu.test.ts)
- `[R-27] shows an outlined marker icon without changing its accessible name` (tests/marker-menu.test.ts)
- `[R-27] uses a consistent outline pencil icon` (tests/notes-menu.test.ts)
- `[R-27] replaces built-in paths while preserving map actions and labels` (tests/toolbar.test.ts)

### R-32 Soft tree

- `[R-03] [R-32] keeps an empty first-level topic frame and edit field aligned at initial scale` (tests/acceptance/markmap.spec.ts)
- `[R-32] draws the soft hierarchy in light and dark` (tests/acceptance/theme.spec.ts)
- `[R-32] draws the theme in a read-only map` (tests/acceptance/theme.spec.ts)
- `[R-32] keeps a frontmatter color override in light and dark` (tests/acceptance/theme.spec.ts)
- `[R-32] keeps an empty read-only file blank` (tests/acceptance/theme.spec.ts)
- `[R-32] keeps an explicit frontmatter theme` (tests/acceptance/theme.spec.ts)
- `[R-32] keeps the default branch palette distinct and balanced in light and dark` (tests/acceptance/theme.spec.ts)
- `[R-32] keeps the edit field aligned after zoom` (tests/acceptance/theme.spec.ts)
- `[R-32] matches the edit field to root, topic and detail labels` (tests/acceptance/theme.spec.ts)
- `[R-32] uses the soft theme in the chat block` (tests/acceptance/theme.spec.ts)
- `[R-32] uses the soft theme by default and keeps explicit themes` (tests/options.test.ts)

## UR-8 Recover from mistakes

### R-13 Editor errors

- `[R-13] shows an editor error for a line break in a heading` (tests/acceptance/markmap.spec.ts)
- `[R-29] [R-13] refuses root creation when a title root has heading children` (tests/acceptance/markmap.spec.ts)
- `[R-13] shows and clears an editor error` (tests/app.test.ts)
- `[R-11] [R-13] forwards source changes and editor errors` (tests/markmap-view.test.ts)

### R-15 Keyboard navigation and history

- `[R-15] navigates with arrows, folds a branch, and edits with Space` (tests/acceptance/markmap.spec.ts)
- `[R-15] undoes and redoes an inserted node` (tests/acceptance/markmap.spec.ts)
- `[R-15] undoes the first typed character while editing` (tests/acceptance/markmap.spec.ts)
- `[R-29] [R-15] undoes and redoes root creation in one entry` (tests/acceptance/markmap.spec.ts)

### R-20 Autosave preserves editing

- `[R-20] keeps editing active during an autosave snapshot` (tests/acceptance/markmap.spec.ts)
- `[R-20] reports a dirty label draft while typing without a snapshot` (tests/acceptance/markmap.spec.ts)
- `[R-20] reports the baseline when a fold hides the edited node` (tests/acceptance/markmap.spec.ts)
- `[R-29] [R-20] autosaves root creation above a list-only file` (tests/acceptance/markmap.spec.ts)
- `[R-20] clears dirty when the draft version is saved` (tests/app.test.ts)
- `[R-20] does not publish an invalid draft after a valid one` (tests/app.test.ts)
- `[R-20] ignores a committed source already reported as a draft` (tests/app.test.ts)
- `[R-20] ignores a repeated identical draft snapshot` (tests/app.test.ts)
- `[R-20] ignores an unchanged draft after a label session starts` (tests/app.test.ts)
- `[R-20] keeps a newer draft dirty after an older save acknowledgment` (tests/app.test.ts)
- `[R-20] marks the baseline dirty when a hidden draft is cancelled after a save` (tests/app.test.ts)
- `[R-20] reports a label draft before the first snapshot` (tests/app.test.ts)
- `[R-20] reports the baseline when a label draft is cancelled` (tests/app.test.ts)
- `[R-20] returns a reported draft from the snapshot without a second event` (tests/app.test.ts)
- `[R-20] runs the draft protocol through the real editor and save tracker` (tests/app.test.ts)
- `[R-20] snapshots an active label draft without a source event` (tests/app.test.ts)
- `[R-20] tolerates repeated snapshots from a draft callback` (tests/app.test.ts)
- `[R-11] [R-20] forwards a label draft separately from committed changes` (tests/markmap-view.test.ts)
- `[R-20] snapshots an in-progress label without committing the editor` (tests/markmap-view.test.ts)

## UR-9 Keep files readable for people and LLMs

### R-34 Node identity and graph metadata

- `[R-34] renders a read-only graph file without a note dot` (tests/acceptance/markmap.spec.ts)
- `[R-34] accepts the marker without spaces and with trailing spaces` (tests/graph.test.ts)
- `[R-34] copy mints only referenced identities and merges the graph on paste` (tests/graph.test.ts)
- `[R-34] copy never duplicates the document graph block` (tests/graph.test.ts)
- `[R-34] copy omits a partially copied group` (tests/graph.test.ts)
- `[R-34] copy omits an edge to a node outside the subtree` (tests/graph.test.ts)
- `[R-34] delete keeps a group that still has a root` (tests/graph.test.ts)
- `[R-34] delete removes affected edges, groups, and unused markers` (tests/graph.test.ts)
- `[R-34] delete survives a graph block inside the deleted section` (tests/graph.test.ts)
- `[R-34] drops weights on copy and paste while keeping referenced identities` (tests/graph.test.ts)
- `[R-34] gives a title or synthetic root the implicit root identity` (tests/graph.test.ts)
- `[R-34] keeps a marker through rename, reorder, and move` (tests/graph.test.ts)
- `[R-34] keeps the document bytes through parse and save` (tests/graph.test.ts)
- `[R-34] mintIdentity grows the id and refuses when the space is exhausted` (tests/graph.test.ts)
- `[R-34] mintIdentity is deterministic with injected randomness` (tests/graph.test.ts)
- `[R-34] parses a trailing marker as a node identity` (tests/graph.test.ts)
- `[R-34] parses and validates task weight markers` (tests/graph.test.ts)
- `[R-34] parses edges, groups, identities, and leaves no note` (tests/graph.test.ts)
- `[R-34] preserves existing convention issues through offset-shifting edits` (tests/graph.test.ts)
- `[R-34] preserves weighted unreferenced markers on cleanup and removes deleted subtrees` (tests/graph.test.ts)
- `[R-34] rejects a marker in a note fence and frontmatter` (tests/graph.test.ts)
- `[R-34] rejects a marker on the source-heading root` (tests/graph.test.ts)
- `[R-34] rejects a marker that is not the final token` (tests/graph.test.ts)
- `[R-34] rejects a marker that spans more than one line` (tests/graph.test.ts)
- `[R-34] rejects a pasted marker without graph metadata` (tests/graph.test.ts)
- `[R-34] rejects a standalone marker` (tests/graph.test.ts)
- `[R-34] rejects an identity that no edge or group references` (tests/graph.test.ts)
- `[R-34] rejects dangling edges, empty groups, and repeated roots` (tests/graph.test.ts)
- `[R-34] rejects duplicate and misplaced graph blocks` (tests/graph.test.ts)
- `[R-34] rejects duplicate edges` (tests/graph.test.ts)
- `[R-34] rejects malformed and duplicate identities` (tests/graph.test.ts)
- `[R-34] rejects overlapping group subtrees` (tests/graph.test.ts)
- `[R-34] rejects self-loop edges` (tests/graph.test.ts)
- `[R-34] rejects two markers on one line` (tests/graph.test.ts)
- `[R-34] rejects unsafe HTML delimiters and unknown fields` (tests/graph.test.ts)
- `[R-34] rejects weights on the root or a non-task node and allows weighted task markers` (tests/graph.test.ts)
- `[R-34] reports malformed YAML without throwing or becoming a note` (tests/graph.test.ts)
- `[R-34] subtree copy omits every edge and group that references root` (tests/graph.test.ts)
- `[R-34] treats the id colon form as a comparison candidate only` (tests/graph.test.ts)
- `[R-34] whole root copy keeps the original graph block exactly once` (tests/graph.test.ts)

### R-38 Convention diagnostics

- `[R-38] ignores a rejected toast promise` (tests/app.test.ts)
- `[R-38] ignores empty diagnostics lists` (tests/app.test.ts)
- `[R-38] preserves document bytes and keeps notice hidden in fail-safe mode` (tests/app.test.ts)
- `[R-38] shows host toast when convention issues are reported` (tests/app.test.ts)
- `[R-38] CLI validator fails and reports E_GRAPH issues` (tests/conventions.test.ts)
- `[R-38] CLI validator fails and reports E_IDENTITY issues` (tests/conventions.test.ts)
- `[R-38] CLI validator fails and reports invalid task weights` (tests/conventions.test.ts)
- `[R-38] CLI validator runs across repository dev files by default` (tests/conventions.test.ts)
- `[R-38] CLI validator succeeds on valid markmap files` (tests/conventions.test.ts)
- `[R-38] does not throw when convention issues exist but onDiagnostics is not provided` (tests/markmap-view.test.ts)
- `[R-38] does not throw when new issues exist but onDiagnostics is not provided during edit` (tests/markmap-view.test.ts)
- `[R-38] reports initial convention issues through onDiagnostics callback` (tests/markmap-view.test.ts)
- `[R-38] reports new convention issues introduced during editing` (tests/markmap-view.test.ts)

## UR-10 Install in Orca

### R-39 Orca manifest

- `[R-39] builds the Orca bundle as an IIFE without module syntax` (tests/bundle.test.ts)
- `[R-39] loads one classic script in the Orca entry` (tests/bundle.test.ts)
- `[R-39] declares the Markmap custom editor` (tests/manifest.test.ts)
- `[R-39] declares the Markmap new file` (tests/manifest.test.ts)
- `[R-39] declares the Orca manifest fields` (tests/manifest.test.ts)
- `[R-39] ships a square Orca icon` (tests/manifest.test.ts)
- `[R-39] ships the Orca cover` (tests/manifest.test.ts)
- `[R-39] ships the Orca editor entry` (tests/manifest.test.ts)

### R-40 Orca editor sync

- `[R-40] disposes the editor once` (tests/orca-editor.test.ts)
- `[R-40] disposes the Orca session, theme listener, and map` (tests/orca-editor.test.ts)
- `[R-40] disposes the session when the final flush fails` (tests/orca-editor.test.ts)
- `[R-40] disposes the session when the mount fails` (tests/orca-editor.test.ts)
- `[R-40] emits a replacement document` (tests/orca-editor.test.ts)
- `[R-40] emits the current document and read-only state to a subscriber` (tests/orca-editor.test.ts)
- `[R-40] fails without the Orca document API` (tests/orca-editor.test.ts)
- `[R-40] flushes an open note on save` (tests/orca-editor.test.ts)
- `[R-40] flushes pending text on dispose` (tests/orca-editor.test.ts)
- `[R-40] ignores a rejected Orca link` (tests/orca-editor.test.ts)
- `[R-40] ignores an empty theme payload` (tests/orca-editor.test.ts)
- `[R-40] opens an external link through the Orca shell` (tests/orca-editor.test.ts)
- `[R-40] passes an empty Orca document to the core` (tests/orca-editor.test.ts)
- `[R-40] remounts the map on an outside replacement` (tests/orca-editor.test.ts)
- `[R-40] renders a read-only Orca document without editing` (tests/orca-editor.test.ts)
- `[R-40] renders the Orca document as an editable Markmap` (tests/orca-editor.test.ts)
- `[R-40] reports the Orca theme mode and follows changes` (tests/orca-editor.test.ts)
- `[R-40] sends a changed text to the Orca session` (tests/orca-editor.test.ts)
- `[R-40] skips an unchanged text and forwards a change` (tests/orca-editor.test.ts)
- `[R-40] tolerates an Orca frame without a shell` (tests/orca-editor.test.ts)
- `[R-40] updates the mounted map on a theme change` (tests/orca-editor.test.ts)
- `[R-40] warns on a notice and an unsupported file` (tests/orca-editor.test.ts)
- `[R-40] disposes the Orca editor on pagehide` (tests/orca-main.test.ts)
- `[R-40] fails when the frame renders no root` (tests/orca-main.test.ts)
- `[R-40] mounts the Orca editor on the frame root` (tests/orca-main.test.ts)
- `[R-40] reports a failed Orca mount` (tests/orca-main.test.ts)
- `[R-40] reports a missing Orca frame` (tests/orca-main.test.ts)

### R-41 Host isolation

- `[R-41] keeps the chat block out of the Orca entry` (tests/boundaries.test.ts)
- `[R-41] keeps the core and Orca sources free of the OpenChamber SDK` (tests/boundaries.test.ts)
- `[R-41] keeps the OpenChamber host free of the Orca frame` (tests/boundaries.test.ts)
- `[R-41] ships an Orca bundle without the OpenChamber host` (tests/boundaries.test.ts)
- `[R-41] ships the OpenChamber editor bundle without the Orca frame` (tests/boundaries.test.ts)

### R-42 Orca version sync

- `[R-42] keeps the Orca manifest on the package version` (tests/version-sync.test.ts)
- `[R-42] lets Release Please update the Orca manifest version` (tests/version-sync.test.ts)
- `[R-42] teaches the dev preview which files to update` (tests/version-sync.test.ts)

## UR-11 Prioritize tasks from a panel

### R-43 Task panel

- `[R-43] selects and centers a task from the panel and unfolds folded ancestors` (tests/acceptance/tasks.spec.ts)
- `[R-43] shows a flat task panel with markers, completed rows, filtering, and read-only click centering` (tests/acceptance/tasks.spec.ts)
- `[R-43] keeps the Tasks button and toggles it on a read-only file` (tests/app.test.ts)
- `[R-43] toggles the task panel from the toolbar and reflects pressed state` (tests/app.test.ts)
- `[R-43] opens the task panel from frontmatter state and renders ordered entries` (tests/markmap-view.test.ts)
- `[R-43] selects and focuses a node from an editable task row` (tests/markmap-view.test.ts)
- `[R-43] selects, unfolds, and centers a row in a read-only task panel` (tests/markmap-view.test.ts)
- `[R-43] toggles the panel from the view and notifies listeners` (tests/markmap-view.test.ts)
- `[R-43] does not treat persisted task panel state as an unknown map option` (tests/options.test.ts)
- `[R-43] styles the task panel, completed rows, and drop indicators with host tokens` (tests/styles.test.ts)
- `[R-43] renders labelled Tasks toolbar toggle with pressed state` (tests/task-menu.test.ts)
- `[R-43] hides completed rows without changing stored order and toggles the control` (tests/task-panel.test.ts)
- `[R-43] lists rows in order with vector markers, titles, done styling, and selection` (tests/task-panel.test.ts)
- `[R-43] omits the drag grip and ignores pointer drag on a read-only panel` (tests/task-panel.test.ts)
- `[R-43] renders a hidden panel until open and shows title, count, and hide control` (tests/task-panel.test.ts)
- `[R-43] restores focus to the re-rendered row and drops focus when it disappears` (tests/task-panel.test.ts)
- `[R-43] shows an empty state when there are no visible tasks` (tests/task-panel.test.ts)

### R-44 Task priorities

- `[R-44] drags a task priority and undoes and redoes it in one step` (tests/acceptance/tasks.spec.ts)
- `[R-44] dropping a weighted task back at its default position removes its marker` (tests/acceptance/tasks.spec.ts)
- `[R-44] keeps default order when a task weight is invalid and leaves bytes untouched` (tests/acceptance/tasks.spec.ts)
- `[R-44] rebalances squeezed task weights in one undo step` (tests/acceptance/tasks.spec.ts)
- `[R-44] reorders a task from a dragged row through the editor` (tests/markmap-view.test.ts)
- `[R-44] auto-scrolls the list near the top and bottom edges during a drag` (tests/task-panel.test.ts)
- `[R-44] completes a drag without an onMove callback` (tests/task-panel.test.ts)
- `[R-44] drags a row down after a neighbor with a drop indicator and suppresses its click` (tests/task-panel.test.ts)
- `[R-44] drags a row up before and after neighbors with mapped target indexes` (tests/task-panel.test.ts)
- `[R-44] handles a single row, non-primary buttons, other pointers, and cancel paths` (tests/task-panel.test.ts)
- `[R-44] handles drops at the ends, no-op drops, and hidden completed rows` (tests/task-panel.test.ts)
- `[R-44] reorders tasks with Alt+Arrow keys and skips edge or unrelated keys` (tests/task-panel.test.ts)
- `[R-44] orders tasks by default tree weights, explicit weights, and tree-order ties` (tests/task-state.test.ts)
- `[R-44] reports invalid or non-task weights and keeps them out of ordering` (tests/task-state.test.ts)
- `[R-44] sets top, midpoint, bottom, default-reset, and rebalanced priorities` (tests/task-state.test.ts)

### R-45 Task panel state

- `[R-45] persists panel state in frontmatter and restores it through undo, redo, and reopen` (tests/acceptance/tasks.spec.ts)
- `[R-45] refuses conflicting frontmatter with a notice and unchanged panel state` (tests/acceptance/tasks.spec.ts)
- `[R-45] refuses non-boolean panel state in editable and read-only maps` (tests/acceptance/tasks.spec.ts)
- `[R-45] toggles a read-only task panel locally without changing bytes or dirty state` (tests/acceptance/tasks.spec.ts)
- `[R-45] keeps panel state unchanged when the editor refuses a frontmatter update` (tests/markmap-view.test.ts)
- `[R-45] refreshes rows and visibility when the editor source changes` (tests/markmap-view.test.ts)
- `[R-45] reports invalid panel state on open and refuses editable and read-only toggles` (tests/markmap-view.test.ts)
- `[R-45] toggles a read-only task panel locally without changing the document` (tests/markmap-view.test.ts)
- `[R-45] toggles hide completed through the editor and filters rows` (tests/markmap-view.test.ts)
- `[R-45] removes listeners and detaches the panel on destroy` (tests/task-panel.test.ts)
- `[R-45] removes generated frontmatter and refuses invalid YAML` (tests/task-state.test.ts)
- `[R-45] writes non-default panel state and preserves frontmatter bytes` (tests/task-state.test.ts)
