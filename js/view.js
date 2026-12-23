export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(props)) {
    if (name === 'text') node.textContent = value;
    else node.setAttribute(name, value);
  }
  node.append(...children);
  return node;
}

function amountButton({ name, amount }) {
  return el('button', {
    type: 'button',
    class: amount ? 'amount' : 'amount is-unset',
    'data-action': 'edit',
    'aria-label': amount ? `Menge ${amount}, ${name} ändern` : `Menge für ${name} eintragen`,
    text: amount || 'Menge',
  });
}

export function renderItem(item) {
  const checkbox = el('input', { type: 'checkbox' });
  checkbox.checked = item.done;

  // Das Label umschliesst Kästchen und Namen, damit fast die ganze Zeile als Tippfläche dient.
  const label = el('label', { class: 'item-main' }, checkbox, el('span', { class: 'item-name', text: item.name }));
  if (item.done && item.amount) label.append(el('span', { class: 'item-amount', text: item.amount }));

  const row = el('li', { class: 'item', 'data-id': item.id }, label);
  if (!item.done) row.append(amountButton(item));
  row.append(el('button', {
    type: 'button',
    class: 'remove',
    'data-action': 'remove',
    'aria-label': `Löschen: ${item.name}`,
    text: '×',
  }));
  return row;
}

export function summarize(items) {
  const done = items.filter((item) => item.done).length;
  const open = items.length - done;
  if (items.length === 0) return '';
  if (open === 0) return 'Alles im Wagen';
  return done === 0 ? `${open} offen` : `${open} offen, ${done} im Wagen`;
}
