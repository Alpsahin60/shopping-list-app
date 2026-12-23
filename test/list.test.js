import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addEntries, editItem, putBack, removeItems, restoreItems, setDone } from '../js/list.js';

const make = (...names) => addEntries([], names.map((name) => ({ name })), 1).items;
const names = (items) => items.map((item) => item.name);

test('legt Einträge in der eingegebenen Reihenfolge an und übergeht leere', () => {
  const { items } = addEntries(make('Milch'), [{ name: '  ' }, { name: 'Brot', amount: '2' }], 1);
  assert.deepEqual(items, [
    { id: 1, name: 'Milch', amount: '', done: false },
    { id: 2, name: 'Brot', amount: '2', done: false },
  ]);
});

test('führt dasselbe Produkt nicht doppelt', () => {
  const first = addEntries([], [{ name: 'Milch', amount: '1' }], 1).items;
  const unchanged = addEntries(first, [{ name: 'milch' }]);
  assert.equal(unchanged.known, 1);
  assert.deepEqual(unchanged.items, first);
  assert.equal(addEntries(first, [{ name: 'MILCH', amount: '3' }]).items[0].amount, '3');
});

test('holt ein gekauftes Produkt ohne die alte Menge zurück auf die Liste', () => {
  const bought = setDone(addEntries([], [{ name: 'Milch', amount: '4' }], 1).items, 1, true);
  assert.deepEqual(addEntries(bought, [{ name: 'Milch' }]).items, [{ id: 1, name: 'Milch', amount: '', done: false }]);
});

test('ändert einen Eintrag, aber nicht zu einem leeren Namen', () => {
  assert.deepEqual(editItem(make('Milch'), 1, { name: 'Hafermilch', amount: '2' })[0], { id: 1, name: 'Hafermilch', amount: '2', done: false });
  assert.throws(() => editItem(make('Milch'), 1, { name: ' ' }), TypeError);
});

test('Rückgängig stellt die alte Reihenfolge her und behält Neues', () => {
  const items = make('A', 'B', 'C');
  const later = addEntries(removeItems(items, [1, 2]), [{ name: 'D' }], 10).items;
  assert.deepEqual(names(putBack(later, items.slice(0, 2))), ['A', 'B', 'C', 'D']);
  assert.deepEqual(putBack(items, items), items);
});

test('übernimmt aus dem Speicher nur gültige Einträge', () => {
  const { items, intact } = restoreItems([null, {}, { id: 3, name: 'Brot', done: true }, { id: 3, name: 'doppelt' }]);
  assert.deepEqual(items, [{ id: 3, name: 'Brot', amount: '', done: true }]);
  assert.equal(intact, false);
});
