export type EmptyTopicRect = {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
};

export type EmptyTopicInstance = {
  readonly element: HTMLButtonElement;
  update: (visible: boolean, rect?: EmptyTopicRect) => void;
  destroy: () => void;
};

export const createEmptyTopic = (onActivate: () => void): EmptyTopicInstance => {
  const element = document.createElement('button');
  element.type = 'button';
  element.className = 'mm-editor-empty-topic';
  element.textContent = 'Topic';
  element.setAttribute('aria-label', 'Start editing the topic');
  element.hidden = true;

  const handleClick = (event: MouseEvent): void => {
    event.preventDefault();
    event.stopPropagation();
    onActivate();
  };

  element.addEventListener('click', handleClick);

  const update = (visible: boolean, rect?: EmptyTopicRect): void => {
    element.hidden = !visible;
    if (!visible || rect === undefined) return;
    element.style.left = `${rect.x + rect.width / 2}px`;
    element.style.top = `${rect.y + rect.height / 2}px`;
  };

  const destroy = (): void => {
    element.removeEventListener('click', handleClick);
    element.remove();
  };

  return { element, update, destroy };
};
