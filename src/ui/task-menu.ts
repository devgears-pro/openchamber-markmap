import { createIcon } from './icons';

type TaskMenu = HTMLDivElement & {
  readonly setOpen: (open: boolean) => void;
};

export const createTaskMenu = (onToggle: () => void): TaskMenu => {
  const menu = document.createElement('div');
  menu.className = 'mm-tasks-menu';
  menu.setAttribute('role', 'group');
  menu.setAttribute('aria-label', 'Tasks');
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'mm-layout-button mm-task-toolbar-button';
  button.setAttribute('aria-label', 'Tasks');
  button.title = 'Tasks';
  button.append(createIcon('tasks'));
  button.addEventListener('click', onToggle);
  menu.append(button);
  const setOpen = (open: boolean): void => {
    button.setAttribute('aria-pressed', String(open));
  };
  setOpen(false);
  return Object.assign(menu, { setOpen });
};
