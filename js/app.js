import { parseEntry, parseLines, toMessage } from './entry.js';
import { addEntries, editItem, putBack, removeItems, setDone } from './list.js';
import { createStore } from './storage.js';
import { createToast } from './toast.js';
import { el, renderItem, summarize } from './view.js';

const $ = (id) => document.getElementById(id);

const shelf = document.querySelector('.shelf');
const entry = $('entry');
const editor = $('editor');
const form = $('editor-form');
const nameError = $('name-error');
const shareButton = $('share');
const notice = $('notice');

const store = createStore(() => window.localStorage);
const toast = createToast($('toast'));

let items = [];
let editingId = null;

function render() {
  const open = items.filter((item) => !item.done);
  const done = items.filter((item) => item.done);

  $('open-items').replaceChildren(...open.map(renderItem));
  $('done-items').replaceChildren(...done.map(renderItem));
  $('open-items').hidden = open.length === 0;
  $('cart').hidden = done.length === 0;
  shareButton.hidden = open.length === 0;
  $('summary').textContent = summarize(items);

  const empty = $('empty');
  empty.hidden = open.length > 0;
  empty.textContent = done.length > 0
    ? 'Alles im Wagen.'
    : 'Die Liste ist leer. Schreib das erste Produkt auf oder füge eine Liste aus einer Nachricht ein.';
}

function showNotice(message) {
  notice.replaceChildren(el('p', { text: message }));
  notice.hidden = false;
}

const PROBLEMS = {
  damaged: 'Die gespeicherte Liste war beschädigt. Übernommen ist, was sich lesen liess. Die Originaldaten liegen als Sicherung im Speicher dieses Browsers.',
  locked: 'Die gespeicherte Liste ist beschädigt und der Speicher voll. Neue Änderungen werden nicht gespeichert, damit nichts überschrieben wird. Teile die Liste, bevor du die Seite schliesst.',
  unavailable: 'Der Browser gibt den Speicher für diese Seite nicht frei. Die Liste geht beim Schliessen verloren.',
};

function load() {
  const result = store.load();
  items = result.items;
  if (result.problem) showNotice(PROBLEMS[result.problem]);
  render();
}

function commit(next) {
  items = next;
  if (!store.save(items) && notice.hidden) {
    showNotice('Die letzte Änderung liess sich nicht speichern. Vermutlich ist der Speicher des Browsers voll.');
  }
  render();
}

const rowOf = (id) => shelf.querySelector(`[data-id="${id}"]`);

/** Nach dem Neuzeichnen ist das bediente Element weg; der Fokus geht an die gleiche Stelle der gleichen Liste. */
function focusRow(listId, index, selector) {
  const rows = $(listId).children;
  const row = rows[Math.min(index, rows.length - 1)];
  // preventScroll: Beim Abhaken soll die Liste unter dem Daumen stehen bleiben.
  (row?.querySelector(selector) ?? entry).focus({ preventScroll: true });
}

function add(entries) {
  const result = addEntries(items, entries);
  if (result.touched.length === 0) return;

  commit(result.items);
  rowOf(result.touched.at(-1)).scrollIntoView({ block: 'nearest' });

  if (entries.length > 1) toast.show(`${result.touched.length} Produkte übernommen`);
  else if (result.known > 0) toast.show(`${items.find((item) => item.id === result.touched[0]).name} steht schon auf der Liste`);
  else toast.hide();
}

function remove(removed, message) {
  commit(removeItems(items, removed.map((item) => item.id)));
  toast.show(message, () => {
    commit(putBack(items, removed));
    rowOf(removed[0].id)?.querySelector('input').focus();
  });
}

function setNameError(visible) {
  nameError.hidden = !visible;
  form.elements.name.setAttribute('aria-invalid', visible);
}

function openEditor(id) {
  const item = items.find((candidate) => candidate.id === id);
  editingId = id;
  form.elements.name.value = item.name;
  form.elements.amount.value = item.amount;
  setNameError(false);
  editor.showModal();
  form.elements.amount.select();
}

function saveEditor() {
  const fields = Object.fromEntries(new FormData(form));
  if (!fields.name.trim()) {
    setNameError(true);
    form.elements.name.focus();
    return;
  }
  // In einem zweiten Tab kann der Eintrag inzwischen gelöscht sein; dann kommt er neu dazu.
  const exists = items.some((item) => item.id === editingId);
  commit(exists ? editItem(items, editingId, fields) : addEntries(items, [fields]).items);
  editor.close();
  rowOf(editingId)?.querySelector('[data-action="edit"]')?.focus();
}

async function share() {
  const text = toMessage(items.filter((item) => !item.done));
  try {
    if (navigator.share) {
      await navigator.share({ text });
    } else {
      await navigator.clipboard.writeText(text);
      toast.show('Liste kopiert');
    }
  } catch (error) {
    // AbortError: Das Teilen-Menü wurde ohne Auswahl geschlossen.
    if (error.name !== 'AbortError') toast.show('Der Browser hat das Teilen nicht zugelassen.');
  }
}

$('add-form').addEventListener('submit', (event) => {
  event.preventDefault();
  if (entry.value.trim()) add([parseEntry(entry.value)]);
  entry.value = '';
  entry.focus();
});

entry.addEventListener('paste', (event) => {
  const text = event.clipboardData.getData('text');
  // Ein einzeiliges Feld würde die Zeilen zu einem Produkt verkleben.
  if (!text.trim().includes('\n')) return;
  event.preventDefault();
  add(parseLines(text));
});

shelf.addEventListener('change', (event) => {
  const row = event.target.closest('.item');
  const list = row.parentElement;
  const index = [...list.children].indexOf(row);
  commit(setDone(items, Number(row.dataset.id), event.target.checked));
  focusRow(list.id, index, 'input');
});

shelf.addEventListener('click', (event) => {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const row = button.closest('.item');
  const list = row.parentElement;
  const index = [...list.children].indexOf(row);
  const item = items.find(({ id }) => id === Number(row.dataset.id));

  if (button.dataset.action === 'edit') {
    openEditor(item.id);
  } else {
    remove([item], `Gelöscht: ${item.name}`);
    focusRow(list.id, index, '[data-action="remove"]');
  }
});

$('remove-done').addEventListener('click', () => {
  const done = items.filter((item) => item.done);
  remove(done, done.length === 1 ? `Entfernt: ${done[0].name}` : `${done.length} Produkte entfernt`);
  focusRow('open-items', 0, 'input');
});

shareButton.addEventListener('click', share);
$('editor-cancel').addEventListener('click', () => editor.close());
form.elements.name.addEventListener('input', () => setNameError(false));
form.addEventListener('submit', (event) => {
  event.preventDefault();
  saveEditor();
});

// Änderungen aus einem zweiten Tab übernehmen, sonst überschreibt der zuletzt gespeicherte den anderen.
window.addEventListener('storage', (event) => {
  if (event.key === store.key || event.key === null) load();
});

if (!navigator.share) shareButton.textContent = 'Liste kopieren';
load();

// Ohne Service Worker läuft alles ausser dem Start ohne Empfang; ein Fehlschlag ist kein Grund für eine Meldung.
navigator.serviceWorker?.register('sw.js').catch(() => {});
