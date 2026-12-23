import { restoreItems } from './list.js';

const KEY = 'einkaufsliste';

/**
 * `getStorage` ist eine Funktion, weil schon der Zugriff auf window.localStorage
 * einen Fehler wirft, wenn der Browser Websitedaten sperrt.
 */
export function createStore(getStorage) {
  // Solange ein beschädigter Rohwert nicht gesichert ist, darf ihn nichts überschreiben.
  let locked = false;

  function save(items) {
    if (locked) return false;
    try {
      getStorage().setItem(KEY, JSON.stringify(items));
      return true;
    } catch {
      return false;
    }
  }

  function parse(raw) {
    try {
      return restoreItems(JSON.parse(raw));
    } catch {
      return { items: [], intact: false };
    }
  }

  function load(now = new Date()) {
    locked = false;
    let raw;
    try {
      raw = getStorage().getItem(KEY);
    } catch {
      return { items: [], problem: 'unavailable' };
    }
    if (raw === null) return { items: [], problem: null };

    const { items, intact } = parse(raw);
    if (intact) return { items, problem: null };

    try {
      getStorage().setItem(`${KEY}-sicherung-${now.toISOString()}`, raw);
    } catch {
      locked = true;
      return { items, problem: 'locked' };
    }
    save(items);
    return { items, problem: 'damaged' };
  }

  return { load, save, key: KEY };
}
