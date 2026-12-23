import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseEntry, parseLines, toMessage } from '../js/entry.js';

test('trennt Menge und Produkt', () => {
  const cases = {
    '2 Milch': ['2', 'Milch'],
    '2x Milch': ['2', 'Milch'],
    '2 x Milch': ['2', 'Milch'],
    '500g Mehl': ['500 g', 'Mehl'],
    '1,5 l Wasser': ['1,5 l', 'Wasser'],
    '1 Bund Petersilie': ['1 Bund', 'Petersilie'],
    '3 Gurken': ['3', 'Gurken'],
    '2 Lauch': ['2', 'Lauch'],
    '  Rotes   Pesto ': ['', 'Rotes Pesto'],
    '100% Orangensaft': ['', '100% Orangensaft'],
    '7': ['', '7'],
  };
  for (const [input, [amount, name]] of Object.entries(cases)) {
    assert.deepEqual(parseEntry(input), { name, amount }, input);
  }
});

test('liest eine eingefügte Nachricht zeilenweise', () => {
  const text = 'Für morgen:\r\n- 2 Milch\r\n• Brot\n[x] Eier\n\n1. Butter\n';
  assert.deepEqual(parseLines(text), [
    { name: 'Milch', amount: '2' },
    { name: 'Brot', amount: '' },
    { name: 'Eier', amount: '' },
    { name: 'Butter', amount: '' },
  ]);
});

test('eine geteilte Liste lässt sich wieder einfügen', () => {
  const items = [{ name: 'Mehl', amount: '500 g' }, { name: 'Milch', amount: '2' }, { name: 'Brot', amount: '' }];
  assert.equal(toMessage(items), 'Einkaufsliste:\n- 500 g Mehl\n- 2 Milch\n- Brot');
  assert.deepEqual(parseLines(toMessage(items)), items);
});
