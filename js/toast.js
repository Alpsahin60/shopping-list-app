import { el } from './view.js';

const VISIBLE_MS = 8000;

export function createToast(container) {
  let timer;

  function hide() {
    clearTimeout(timer);
    container.replaceChildren();
  }

  function restartTimer() {
    clearTimeout(timer);
    if (container.childElementCount > 0) timer = setTimeout(hide, VISIBLE_MS);
  }

  function show(message, onUndo) {
    const children = [el('p', { text: message })];
    if (onUndo) {
      const button = el('button', { type: 'button', text: 'Rückgängig' });
      button.addEventListener('click', () => {
        hide();
        onUndo();
      });
      children.push(button);
    }
    container.replaceChildren(...children);
    restartTimer();
  }

  // Wer den Knopf gerade ansteuert, soll ihn nicht unter der Hand verlieren.
  for (const type of ['pointerenter', 'focusin']) container.addEventListener(type, () => clearTimeout(timer));
  for (const type of ['pointerleave', 'focusout']) container.addEventListener(type, restartTimer);

  return { show, hide };
}
