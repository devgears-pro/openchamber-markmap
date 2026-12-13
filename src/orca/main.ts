import { messageOf } from '../markmap/errors';
import { createMarkmapView } from '../markmap/view';
import { mountOrcaEditor } from '../hosts/orca/editor';

const root = document.querySelector<HTMLElement>('#root');
if (root === null) throw new Error('Markmap: missing #root');

const showError = (message: string): void => {
  root.textContent = message;
  console.error(`Markmap: ${message}`);
};

const start = async (): Promise<void> => {
  const { orca } = window;
  if (orca === undefined) throw new Error('missing Orca frame');
  const mount = await mountOrcaEditor(orca, root, { createMarkmap: createMarkmapView });
  window.addEventListener(
    'pagehide',
    () => {
      mount.dispose();
    },
    { once: true },
  );
};

void start().catch((error: unknown) => {
  showError(messageOf(error));
});
