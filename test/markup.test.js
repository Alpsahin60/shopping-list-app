import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { renderItem, summarize } from '../js/view.js';

// Nur so viel DOM, wie js/view.js zum Aufbauen von Elementen benutzt.
class FakeElement {
  constructor(tag) {
    this.tagName = tag.toUpperCase();
    this.attributes = {};
    this.children = [];
    this.textContent = '';
  }
  setAttribute(name, value) { this.attributes[name] = String(value); }
  append(...nodes) { this.children.push(...nodes); }
  *descendants() {
    for (const child of this.children) {
      yield child;
      yield* child.descendants();
    }
  }
  find(test) { return [...this.descendants()].find(test); }
}

globalThis.document = { createElement: (tag) => new FakeElement(tag) };

const url = (path) => new URL(`../${path}`, import.meta.url);
const read = (path) => readFileSync(url(path), 'utf8');
const html = read('index.html');
const milk = { id: 1, name: 'Milch', amount: '2', done: false };

test('Regression: Löschen ist ein Button mit Namen', () => {
  const button = renderItem(milk).find((node) => node.attributes['data-action'] === 'remove');
  assert.equal(button.tagName, 'BUTTON');
  assert.equal(button.attributes['aria-label'], 'Löschen: Milch');
});

test('Regression: die Checkbox heisst wie das Produkt', () => {
  const label = renderItem(milk).find((node) => node.tagName === 'LABEL');
  assert.ok(label.find((node) => node.attributes.type === 'checkbox'));
  assert.equal(label.find((node) => node.tagName === 'SPAN').textContent, 'Milch');
});

test('Regression: das Eingabefeld ist beschriftet und Enter sendet das Formular ab', () => {
  assert.match(html, /<label for="entry">/);
  const form = html.match(/<form id="add-form"[\s\S]*?<\/form>/)[0];
  assert.match(form, /<input[^>]*id="entry"/);
  assert.match(form, /<button type="submit"/);
});

test('Regression: die Seite ist als deutsch ausgezeichnet', () => {
  for (const file of ['index.html', 'Einkaufsliste.html']) assert.match(read(file), /<html lang="de">/);
});

test('die frühere Adresse führt zur App', () => {
  assert.match(read('Einkaufsliste.html'), /http-equiv="refresh" content="0; url=index\.html"/);
});

test('der Service Worker kennt alle Dateien der App', () => {
  const files = [...read('sw.js').match(/const FILES = \[([\s\S]*?)\]/)[1].matchAll(/'([^']+)'/g)].map((match) => match[1]);
  for (const file of files) assert.ok(existsSync(url(file)), `${file} fehlt`);
  for (const file of readdirSync(url('js/'))) assert.ok(files.includes(`js/${file}`), `${file} nicht im Cache`);
});

test('fasst den Stand zusammen', () => {
  assert.equal(summarize([]), '');
  assert.equal(summarize([milk]), '1 offen');
  assert.equal(summarize([milk, { ...milk, done: true }]), '1 offen, 1 im Wagen');
  assert.equal(summarize([{ ...milk, done: true }]), 'Alles im Wagen');
});

test('strenge Content-Security-Policy, kein HTML aus Nutzertext', () => {
  const csp = html.match(/Content-Security-Policy" content="([^"]+)"/)[1];
  assert.match(csp, /default-src 'none'/);
  assert.doesNotMatch(csp, /unsafe|https?:|\*/);
  assert.doesNotMatch(html, /\sstyle=|\son\w+=|<style/);
  for (const file of readdirSync(url('js/'))) {
    assert.doesNotMatch(read(`js/${file}`), /innerHTML|outerHTML|insertAdjacentHTML|document\.write/, file);
  }
});
