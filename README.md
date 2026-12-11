# 🆗 abgehts

A Firefox extension that swaps letters, digits, punctuation and CJK characters in page text
for the emojis that already contain them: `OK` → 🆗, `SOS` → 🆘, `100` → 💯, `A` → 🅰️, `!!` → ‼️, `空` → 🈳.

The toolbar button toggles conversion per tab, and its icon shows the current state:

- 🆎 means the tab is emojified. Click it to restore the original text.
- A plain `AB` means it is off. Click it to emojify the tab.

While a tab is emojified, content added to it later is converted too. Reloading the page resets it to off.

## Development

Requirements: Node 22+, Firefox (`brew install --cask firefox`).

```sh
npm install
npm test        # unit tests (core + DOM engine via jsdom + settings)
npm run build   # bundles into dist/
npm start       # builds, then opens Firefox with the extension and test/test-page.html loaded
```

After `npm start`, click the `AB` toolbar button on the test page. Expected output is shown in
`<code>` cells, which the extension deliberately leaves alone.

### Load in your everyday Firefox

1. `npm run build`
2. Open `about:debugging` → **This Firefox** → **Load Temporary Add-on…**
3. Select `dist/manifest.json`.

Tier toggles (letters, sequences, digits, punctuation, CJK, chaos mode) and whole-word matching are in the
extension's options (`about:addons` → abgehts → Options). Changes apply the next time you turn it on for a page.

## Layout

| Path | Role |
|---|---|
| `src/core/` | Pure string library: `createEmojifier(mappings, options)`. No DOM, no browser APIs. |
| `src/core/mappings.json` | The mapping table. Add entries here, no code change needed. |
| `src/dom/` | Generic DOM engine: `startTextTransformer(root, transform)` applies any text transform to a page, including later changes. Knows nothing about emojis. |
| `src/extension/` | WebExtension glue for Firefox: manifest, background, content script, options page. |

To port to Chrome or Safari, add another adapter next to `src/extension/` (for Chrome:
`background.service_worker` in the manifest). `core` and `dom` are reused unchanged.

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
