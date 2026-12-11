# 🆗 abgehts

A Firefox and Chrome extension that swaps letters, digits, punctuation and CJK characters in page text
for the emojis that already contain them: `OK` → 🆗, `SOS` → 🆘, `100` → 💯, `A` → 🅰️, `!!` → ‼️, `空` → 🈳.

The toolbar button toggles conversion per tab, and its icon shows the current state:

- 🆎 means the tab is emojified. Click it to restore the original text.
- A plain `AB` means it is off. Click it to emojify the tab.

While a tab is emojified, content added to it later is converted too. Reloading the page resets it to off.

## What it looks like

| | Off | On |
|---|---|---|
| **Firefox** | ![Wikipedia's "OK" article in Firefox, extension off](docs/screenshots/firefox-before.jpg) | ![The same article in Firefox with the extension on](docs/screenshots/firefox-after.jpg) |
| **Chrome** | ![Wikipedia's "OK" article in Chrome, extension off](docs/screenshots/chrome-before.jpg) | ![The same article in Chrome with the extension on](docs/screenshots/chrome-after.jpg) |

<sub>Screenshots show the Wikipedia article [“OK”](https://en.wikipedia.org/wiki/OK), text licensed under
[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Photo
[“OK-button – Macro photography of a remote control”](https://commons.wikimedia.org/wiki/File:OK-button_-_Macro_photography_of_a_remote_control.jpg)
by Maximilian Schönherr, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). Wikipedia is a trademark
of the Wikimedia Foundation; this project is not affiliated with it. The screenshots are shared under CC BY-SA 4.0.</sub>

## Development

Requirements:

- Node 22+
- Firefox 140 or newer: `brew install --cask firefox`
- Chrome or Chromium, installed normally. Set `CHROME_PATH` to pick a specific one.

```sh
npm install
```

| Script | What it does |
|---|---|
| `npm test` | Unit tests: core, DOM engine via jsdom, settings, build targets. |
| `npm run build` | Builds every browser into `dist/<browser>/`. |
| `npm run build:firefox` | Builds `dist/firefox/` only. |
| `npm run build:chrome` | Builds `dist/chrome/` only. |
| `npm start` / `npm run start:firefox` | Builds Firefox, opens it with the extension and the test page. |
| `npm run start:chrome` | Builds Chrome, opens it with the extension and the test page. |
| `npm run package` | Builds, then zips both browsers into `web-ext-artifacts/abgehts-<browser>-<version>.zip`. |

After `npm start` (or `npm run start:chrome`), click the `AB` toolbar button on the test page. Expected output is
shown in `<code>` cells, which the extension deliberately leaves alone.

To open another page instead, pass its URL: `npm run start:chrome -- https://example.org`.

### Load in your everyday Firefox

1. `npm run build:firefox`
2. Open `about:debugging` → **This Firefox** → **Load Temporary Add-on…**
3. Select `dist/firefox/manifest.json`.

Tier toggles (letters, sequences, digits, punctuation, CJK, chaos mode) and whole-word matching are in the
extension's options (`about:addons` → abgehts → Options). Changes apply the next time you turn it on for a page.

### Load in your everyday Chrome

1. `npm run build:chrome`
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and pick the `dist/chrome` folder.

Options: right-click the toolbar icon → **Options** (or **Details** → **Extension options**). After a rebuild,
click the reload icon on the extension's card.

## CI and releases

Every pull request runs the tests and builds the Firefox and Chrome extensions (`.github/workflows/ci.yml`).
The Firefox build is also checked with `web-ext lint`. You can download each build's zip from the run's
artifacts.

```mermaid
flowchart LR
  subgraph PR["Pull request"]
    direction LR
    pr([PR opened / updated]) --> test[test<br/>npm test]
    pr --> bf["build (firefox)<br/>build · web-ext lint · zip"]
    pr --> bc["build (chrome)<br/>build · zip"]
    test & bf & bc --> merge{all green?<br/>merge allowed}
  end
  subgraph MAIN["Push to main"]
    direction LR
    push([merge to main]) --> ci[CI: test + both builds]
    push --> rel[release<br/>npm test · next version · build · zip]
    rel --> gh[(GitHub Release vX.Y.Z<br/>firefox + chrome zips)]
  end
  merge --> push
```

Every merge to `main` publishes a GitHub Release with both zips (`.github/workflows/release.yml`). Pushes that
only change Markdown or `docs/` don't publish one. The release workflow picks the version this way:

- If the version in `src/extension/manifest.json` has no tag yet, the release uses it as is.
- Otherwise the release takes the highest tagged patch for that major.minor and adds one: `1.3.0` → `1.3.1` → `1.3.2` …

The patch number goes up by itself. For a minor or major release, raise the version in `manifest.json` in your PR
(e.g. to `1.4.0`). The version in `manifest.json` can lag behind the latest release, so the release tag is the
real version.

## Layout

| Path | Role |
|---|---|
| `src/core/` | Pure string library: `createEmojifier(mappings, options)`. No DOM, no browser APIs. |
| `src/core/mappings.json` | The mapping table. Add entries here, no code change needed. |
| `src/dom/` | Generic DOM engine: `startTextTransformer(root, transform)` applies any text transform to a page, including later changes. Knows nothing about emojis. |
| `src/extension/` | Shared WebExtension glue for all browsers: background, content script, options page. |
| `src/extension/manifest.json` | Base manifest shared by all browsers. |
| `src/extension/manifest.<browser>.json` | Per-browser overlay (background type, Gecko ID, minimum version), deep-merged into the base at build time. |
| `scripts/targets.mjs` | Browser targets (esbuild target, overlay, web-ext target) and `mergeManifest`. No I/O. |
| `scripts/next-version.mjs` | Computes the next release version from the manifest and git tags. |
| `scripts/start.mjs` | Builds one browser and launches it via `web-ext run`. |
| `src/extension/icons/` | Toolbar and extension icons as PNGs (Chrome does not accept SVG icons). |
| `build.mjs` | Bundles with esbuild and writes `dist/<browser>/`, one folder per target. |

### Adding a browser

Add a row to `TARGETS` in `scripts/targets.mjs` and a `src/extension/manifest.<browser>.json` overlay.
The JS in `core`, `dom` and `extension` is reused unchanged.

### Why plain JavaScript (and no WebAssembly or workers)

Matching is cheap: one precompiled regex, JIT-compiled by the browser, over the page text takes milliseconds.
The cost is in the DOM, which neither WebAssembly nor Web Workers can touch. Moving text across that boundary
would cost more than the matching itself. So the extension keeps the DOM work small instead:

- No visibility checks, so it never forces style or layout.
- Skipped subtrees (code, editors, form fields) are pruned whole.
- Text nodes are edited in place.
- Work runs in ~8 ms slices that yield to the page.

## Accessibility

Screen readers read the emoji names ("negative squared latin capital letter A"). Because the extension only
runs on tabs where you turn it on, you can leave it off wherever that matters.
