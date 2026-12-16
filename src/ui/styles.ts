export const STYLE_ID = 'markmap-styles';

const MARKMAP_CSS = `
  html, body, #root { height: 100%; }
  html, body {
    margin: 0;
    background: var(--oc-bg, #1b1b1f);
    color: var(--oc-fg, #ececf1);
    font-family: var(--oc-font, system-ui, -apple-system, "Segoe UI", sans-serif);
    font-size: 13px;
  }
  .mm-stage {
    position: absolute;
    inset: 0;
    display: flex;
    overflow: hidden;
    background: var(--oc-bg, #1b1b1f);
  }
  .mm-editor-surface {
    position: relative;
    flex: 1 1 auto;
    min-width: 0;
    min-height: 0;
    color: var(--oc-fg, #ececf1);
    font: 400 16px/20px var(--oc-font, system-ui, -apple-system, "Segoe UI", sans-serif);
    outline: none;
  }
  .mm-markmap-svg {
    display: block;
    width: 100%;
    height: 100%;
    background: var(--oc-bg, #1b1b1f);
    --mm-edge-relation: var(--oc-muted, #8b949e);
    --mm-edge-relation-label: var(--oc-fg, #ececf1);
  }
  .mm-editor-empty-topic {
    position: absolute;
    z-index: 1;
    transform: translate(-50%, -50%);
    margin: 0;
    padding: 12px 20px;
    border: 1px dashed var(--oc-muted, #8b949e);
    border-radius: 10px;
    background: var(--mm-soft-root-bg, #344456);
    color: var(--mm-soft-root-text, #ffffff);
    font: 600 16px/1.25 var(--oc-font, system-ui, -apple-system, "Segoe UI", sans-serif);
    opacity: 0.7;
    cursor: text;
  }
  .mm-editor-empty-topic:hover,
  .mm-editor-empty-topic:focus-visible {
    opacity: 1;
    outline: 2px solid var(--oc-focus, #0097e6);
    outline-offset: 2px;
  }
  .mm-editor-empty-topic[hidden] {
    display: none;
  }
  .mm-markmap-toolbar {
    position: absolute;
    top: 6px;
    right: 6px;
    z-index: 4;
    display: flex;
    align-items: center;
    gap: 3px;
    padding: 3px;
    border: 1px solid var(--oc-border, #34343c);
    border-radius: calc(var(--oc-radius, 9px) - 1px);
    background: var(--oc-elevated, #25252c);
    box-shadow: 0 3px 10px rgba(0, 0, 0, 0.12);
  }
  .mm-markmap-toolbar > .markmap-toolbar {
    gap: 2px;
    padding: 0;
    border: 0;
    border-radius: 0;
    background: transparent;
    color: var(--oc-muted, #8d8d99);
    font: 12px/1.2 var(--oc-font, system-ui, -apple-system, "Segoe UI", sans-serif);
  }
  .mm-markmap-toolbar .markmap-toolbar button,
  .mm-markmap-toolbar .markmap-toolbar select {
    min-width: 28px;
    height: 28px;
    padding: 0 4px;
    border-radius: 6px;
    color: inherit;
  }
  .mm-markmap-toolbar .markmap-toolbar button {
    padding: 0;
  }
  .mm-markmap-toolbar .markmap-toolbar button:hover:enabled,
  .mm-markmap-toolbar .markmap-toolbar select:hover:enabled {
    background: var(--oc-hover, rgba(255, 255, 255, 0.06));
    color: var(--oc-fg, #ececf1);
  }
  .mm-markmap-toolbar .markmap-toolbar :focus-visible {
    outline: 2px solid var(--oc-focus, #6ea8fe);
    outline-offset: -2px;
    color: var(--oc-fg, #ececf1);
  }
  .mm-markmap-toolbar .markmap-toolbar svg {
    display: block;
    width: 16px;
    height: 16px;
    margin: auto;
  }
  .mm-markmap-toolbar .markmap-toolbar path {
    fill: none;
    stroke: currentColor;
    stroke-width: 1.5;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .mm-clipboard-sink {
    position: absolute;
    top: 0;
    left: 0;
    width: 1px;
    height: 1px;
    padding: 0;
    border: 0;
    opacity: 0;
    pointer-events: none;
    resize: none;
  }
  .mm-layout-menu {
    display: flex;
    align-items: center;
    gap: 2px;
    margin: 0;
    padding-left: 6px;
    border-left: 1px solid var(--oc-border, #34343c);
  }
  .mm-layout-button {
    display: grid;
    place-items: center;
    width: 28px;
    height: 28px;
    padding: 0;
    border: 0;
    border-radius: 6px;
    background: transparent;
    color: var(--oc-muted, #8d8d99);
    cursor: pointer;
  }
  .mm-layout-button:hover {
    background: var(--oc-hover, rgba(255, 255, 255, 0.06));
    color: var(--oc-fg, #ececf1);
  }
  .mm-layout-button[aria-pressed="true"] {
    color: var(--oc-fg, #ececf1);
  }
  .mm-layout-button:focus-visible {
    outline: 2px solid var(--oc-focus, #6ea8fe);
    outline-offset: -2px;
    color: var(--oc-fg, #ececf1);
  }
  .mm-layout-button svg {
    display: block;
    width: 16px;
    height: 16px;
  }
  .mm-layout-button path {
    fill: none;
    stroke: currentColor;
    stroke-width: 1.5;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .mm-marker-menu {
    position: relative;
    display: flex;
    align-items: center;
    margin: 0;
    padding-left: 6px;
    border-left: 1px solid var(--oc-border, #34343c);
  }
  .mm-notes-menu {
    display: flex;
    align-items: center;
    margin: 0;
    padding-left: 6px;
    border-left: 1px solid var(--oc-border, #34343c);
  }
  .mm-group-menu {
    display: flex;
    align-items: center;
    margin: 0;
    padding-left: 6px;
    border-left: 1px solid var(--oc-border, #34343c);
  }
  .mm-tasks-menu {
    display: flex;
    align-items: center;
    margin: 0;
    padding-left: 6px;
    border-left: 1px solid var(--oc-border, #34343c);
  }
  .mm-task-toolbar-button {
    display: grid;
    place-items: center;
    width: 28px;
    height: 28px;
    padding: 0;
    border: 0;
    border-radius: 6px;
    background: transparent;
    color: var(--oc-muted, #8d8d99);
    cursor: pointer;
  }
  .mm-task-toolbar-button:hover {
    background: var(--oc-hover, rgba(255, 255, 255, 0.06));
    color: var(--oc-fg, #ececf1);
  }
  .mm-task-toolbar-button[aria-pressed="true"] {
    background: var(--oc-hover, rgba(255, 255, 255, 0.06));
    color: var(--oc-fg, #ececf1);
  }
  .mm-task-toolbar-button:focus-visible {
    outline: 2px solid var(--oc-focus, #6ea8fe);
    outline-offset: -2px;
    color: var(--oc-fg, #ececf1);
  }
  .mm-task-toolbar-button svg {
    display: block;
    width: 16px;
    height: 16px;
  }
  .mm-task-toolbar-button path {
    fill: none;
    stroke: currentColor;
    stroke-width: 1.5;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .mm-task-panel {
    position: absolute;
    top: 12px;
    left: 12px;
    z-index: 3;
    display: flex;
    flex-direction: column;
    width: 300px;
    max-height: 55%;
    box-sizing: border-box;
    overflow: hidden;
    border: 1px solid var(--oc-border, #34343c);
    border-radius: calc(var(--oc-radius, 9px) - 1px);
    background: var(--oc-elevated, #25252c);
    color: var(--oc-fg, #ececf1);
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.24);
    font: 400 12.5px/1.35 var(--oc-font, system-ui, -apple-system, "Segoe UI", sans-serif);
    text-align: left;
    user-select: none;
  }
  .mm-task-panel[hidden] {
    display: none;
  }
  .mm-task-head {
    display: flex;
    align-items: center;
    gap: 6px;
    flex: none;
    height: 34px;
    padding: 0 6px 0 10px;
    border-bottom: 1px solid var(--oc-border, #34343c);
  }
  .mm-task-title {
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0.2px;
  }
  .mm-task-count {
    color: var(--oc-muted, #8d8d99);
    font-size: 11px;
    font-variant-numeric: tabular-nums;
  }
  .mm-task-hide {
    display: grid;
    place-items: center;
    margin-left: auto;
    width: 24px;
    height: 24px;
    padding: 0;
    border: 0;
    border-radius: 5px;
    background: transparent;
    color: var(--oc-muted, #8d8d99);
    cursor: pointer;
  }
  .mm-task-hide:hover,
  .mm-task-hide[aria-pressed="true"] {
    background: var(--oc-hover, rgba(255, 255, 255, 0.06));
    color: var(--oc-fg, #ececf1);
  }
  .mm-task-hide:focus-visible {
    outline: 2px solid var(--oc-focus, #6ea8fe);
    outline-offset: -2px;
    color: var(--oc-fg, #ececf1);
  }
  .mm-task-hide svg {
    display: block;
    width: 16px;
    height: 16px;
  }
  .mm-task-hide path {
    fill: none;
    stroke: currentColor;
    stroke-width: 1.4;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .mm-task-list {
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
    padding: 4px 0;
  }
  .mm-task-row {
    position: relative;
    display: flex;
    align-items: center;
    gap: 7px;
    width: 100%;
    height: 32px;
    padding: 0 10px 0 6px;
    border: 0;
    border-radius: 0;
    background: transparent;
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;
  }
  .mm-task-panel-readonly .mm-task-row {
    padding-left: 10px;
  }
  .mm-task-row:hover {
    background: var(--oc-hover, rgba(255, 255, 255, 0.06));
  }
  .mm-task-row:focus-visible {
    outline: 2px solid var(--oc-focus, #6ea8fe);
    outline-offset: -2px;
  }
  .mm-task-row-selected {
    box-shadow: inset 0 0 0 1.5px var(--oc-success, #12b76a);
  }
  .mm-task-row-done .mm-task-label {
    text-decoration: line-through;
    color: var(--oc-muted, #8d8d99);
  }
  .mm-task-row-done .mm-task-state {
    opacity: 0.72;
  }
  .mm-task-row-dragging {
    opacity: 0.4;
  }
  .mm-task-row.mm-task-drop-before::before,
  .mm-task-row.mm-task-drop-after::after {
    content: "";
    position: absolute;
    right: 8px;
    left: 8px;
    z-index: 2;
    height: 2px;
    border-radius: 2px;
    background: var(--oc-success, #12b76a);
  }
  .mm-task-row.mm-task-drop-before::before {
    top: -1px;
  }
  .mm-task-row.mm-task-drop-after::after {
    bottom: -1px;
  }
  .mm-task-grip {
    display: grid;
    place-items: center;
    flex: none;
    width: 14px;
    height: 24px;
    color: var(--oc-muted, #8d8d99);
    opacity: 0.55;
    cursor: grab;
  }
  .mm-task-row:hover .mm-task-grip {
    opacity: 1;
  }
  .mm-task-state {
    display: grid;
    place-items: center;
    flex: none;
    width: 16px;
    height: 16px;
  }
  .mm-task-state svg {
    display: block;
    width: 16px;
    height: 16px;
  }
  .mm-task-label {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .mm-task-empty {
    padding: 10px;
    color: var(--oc-muted, #8d8d99);
    font-size: 12px;
  }
  .mm-task-empty-hidden {
    display: none;
  }
  .mm-marker-toolbar-button {
    display: grid;
    place-items: center;
    width: 28px;
    height: 28px;
    padding: 0;
    border: 0;
    border-radius: 6px;
    background: transparent;
    color: var(--oc-muted, #8d8d99);
    cursor: pointer;
  }
  .mm-marker-toolbar-button:hover {
    background: var(--oc-hover, rgba(255, 255, 255, 0.06));
    color: var(--oc-fg, #ececf1);
  }
  .mm-marker-toolbar-button:focus-visible {
    outline: 2px solid var(--oc-focus, #6ea8fe);
    outline-offset: -2px;
    color: var(--oc-fg, #ececf1);
  }
  .mm-marker-toolbar-button svg {
    display: block;
    width: 16px;
    height: 16px;
  }
  .mm-marker-toolbar-button path {
    fill: none;
    stroke: currentColor;
    stroke-width: 1.5;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .mm-marker-popover {
    position: fixed;
    z-index: 100;
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 8px;
    width: 224px;
    box-sizing: border-box;
    max-height: min(440px, calc(100vh - 16px));
    overflow-y: auto;
    overflow-x: hidden;
    background: var(--oc-elevated, #25252c);
    border: 1px solid var(--oc-border, #34343c);
    border-radius: calc(var(--oc-radius, 9px) - 1px);
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.28);
    user-select: none;
  }
  .mm-marker-groups {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .mm-marker-category {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .mm-marker-category-label {
    font-size: 10px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    color: var(--oc-muted, #8d8d99);
    padding: 0 2px;
  }
  .mm-marker-grid {
    display: grid;
    grid-template-columns: repeat(7, 26px);
    gap: 2px;
  }
  .mm-marker-button {
    display: grid;
    place-items: center;
    width: 26px;
    height: 26px;
    padding: 0;
    border: 0;
    border-radius: 4px;
    background: transparent;
    cursor: pointer;
  }
  .mm-marker-button:hover {
    background: var(--oc-hover, rgba(255, 255, 255, 0.08));
  }
  .mm-marker-button:focus-visible {
    outline: 2px solid var(--oc-focus, #6ea8fe);
    outline-offset: -1px;
  }
  .mm-marker-remove-button {
    display: block;
    width: 100%;
    padding: 4px 6px;
    border: 0;
    border-top: 1px solid var(--oc-border, #34343c);
    border-radius: 0 0 4px 4px;
    background: transparent;
    color: var(--oc-muted, #8d8d99);
    font: 11px/1.2 var(--oc-font, system-ui, sans-serif);
    text-align: center;
    cursor: pointer;
  }
  .mm-marker-remove-button:hover {
    background: var(--oc-hover, rgba(255, 255, 255, 0.06));
    color: var(--oc-fg, #ececf1);
  }
  .mm-marker-remove-button:focus-visible {
    outline: 2px solid var(--oc-focus, #6ea8fe);
    outline-offset: -1px;
    color: var(--oc-fg, #ececf1);
  }
  .mm-notice {
    position: absolute;
    right: 12px;
    bottom: 12px;
    left: 12px;
    z-index: 5;
    padding: 7px 10px;
    border: 1px solid var(--oc-border, #34343c);
    border-radius: calc(var(--oc-radius, 9px) * 0.7);
    background: var(--oc-elevated, #25252c);
    color: var(--oc-warning-text, #f0c36a);
    font-size: 12px;
  }
  .mm-notice[hidden] { display: none; }
  .mm-error {
    position: absolute;
    inset: 0;
    z-index: 6;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 24px;
    background: var(--oc-bg, #1b1b1f);
    color: var(--oc-muted, #8d8d99);
    text-align: center;
  }
  .mm-error p { max-width: 52ch; margin: 0; }
`;

export const ensureStyles = (target: Document): void => {
  if (target.getElementById(STYLE_ID) !== null) return;
  const style = target.createElement('style');
  style.id = STYLE_ID;
  style.textContent = MARKMAP_CSS;
  target.head.append(style);
};
