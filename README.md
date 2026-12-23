# Shopping List

A shopping list for one hand and bad reception. The input sits at the bottom of the screen within reach of the thumb, a tap anywhere on a row puts the product in the trolley, and once opened the page also starts without a connection. The interface is in German.

![The list on a phone, in light and dark appearance](docs/screenshot.png)

## What it does

- Type `500 g Mehl` or `2 Milch`; the amount is recognised and shown as a price tag
- Bought products move down to "Im Wagen" and can be cleared in one go, with undo
- Adding a product twice does not create a duplicate; a bought one becomes open again
- Share or copy the open items as text, and paste such a message back in as a list
- Saved in the browser, so it survives a reload
- Needs a browser from 2024 or later
- Can be added to the home screen

## Run it

The app uses ES modules, which browsers only load over HTTP. Any static server works:

```sh
python3 -m http.server 8000
```

Then open <http://localhost:8000>. On GitHub Pages it runs as it is; there is no build step. The former address `Einkaufsliste.html` redirects to the app.

## How it is built

| File | Role |
| --- | --- |
| `js/entry.js` | Splits text into amount and product, reads and writes the shared message |
| `js/list.js` | List operations: add, edit, check off, remove, put back |
| `js/storage.js` | Reading and writing `localStorage`, including damaged data |
| `js/view.js` | Builds DOM elements from data |
| `js/toast.js` | Short message with undo |
| `js/app.js` | Connects state, view and events |
| `sw.js` | Keeps a copy of the app for use without a connection |

`entry.js` and `list.js` are pure functions without DOM access.

**Offline.** The service worker asks the network first, so a new version arrives immediately. If there is no answer within 2.5 seconds, the stored copy is used. New files in `js/` must be added to the list in `sw.js`; a test checks this.

**Stored data is checked when it is read.** Unusable data is copied to a separate key before anything is written, and the page says so.

**User text never becomes HTML.** All text goes through `textContent`, and the Content Security Policy allows only files from the same origin, without inline scripts or styles.

The list lives in one browser on one device. Sharing sends a text copy, not a live list.

## Tests

```sh
npm test
```

Uses the test runner built into Node.js 22 or later. Nothing to install.

## License

[MIT](LICENSE). The font Sofia Sans Condensed is under the [SIL Open Font License](fonts/OFL.txt).
