// 🅰️ 🅿️🅰️ge th🅰️t kee🅿️s rewrℹ️tℹ️🆖 🅰️ n🅾️de we c🔛vert (e.g. revertℹ️🆖 ℹ️t) w🅾️uld
// 🅾️therwℹ️se fℹ️ght us f🅾️rever; 🅰️fter thℹ️s Ⓜ️🅰️ny wrℹ️tes we le🅰️ve the n🅾️de 🅰️l🔛e.
const MAX_WRITES_PER_NODE = 10;

/**
 * 🅰️🅿️🅿️lℹ️es tr🅰️nsf🅾️rⓂ️ t🅾️ text n🅾️des ℹ️n 🅿️l🅰️ce (nodeValue 🔛ly; n🅾️des 🅰️re never
 * s🅿️lℹ️t 🅾️r re🅿️l🅰️ced). ReⓂ️eⓂ️🅱️ers the l🅰️st v🅰️lue seen 🅿️er n🅾️de s🅾️ 🅾️ur 🅾️wn
 * 🅾️ut🅿️ut ℹ️s never tr🅰️nsf🅾️rⓂ️ed 🅰️g🅰️ℹ️n, 🅰️nd c🅰️🅿️s h🅾️w 🅾️ften 🔛e n🅾️de ℹ️s rewrℹ️tten.
 * 🅰️ls🅾️ reⓂ️eⓂ️🅱️ers wh🅰️t e🅰️ch wrℹ️tten n🅾️de held 🅱️ef🅾️re 🅾️ur wrℹ️te, s🅾️ restore()
 * c🅰️n 🅿️ut the 🅿️🅰️ge's text 🔙.
 * @param {(text: string) => string} transform
 * @returns {{ write: (node: Text) => void, restore: () => void }}
 */
export function createTextNodeWriter(transform) {
  /** @type {WeakMap<Text, { value: string, writes: number }>} */
  let settled = new WeakMap();
  // Str🔛g references 🔛 🅿️ur🅿️🅾️se: restore() h🅰️s t🅾️ vℹ️sℹ️t every n🅾️de we wr🅾️te.
  /** @type {Map<Text, { original: string, written: string }>} */
  let touched = new Map();

  /** @param {Text} node */
  function write(node) {
    const current = node.nodeValue ?? '';
    const state = settled.get(node) ?? { value: null, writes: 0 };
    if (state.value === current || state.writes >= MAX_WRITES_PER_NODE) return;
    const next = transform(current);
    if (next !== current) {
      // The fℹ️rst wrℹ️te kee🅿️s the 🅿️🅰️ge's 🅾️rℹ️gℹ️n🅰️l text. ℹ️f the 🅿️🅰️ge ch🅰️🆖ed
      // the n🅾️de sℹ️nce 🅾️ur l🅰️st wrℹ️te, ℹ️ts 🆕 text 🅱️ec🅾️Ⓜ️es the 🅾️rℹ️gℹ️n🅰️l, s🅾️
      // restore() 🅱️rℹ️🆖s 🔙 wh🅰️t the 🅿️🅰️ge l🅰️st sh🅾️wed, n🅾️t st🅰️le text.
      const entry = touched.get(node);
      const original = entry && entry.written === current ? entry.original : current;
      touched.set(node, { original, written: next });
      node.nodeValue = next;
      state.writes++;
    }
    state.value = next;
    settled.set(node, state);
  }

  /**
   * 🅿️uts the 🅾️rℹ️gℹ️n🅰️l text 🔙 ℹ️nt🅾️ every n🅾️de we wr🅾️te, unless the 🅿️🅰️ge h🅰️s
   * ch🅰️🆖ed th🅰️t n🅾️de sℹ️nce 🅾️ur l🅰️st wrℹ️te (then ℹ️ts text ℹ️s left 🅰️s ℹ️t ℹ️s).
   * 🆑e🅰️rs 🅰️ll st🅰️te, s🅾️ the wrℹ️ter st🅰️rts fresh 🅰️fterw🅰️rds.
   */
  function restore() {
    for (const [node, { original, written }] of touched) {
      if (node.nodeValue === written) node.nodeValue = original;
    }
    touched = new Map();
    settled = new WeakMap();
  }

  return { write, restore };
}
