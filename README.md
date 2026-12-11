# 🆗 `abgehts`

🅰️ Fℹ️ref🅾️x extensℹ️🔛 th🅰️t sw🅰️🅿️s letters, dℹ️gℹ️ts, 🅿️unctu🅰️tℹ️🔛 🅰️nd CJK ch🅰️r🅰️cters ℹ️n 🅿️🅰️ge text
f🅾️r the eⓂ️🅾️jℹ️s th🅰️t 🅰️lre🅰️dy c🔛t🅰️ℹ️n theⓂ️: `OK` → 🆗, `SOS` → 🆘, `100` → 💯, `A` → 🅰️, `!!` → ‼️, `空` → 🈳.

The t🅾️🅾️l🅱️🅰️r 🅱️utt🔛 ℹ️s 🅰️ 🅿️er➖t🆎 t🅾️ggle, 🅰️nd ℹ️ts ℹ️c🔛 sh🅾️ws the current st🅰️te:

- 🆎 Ⓜ️e🅰️ns the t🆎 ℹ️s eⓂ️🅾️jℹ️fℹ️ed. 🆑ℹ️ck ℹ️t t🅾️ rest🅾️re the 🅾️rℹ️gℹ️n🅰️l text.
- 🅿️l🅰️ℹ️n `AB` Ⓜ️e🅰️ns ℹ️t ℹ️s 🅾️ff. 🆑ℹ️ck ℹ️t t🅾️ eⓂ️🅾️jℹ️fy the t🆎.

Whℹ️le 🅰️ t🆎 ℹ️s eⓂ️🅾️jℹ️fℹ️ed, c🔛tent 🅰️dded t🅾️ ℹ️t l🅰️ter ℹ️s c🔛verted t🅾️🅾️. Rel🅾️🅰️dℹ️🆖 the 🅿️🅰️ge resets ℹ️t t🅾️ 🅾️ff.

## Devel🅾️🅿️Ⓜ️ent

Requℹ️reⓂ️ents: N🅾️de 2️⃣2️⃣➕, Fℹ️ref🅾️x (`brew install --cask firefox`).

```sh
npm install
npm test        # unit tests (core + DOM engine via jsdom + settings)
npm run build   # bundles into dist/
npm start       # builds, then opens Firefox with the extension and test/test-page.html loaded
```

🅰️fter `npm start`, 🆑ℹ️ck the `AB` t🅾️🅾️l🅱️🅰️r 🅱️utt🔛 🔛 the test 🅿️🅰️ge. Ex🅿️ected 🅾️ut🅿️ut ℹ️s sh🅾️wn ℹ️n
`<code>` cells, whℹ️ch the extensℹ️🔛 delℹ️🅱️er🅰️tely le🅰️ves 🅰️l🔛e.

### L🅾️🅰️d ℹ️n y🅾️ur everyd🅰️y Fℹ️ref🅾️x

1. `npm run build`
2. 🅾️🅿️en `about:debugging` → **Thℹ️s Fℹ️ref🅾️x** → **L🅾️🅰️d TeⓂ️🅿️🅾️r🅰️ry 🅰️dd➖🔛…**
3. Select `dist/manifest.json`.

Tℹ️er t🅾️ggles (letters, sequences, dℹ️gℹ️ts, 🅿️unctu🅰️tℹ️🔛, CJK, ch🅰️🅾️s Ⓜ️🅾️de) 🅰️nd wh🅾️le➖w🅾️rd Ⓜ️🅰️tchℹ️🆖 🅰️re ℹ️n the
extensℹ️🔛's 🅾️🅿️tℹ️🔛s (`about:addons` → `abgehts` → 🅾️🅿️tℹ️🔛s). Ch🅰️🆖es 🅰️🅿️🅿️ly the next tℹ️Ⓜ️e y🅾️u turn ℹ️t 🔛 f🅾️r 🅰️ 🅿️🅰️ge.

## L🅰️y🅾️ut

| 🅿️🅰️th | R🅾️le |
|---|---|
| `src/core/` | 🅿️ure strℹ️🆖 lℹ️🅱️r🅰️ry: `createEmojifier(mappings, options)`. N🅾️ D🅾️Ⓜ️, n🅾️ 🅱️r🅾️wser 🅰️🅿️ℹ️s. |
| `src/core/mappings.json` | The Ⓜ️🅰️🅿️🅿️ℹ️🆖 t🆎le. 🅰️dd entrℹ️es here, n🅾️ c🅾️de ch🅰️🆖e needed. |
| `src/dom/` | Generℹ️c D🅾️Ⓜ️ e🆖ℹ️ne: `startTextTransformer(root, transform)` 🅰️🅿️🅿️lℹ️es 🅰️ny text tr🅰️nsf🅾️rⓂ️ t🅾️ 🅰️ 🅿️🅰️ge, ℹ️n🆑udℹ️🆖 l🅰️ter ch🅰️🆖es. Kn🅾️ws n🅾️thℹ️🆖 🆎🅾️ut eⓂ️🅾️jℹ️s. |
| `src/extension/` | WebExtension glue f🅾️r Fℹ️ref🅾️x: Ⓜ️🅰️nℹ️fest, 🔙gr🅾️und, c🔛tent scrℹ️🅿️t, 🅾️🅿️tℹ️🔛s 🅿️🅰️ge. |
| `scripts/` | De🅿️🔚ency➖🆓 N🅾️de 🆑ℹ️ (`scripts/emojify.mjs`) th🅰️t runs the s🅰️Ⓜ️e tr🅰️nsf🅾️rⓂ️er 🅾️ver text 🅰️nd fℹ️les. |

T🅾️ 🅿️🅾️rt t🅾️ Chr🅾️Ⓜ️e 🅾️r S🅰️f🅰️rℹ️, 🅰️dd 🅰️n🅾️ther 🅰️d🅰️🅿️ter next t🅾️ `src/extension/` (f🅾️r Chr🅾️Ⓜ️e:
`background.service_worker` ℹ️n the Ⓜ️🅰️nℹ️fest). `core` 🅰️nd `dom` 🅰️re reused unch🅰️🆖ed.

### Why 🅿️l🅰️ℹ️n JavaScript (🅰️nd n🅾️ WebAssembly 🅾️r w🅾️rkers)

Ⓜ️🅰️tchℹ️🆖 ℹ️s che🅰️🅿️: 🔛e 🅿️rec🅾️Ⓜ️🅿️ℹ️led regex, Jℹ️T➖c🅾️Ⓜ️🅿️ℹ️led 🅱️y the 🅱️r🅾️wser, 🅾️ver the 🅿️🅰️ge text t🅰️kes Ⓜ️ℹ️llℹ️sec🔛ds.
The c🅾️st ℹ️s ℹ️n the D🅾️Ⓜ️, whℹ️ch neℹ️ther WebAssembly n🅾️r We🅱️ W🅾️rkers c🅰️n t🅾️uch. Ⓜ️🅾️vℹ️🆖 text 🅰️cr🅾️ss th🅰️t 🅱️🅾️und🅰️ry
w🅾️uld c🅾️st Ⓜ️🅾️re th🅰️n the Ⓜ️🅰️tchℹ️🆖 ℹ️tself. S🅾️ the extensℹ️🔛 kee🅿️s the D🅾️Ⓜ️ w🅾️rk sⓂ️🅰️ll ℹ️nste🅰️d:

- N🅾️ vℹ️sℹ️🅱️ℹ️lℹ️ty checks, s🅾️ ℹ️t never f🅾️rces style 🅾️r l🅰️y🅾️ut.
- Skℹ️🅿️🅿️ed su🅱️trees (c🅾️de, edℹ️t🅾️rs, f🅾️rⓂ️ fℹ️elds) 🅰️re 🅿️runed wh🅾️le.
- Text n🅾️des 🅰️re edℹ️ted ℹ️n 🅿️l🅰️ce.
- W🅾️rk runs ℹ️n 〰️8️⃣ Ⓜ️s slℹ️ces th🅰️t yℹ️eld t🅾️ the 🅿️🅰️ge.

## EⓂ️🅾️jℹ️fy text fr🅾️Ⓜ️ the c🅾️Ⓜ️Ⓜ️🅰️nd lℹ️ne

`scripts/emojify.mjs` 🅰️🅿️🅿️lℹ️es the extensℹ️🔛's tr🅰️nsf🅾️rⓂ️er wℹ️th ℹ️ts def🅰️ult settℹ️🆖s. ℹ️t needs N🅾️de 2️⃣2️⃣➕ 🅰️nd n🅾️
`npm install`.

```sh
node scripts/emojify.mjs "Add X"                      # print the emojified text
node scripts/emojify.mjs --file README.md --write     # transform a file in place (.md, .js/.mjs, .css)
node scripts/emojify.mjs --check --file README.md     # exit 1 on lines not emojified yet
git config core.hooksPath .githooks                   # optional: check commit messages
```

Ⓜ️🅰️rkd🅾️wn Ⓜ️🅾️de le🅰️ves c🅾️de s🅿️🅰️ns, fenced 🅱️l🅾️cks, 🅿️🅰️ths 🅰️nd URLs 🅰️l🔛e; JS 🅰️nd CSS Ⓜ️🅾️de 🔛ly t🅾️uch c🅾️Ⓜ️Ⓜ️ents.

Thℹ️s re🅿️🅾️sℹ️t🅾️ry f🅾️ll🅾️ws ℹ️ts 🅾️wn Ⓜ️edℹ️cℹ️ne: c🅾️Ⓜ️Ⓜ️ℹ️t Ⓜ️ess🅰️ges, 🅱️r🅰️nch n🅰️Ⓜ️es, 🅿️ull requests, d🅾️cs, c🅾️de c🅾️Ⓜ️Ⓜ️ents 🅰️nd 🅰️ℹ️ re🅿️lℹ️es 🅰️ll g🅾️ thr🅾️ugh thℹ️s tr🅰️nsf🅾️rⓂ️er. The rule f🅾️r huⓂ️🅰️ns 🅰️nd 🅰️ℹ️ 🅰️gents ℹ️s ℹ️n `AGENTS.md` (`CLAUDE.md` ℹ️Ⓜ️🅿️🅾️rts ℹ️t).

## 🅰️ccessℹ️🅱️ℹ️lℹ️ty

Screen re🅰️ders re🅰️d the eⓂ️🅾️jℹ️ n🅰️Ⓜ️es ("neg🅰️tℹ️ve squ🅰️red l🅰️tℹ️n c🅰️🅿️ℹ️t🅰️l letter 🅰️"). 🅱️ec🅰️use the extensℹ️🔛 🔛ly
runs 🔛 t🆎s where y🅾️u 🆑ℹ️ck ℹ️t, y🅾️u c🅰️n le🅰️ve ℹ️t 🅾️ff wherever th🅰️t Ⓜ️🅰️tters.
