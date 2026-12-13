import { beforeEach, describe, expect, test, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  mountOrcaEditor: vi.fn(),
  createMarkmapView: vi.fn(),
}));

vi.mock('../src/hosts/orca/editor', () => ({ mountOrcaEditor: mocks.mountOrcaEditor }));
vi.mock('../src/markmap/view', () => ({ createMarkmapView: mocks.createMarkmapView }));

const frame = { on: () => ({ dispose: () => undefined }) };

describe('Orca editor bootstrap', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    vi.restoreAllMocks();
    document.body.replaceChildren();
    window.orca = frame;
  });

  test('[R-40] mounts the Orca editor on the frame root', async () => {
    const root = document.createElement('div');
    root.id = 'root';
    document.body.append(root);
    mocks.mountOrcaEditor.mockResolvedValue({
      dispose: () => undefined,
      snapshot: () => ({ content: '' }),
    });

    await import('../src/orca/main');
    await Promise.resolve();

    expect(mocks.mountOrcaEditor).toHaveBeenCalledOnce();
    expect(mocks.mountOrcaEditor).toHaveBeenCalledWith(frame, root, {
      createMarkmap: mocks.createMarkmapView,
    });
  });

  test('[R-40] fails when the frame renders no root', async () => {
    await expect(import('../src/orca/main')).rejects.toThrow('Markmap: missing #root');
    expect(mocks.mountOrcaEditor).not.toHaveBeenCalled();
  });

  test('[R-40] reports a missing Orca frame', async () => {
    const root = document.createElement('div');
    root.id = 'root';
    document.body.append(root);
    delete window.orca;
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    await import('../src/orca/main');
    await Promise.resolve();

    expect(error).toHaveBeenCalledWith('Markmap: missing Orca frame');
    expect(root.textContent).toBe('missing Orca frame');
    expect(mocks.mountOrcaEditor).not.toHaveBeenCalled();
  });

  test('[R-40] reports a failed Orca mount', async () => {
    const root = document.createElement('div');
    root.id = 'root';
    document.body.append(root);
    mocks.mountOrcaEditor.mockRejectedValue(new Error('boom'));
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    await import('../src/orca/main');
    await Promise.resolve();

    expect(error).toHaveBeenCalledWith('Markmap: boom');
    expect(root.textContent).toBe('boom');
  });

  test('[R-40] disposes the Orca editor on pagehide', async () => {
    const root = document.createElement('div');
    root.id = 'root';
    document.body.append(root);
    const dispose = vi.fn();
    mocks.mountOrcaEditor.mockResolvedValue({
      dispose,
      snapshot: () => ({ content: '' }),
    });

    await import('../src/orca/main');
    await Promise.resolve();
    window.dispatchEvent(new Event('pagehide'));

    expect(dispose).toHaveBeenCalledOnce();
  });
});
