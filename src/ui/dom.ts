/** Kleine DOM-Hilfen ohne Framework. */
type Kind = Node | string | number | null | undefined | false | Kind[];
type Attr = Record<string, unknown>;

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Attr | null = null, ...kinder: Kind[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (attrs) setzeAttr(el, attrs);
  anhaengen(el, kinder);
  return el;
}

const SVGNS = 'http://www.w3.org/2000/svg';
export function s(tag: string, attrs: Attr | null = null, ...kinder: Kind[]): SVGElement {
  const el = document.createElementNS(SVGNS, tag);
  if (attrs) setzeAttr(el, attrs);
  anhaengen(el, kinder);
  return el;
}

function setzeAttr(el: Element, attrs: Attr): void {
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v as EventListener);
    else if (k === 'class') el.setAttribute('class', String(v));
    else if (k === 'style' && typeof v === 'object') Object.assign((el as HTMLElement).style, v);
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, String(v));
  }
}

function anhaengen(el: Element, kinder: Kind[]): void {
  for (const k of kinder) {
    if (k === null || k === undefined || k === false) continue;
    if (Array.isArray(k)) anhaengen(el, k);
    else el.append(k instanceof Node ? k : String(k));
  }
}

/** Mehrzeiligen Text in Absätze/Zeilen umsetzen. */
export function zeilen(text: string): Node[] {
  const out: Node[] = [];
  text.split('\n').forEach((z, i) => {
    if (i > 0) out.push(document.createElement('br'));
    out.push(document.createTextNode(z));
  });
  return out;
}
