import type { Document, EditNode } from './types';
export declare const TASK_MARKERS: readonly ['○', '◔', '◑', '◐', '◕', '◓', '✅'];
export type TaskMarker = (typeof TASK_MARKERS)[number];
export declare const TASK_WEIGHT_GAP = 1000000;
export interface TaskEntry {
    nodeId: string;
    marker: TaskMarker;
    title: string;
    completed: boolean;
    defaultWeight: number;
    weight: number | null;
    effectiveWeight: number;
}
export interface TaskPanelState {
    open: boolean;
    hideCompleted: boolean;
}
export declare function taskMarkerOf(text: string): TaskMarker | null;
export declare function taskTitleOf(text: string): string;
export declare function isTaskNode(doc: Document, node: EditNode): boolean;
export declare function taskEntries(doc: Document): TaskEntry[];
export declare function orderedTaskEntries(doc: Document): TaskEntry[];
export declare function readTaskPanelState(frontmatter: unknown): TaskPanelState;
export declare function taskPanelStateError(frontmatter: unknown): string | null;
