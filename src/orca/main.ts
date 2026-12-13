import { messageOf } from '../markmap/errors';
import { createMarkmapView } from '../markmap/view';
import { mountOrcaEditor } from '../hosts/orca/editor';

const root = document.querySelector<HTMLElement>('#root');
if (root === null) throw new Error('Markmap: missing #root');

const start = async (): Promise<void> => {
  const { orca } = window;
  if (orca === undefined) throw new Error('missing Orca frame');
  await mountOrcaEditor(orca, root, { createMarkmap: createMarkmapView });
};

void start().catch((error: unknown) => {
  console.error(`Markmap: ${messageOf(error)}`);
});
