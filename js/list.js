const NAME_MAX = 80;
const AMOUNT_MAX = 16;

const text = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '');
const sameName = (a, b) => a.toLocaleLowerCase('de') === b.toLocaleLowerCase('de');

// Die Nummer hält zugleich die Reihenfolge fest. Darum lässt sich ein gelöschter
// Eintrag ohne gemerkte Position wieder einsortieren.
const nextId = (items, now) => Math.max(now, ...items.map((item) => item.id + 1));
const byId = (a, b) => a.id - b.id;

/**
 * Macht aus gespeicherten Daten eine gültige Liste.
 * `intact` ist false, sobald dabei etwas verworfen werden musste.
 */
export function restoreItems(value) {
  if (!Array.isArray(value)) return { items: [], intact: false };

  const items = [];
  let intact = true;
  for (const entry of value) {
    const name = text(entry?.name, NAME_MAX);
    const usable = name && Number.isSafeInteger(entry.id) && !items.some((item) => item.id === entry.id);
    if (usable) items.push({ id: entry.id, name, amount: text(entry.amount, AMOUNT_MAX), done: entry.done === true });
    else intact = false;
  }
  return { items: items.sort(byId), intact };
}

/**
 * Was schon auf der Liste steht, kommt nicht doppelt dazu: Eine neue Menge ersetzt
 * die alte, und was im Wagen lag, wird wieder offen.
 */
export function addEntries(items, entries, now = Date.now()) {
  let next = items;
  const touched = [];
  let known = 0;

  for (const entry of entries) {
    const name = text(entry.name, NAME_MAX);
    const amount = text(entry.amount, AMOUNT_MAX);
    if (!name) continue;

    const existing = next.find((item) => sameName(item.name, name));
    if (existing) {
      if (!existing.done) known += 1;
      const changed = { ...existing, amount: amount || (existing.done ? '' : existing.amount), done: false };
      next = next.map((item) => (item === existing ? changed : item));
      touched.push(existing.id);
    } else {
      const id = nextId(next, now);
      next = [...next, { id, name, amount, done: false }];
      touched.push(id);
    }
  }
  return { items: next, touched, known };
}

export function editItem(items, id, fields) {
  const name = text(fields.name, NAME_MAX);
  if (!name) throw new TypeError('Ein Eintrag braucht einen Namen.');
  return items.map((item) => (item.id === id ? { ...item, name, amount: text(fields.amount, AMOUNT_MAX) } : item));
}

export function setDone(items, id, done) {
  return items.map((item) => (item.id === id ? { ...item, done } : item));
}

export function removeItems(items, ids) {
  return items.filter((item) => !ids.includes(item.id));
}

export function putBack(items, removed) {
  const missing = removed.filter(({ id }) => !items.some((item) => item.id === id));
  return [...items, ...missing].sort(byId);
}
