import { connectHost } from '@openchamber/sdk';

import { mountOpenChamberEditor } from './hosts/openchamber/editor';
import { createMarkmapView } from './markmap/view';

const root = document.querySelector<HTMLElement>('#root');
if (root === null) throw new Error('Markmap: missing #root');

mountOpenChamberEditor(connectHost(), root, { createMarkmap: createMarkmapView });
