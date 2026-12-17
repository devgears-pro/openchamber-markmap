import { type Document, type RandomSource, type TaskPanelState } from '@markmap/model';
import type { Plan } from './commands';
export declare function planSetTaskPanel(doc: Document, state: TaskPanelState, nodeId?: string | null): Plan;
export declare function planMoveTask(doc: Document, nodeId: string, index: number, random?: RandomSource): Plan;
