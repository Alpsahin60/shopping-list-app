// Einheiten, die zur Menge gehören. Alles andere nach der Zahl ist das Produkt.
const UNITS = [
  'kg', 'g', 'mg', 'l', 'dl', 'cl', 'ml', 'liter', 'gramm', 'kilo',
  'stück', 'stk', 'pack', 'packung', 'packungen', 'pck', 'päckchen',
  'dose', 'dosen', 'flasche', 'flaschen', 'glas', 'gläser', 'becher', 'beutel',
  'bund', 'netz', 'kiste', 'kisten', 'tafel', 'tafeln', 'tube', 'tuben', 'scheiben',
].join('|');

const WITH_AMOUNT = new RegExp(`^(\\d+(?:[.,/]\\d+)?)\\s*(?:[x×]|(${UNITS})\\.?)?\\s+(\\S.*)$`, 'iu');

/** "500g Mehl" → { amount: "500 g", name: "Mehl" } */
export function parseEntry(input) {
  const text = input.trim().replace(/\s+/g, ' ');
  const match = text.match(WITH_AMOUNT);
  if (!match) return { name: text, amount: '' };
  const [, number, unit, name] = match;
  return { name, amount: unit ? `${number} ${unit}` : number };
}

const BULLET = /^\s*(?:[-*•–]|\[[ x]?\]|\d+[.)](?=\s))\s*/i;

/** Eine eingefügte Nachricht: ein Produkt pro Zeile, Titelzeilen mit Doppelpunkt fallen weg. */
export function parseLines(text) {
  return text
    .split(/\r?\n/)
    .map((line) => line.replace(BULLET, '').trim())
    .filter((line) => line && !line.endsWith(':'))
    .map(parseEntry);
}

export function toMessage(items) {
  const lines = items.map(({ name, amount }) => `- ${amount ? `${amount} ` : ''}${name}`);
  return ['Einkaufsliste:', ...lines].join('\n');
}
