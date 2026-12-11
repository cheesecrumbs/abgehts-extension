(() => {
  const AB_EMOJI = "🆎";
  const A_EMOJI = "🅰️";
  const B_EMOJI = "🅱️";

  // Matches case-insensitive "ab" first, otherwise single "a" or "b"
  const REPLACE_REGEX = /([aA][bB])|([aA])|([bB])/g;

  // Tags whose text is code, raw markup, or form controls rather than normal page text
  const SKIP_TAGS = new Set([
    "SCRIPT",
    "STYLE",
    "NOSCRIPT",
    "TEXTAREA",
    "CODE",
    "PRE",
    "SELECT",
    "OPTION",
    "SVG",
    "MATH"
  ]);

  function isVisibleElement(el) {
    let current = el;
    while (current) {
      if (SKIP_TAGS.has(current.tagName)) return false;
      if (current.isContentEditable) return false;
      if (current.hidden || current.getAttribute("aria-hidden") === "true") {
        return false;
      }

      const style = window.getComputedStyle(current);
      if (
        style.display === "none" ||
        style.visibility === "hidden" ||
        parseFloat(style.opacity) === 0
      ) {
        return false;
      }

      current = current.parentElement;
    }

    // Confirm the element actually renders on screen (catches detached or 0x0 hidden boxes)
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }

  function replaceText(text) {
    return text.replace(REPLACE_REGEX, (_match, abGroup, aGroup, bGroup) => {
      if (abGroup) return AB_EMOJI;
      if (aGroup) return A_EMOJI;
      if (bGroup) return B_EMOJI;
      return _match;
    });
  }

  function scanAndReplaceVisibleText(root = document.body) {
    if (!root) return;

    const visibleCache = new WeakMap();

    const walker = document.createTreeWalker(
      root,
      NodeFilter.SHOW_TEXT,
      {
        acceptNode(node) {
          if (!node.nodeValue || !/[abAB]/.test(node.nodeValue)) {
            return NodeFilter.FILTER_REJECT;
          }

          const parent = node.parentElement;
          if (!parent) return NodeFilter.FILTER_REJECT;

          let visible = visibleCache.get(parent);
          if (visible === undefined) {
            visible = isVisibleElement(parent);
            visibleCache.set(parent, visible);
          }

          return visible ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
        }
      }
    );

    const textNodes = [];
    let current = walker.nextNode();
    while (current) {
      textNodes.push(current);
      current = walker.nextNode();
    }

    for (const node of textNodes) {
      node.nodeValue = replaceText(node.nodeValue);
    }
  }

  scanAndReplaceVisibleText(document.body);
})();