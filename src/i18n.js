/* Tłumaczenia. Interfejs jest pisany po polsku, a słownik (lang/*.json) zamienia gotowe teksty na inny język.
   Klucz to polski tekst; {0}, {1} oznaczają wstawiane wartości. Nowy język = nowy plik, bez zmian w kodzie. */
const I18N = { code: 'pl', locale: 'pl-PL', map: null, pats: [], memo: new Map(), miss: new Set() };
const letters = (s) => s.replace(/\{\d+\}|[^\p{L}]/gu, '').length;
I18N.load = (code, words) => {
  I18N.code = code; document.documentElement.lang = code; if (!words) return; I18N.locale = words._locale || code; I18N.map = new Map(); for (const [k, v] of Object.entries(words)) if (typeof v === 'string' && k[0] !== '_') { I18N.map.set(k, v); if (/\{\d+\}/.test(k) && letters(k) > 2) { const lit = k.split(/\{\d+\}/).sort((a, b) => b.length - a.length)[0]; I18N.pats.push({ lit, n: letters(k), re: new RegExp(`^${k.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{\d+\}/g, '([\\s\\S]+?)')}$`), ids: [...k.matchAll(/\{(\d+)\}/g)].map((m) => +m[1]), v }); } }
  I18N.pats.sort((a, b) => b.n - a.n); const A = ['placeholder', 'title', 'aria-label', 'alt'];
  const skip = (e) => e && e.closest && e.closest('textarea,script,style,.raw,.md'), text = (n) => { if (skip(n.parentElement)) return; const v = n.nodeValue; if (!/\p{L}/u.test(v)) return; const t = T(v); if (t !== v) n.nodeValue = t; }, attrs = (e) => { for (const a of A) { const v = e.getAttribute(a); if (v) { const t = T(v); if (t !== v) e.setAttribute(a, t); } } };
  const walk = (n) => { if (n.nodeType === 3) return text(n); if (n.nodeType !== 1 || skip(n)) return; attrs(n); const w = document.createTreeWalker(n, 5); while (w.nextNode()) { const c = w.currentNode; if (c.nodeType === 3) text(c); else attrs(c); } };
  walk(document.body); new MutationObserver((l) => { for (const m of l) if (m.type === 'childList') m.addedNodes.forEach(walk); else if (m.type === 'characterData') text(m.target); else if (!skip(m.target)) attrs(m.target); }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: A });
};
/* Tłumaczy jeden tekst; spacje na brzegach zostają */
function T(s) {
  if (!I18N.map || s == null) return s; const raw = String(s), key = raw.replace(/\s+/g, ' ').trim(); if (!key) return raw; let r = I18N.memo.get(key); if (r === undefined) { r = I18N.find(key); if (I18N.memo.size > 6000) I18N.memo.clear(); I18N.memo.set(key, r); }
  return r === key ? raw : raw.match(/^\s*/)[0] + r + raw.match(/\s*$/)[0];
}
I18N.find = (k, deep) => {
  if (I18N.map.has(k)) return I18N.map.get(k);
  for (const p of I18N.pats) if (k.includes(p.lit)) { const m = k.match(p.re); if (m) return p.v.replace(/\{(\d+)\}/g, (_, i) => { const x = m[p.ids.indexOf(+i) + 1] ?? ''; return x.length < k.length ? I18N.find(x.trim(), true) : x; }); }
  const parts = k.split(/((?:\. |, |: ))/); if (parts.length > 1) { const done = parts.map((x, i) => { if (i % 2 || !x) return x; const end = i === parts.length - 1 && x.endsWith('.') ? '.' : '', y = x.slice(0, x.length - end.length), a = I18N.map.get(x) || I18N.map.get(`${x}.`) || I18N.map.get(y); if (a) return a.replace(/\.$/, '') + (I18N.map.get(x) && x.endsWith('.') ? '.' : end); return i18nOne(x); }); const t = done.join(''); if (t !== k && !done.some((x, i) => x === parts[i] && /[ąćęłńóśźż]/i.test(x))) return t; } // tłumaczy całość albo nic
  if (!deep && /[ąćęłńóśźż]/i.test(k)) I18N.miss.add(k); return k;
};
const i18nOne = (x) => { for (const y of [x, `${x}.`]) for (const p of I18N.pats) if (y.includes(p.lit)) { const m = y.match(p.re); if (m && m[1].length < x.length) { const t = p.v.replace(/\{(\d+)\}/g, (_, i) => I18N.find((m[p.ids.indexOf(+i) + 1] || '').trim(), true)); return y === x ? t : t.replace(/\.$/, ''); } } return x; };
