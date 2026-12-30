/* Zakładka Aktualności: lista z wyróżnionym wpisem, wyszukiwarka, filtry i widok szczegółów. Dane zbiera extra.js (allNews). */
const NX = { cat: 'all', q: '', sort: 'new', max: 24, art: null, fresh: true, top: 0, sig: '', queue: [] };
const BADGE = { new: 'Nowość', upd: 'Aktualizacja', info: 'Informacja', imp: 'Ważne' };
const NART = { release: 'versions', snapshot: 'snapshot', minecraft: 'world', modrinth: 'mods', packs: 'packs', mods: 'mods', bush: 'home' };
const NEXTRA = { release: 'world', modrinth: 'packs', minecraft: 'profiles' }; // co drugi wpis z danej kategorii dostaje inny rysunek
const NICO = { back: 'M15 5l-7 7 7 7', search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16.2 16.2L21 21', again: 'M20 11a8 8 0 0 0-14.5-3.6L4 9M4 4v5h5M4 13a8 8 0 0 0 14.5 3.6L20 15M20 20v-5h-5' }, nico = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${NICO[n]}"/></svg>`;
const flat = (s) => String(s || '').toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[\u0300-\u036f]/g, '');

function badgeOf(n) {
  const t = flat(n.tag);
  if (t) return /waz|import/.test(t) ? 'imp' : /aktual|updat/.test(t) ? 'upd' : /now|new/.test(t) ? 'new' : 'info';
  if (/vulnerab|security|critical|exploit/i.test(`${n.title} ${n.text}`)) return 'imp';
  return { release: 'new', packs: 'new', mods: 'upd' }[n.cat] || 'info';
}
const coverOf = (n, i = 0) => (n.cat === 'bush' ? `${n.cover || 'home'}|` : `${(i % 2 && NEXTRA[n.cat]) || NART[n.cat] || 'world'}|${n.id}`);
const nbadge = (n) => { const b = badgeOf(n); return `<span class="nb ${b}">${BADGE[b]}</span>`; };
/* Własna grafika wpisu; gdy jej nie ma albo się nie wczyta, wchodzi rysowana okładka */
const npic = (n, i) => { const own = /^(https:|data:image)/.test(n.project ? n.project.image || '' : n.image || '') ? (n.project ? n.project.image : n.image) : '', ic = n.project && !own && /^https:/.test(n.project.icon || '') ? n.project.icon : ''; return `<span class="npic" data-cover="${esc(coverOf(n, i))}">${own ? `<img src="${esc(own)}" alt="" decoding="async">` : ''}${ic ? `<img class="nico" src="${esc(ic)}" alt="" decoding="async">` : ''}</span>`; };
const raw = (n) => (n.cat === 'bush' ? '' : 'raw');
const nmeta = (n) => `<p class="nmeta"><span>${NCAT[n.cat]}</span><time>${day(n.at)}</time></p>`;
const ncard = (n, i, lead) => `<article class="ncard${lead ? ' lead' : ''}" style="--i:${Math.min(i, 11)}"><button class="cov" data-a="newsOpen:${esc(n.id)}" aria-label="${esc(n.title)}"></button><div class="nimg">${npic(n, i)}${nbadge(n)}</div><div class="ntx">${lead ? '<p class="nlead">Najnowszy wpis</p>' : ''}<h3 class="${raw(n)}">${esc(n.title)}</h3><p class="nd ${raw(n)}">${esc(lead && n.details ? n.details : n.text)}</p>${nmeta(n)}</div></article>`;

/* Okładki rysujemy po jednej w wolnych chwilach, żeby zakładka otwierała się od razu */
const idle = window.requestIdleCallback ? (f) => requestIdleCallback(f, { timeout: 300 }) : (f) => setTimeout(f, 16);
function putCover(e) { if (!e.isConnected || e.querySelector('img:not(.nico)')) return; const [k, s] = e.dataset.cover.split('|'), m = new Image(); m.alt = ''; m.src = Cover(k, s); e.prepend(m); }
function paintCovers() { const run = NX.queue.length > 0; NX.queue = $$('#p-news .npic').filter((e) => !e.querySelector('img:not(.nico)')); if (run || !NX.queue.length) return; const step = () => { const e = NX.queue.shift(); if (e) putCover(e); if (NX.queue.length) idle(step); }; document.fonts.load('700 10px Unbounded').finally(() => idle(step)); }

const violet = () => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(U.theme.accent.slice(i, i + 2), 16) / 255), x = Math.max(r, g, b), d = x - Math.min(r, g, b); if (d < 0.12) return false; const h = (x === r ? ((g - b) / d + 6) % 6 : x === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60; return h > 245 && h < 315; };

function newsList() {
  const el = $('#nwL'); if (!el) return; const q = flat(NX.q.trim()), sign = NX.sort === 'old' ? -1 : 1, all = allNews();
  const L = all.filter((n) => (NX.cat === 'all' || n.cat === NX.cat) && (!q || flat(`${n.title} ${n.text} ${n.details || ''} ${T(NCAT[n.cat])}`).includes(q))).sort((a, b) => sign * (b.at - a.at));
  const lead = !q && NX.sort === 'new' ? L.find((n) => NX.cat !== 'all' || !['mods', 'packs'].includes(n.cat)) || L[0] : null, rest = L.filter((n) => n !== lead), show = rest.slice(0, NX.max), sig = JSON.stringify([lead && lead.id, show.map((n) => n.id), q, !!EX.news, EX.news && EX.news.failed]);
  for (const b of $$('#nwF button')) { const on = b.dataset.a === `nCat:${NX.cat}`; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }
  if (sig === NX.sig && el.firstChild) return; NX.sig = sig;
  el.className = NX.fresh ? 'in' : ''; NX.fresh = false;
  el.innerHTML = `${EX.news && EX.news.failed ? '<p class="nwarn">Część źródeł nie odpowiada. Pokazuję to, co udało się pobrać.</p>' : ''}${lead ? ncard(lead, 0, true) : ''}${show.length ? `<div class="ngrid">${show.map((n, i) => ncard(n, i + 1)).join('')}</div>` : ''}${!L.length ? `<div class="ncard nempty">${!EX.news ? 'Wczytuję…' : q ? '<b>Nic nie znaleziono</b>Spróbuj krótszego hasła albo innej kategorii.<button class="btn" data-a="newsClear">Wyczyść wyszukiwanie</button>' : 'Nie ma tu jeszcze wiadomości.'}</div>` : ''}${rest.length > show.length ? '<div class="more"><button class="btn ghost" data-a="newsMore">Pokaż więcej</button></div>' : ''}`;
  paintCovers();
}

function newsArt(a) {
  const n = a.n, act = n.project ? `<button class="btn primary" data-a="newsGo">Zobacz w launcherze</button>` : n.url ? `<a class="btn primary" href="${esc(n.url)}" target="_blank" rel="noopener">Czytaj cały artykuł</a>` : '';
  const facts = n.project ? `<div class="nchg"><h2>O projekcie</h2><dl><dt>Autor</dt><dd class="raw">${esc(n.project.author || '–')}</dd>${n.project.downloads ? `<dt>Pobrania</dt><dd>${n.project.downloads.toLocaleString(I18N.locale)}</dd>` : ''}${n.project.updated ? `<dt>Ostatnia zmiana</dt><dd>${day(n.project.updated)}</dd>` : ''}</dl></div>` : '';
  const chg = (n.changes || []).length ? `<div class="nchg"><h2>Co się zmieniło</h2><ul>${n.changes.map((c) => `<li>${ico('check')}<span>${esc(c)}</span></li>`).join('')}</ul></div>` : facts;
  const text = n.note ? (a.body ? `<h2>Pełna lista zmian</h2>${`<div class="md">${md(a.body)}</div>`}` : a.error ? `<p>${esc(a.error)}</p><button class="btn" data-a="newsRetry">Spróbuj ponownie</button>` : '<p class="mut">Wczytuję…</p>') : `${n.details ? `<p>${esc(n.details)}</p>` : ''}${act}`;
  return `<div class="nart"><button class="btn nback" data-a="newsBack">${nico('back')}Wszystkie aktualności</button><header class="nhero">${npic(n)}<div class="nht"><p class="nmeta">${nbadge(n)}<span>${NCAT[n.cat]}</span></p><h1 class="${raw(n)}">${esc(n.title)}</h1><time>${day(n.at)}</time></div></header><div class="nbody${chg ? ' two' : ''}"><article class="ntext"><p class="nint ${raw(n)}">${esc(n.text)}</p>${text}</article>${chg}</div></div>`;
}

const NewsUI = {
  enter() { NX.fresh = true; NX.sig = ''; if (!NX.art) $('#p-news').innerHTML = ''; },
  page() {
    const el = $('#p-news'); el.classList.toggle('vio', !violet());
    if (NX.art) { const k = `${NX.art.n.id}|${!!NX.art.body}|${NX.art.error || ''}`; if (el.dataset.art === k) return; const again = (el.dataset.art || '').startsWith(`${NX.art.n.id}|`); el.dataset.art = k; el.innerHTML = newsArt(NX.art); el.firstChild.classList.toggle('open', !again); $$('.npic', el).forEach(putCover); return; }
    if (el.dataset.art || !$('#nwL')) {
      delete el.dataset.art; NX.sig = '';
      el.innerHTML = `<div class="nw"><header class="nhead"><div><h2>Aktualności</h2><p>Nowości w Bush Client, Minecrafcie i na Modrinth.</p></div><button class="btn ghost" data-a="newsAgain">${nico('again')}Odśwież</button></header><div class="ntools"><label class="nsearch">${nico('search')}<input class="input" id="nwQ" type="search" placeholder="Szukaj w aktualnościach" aria-label="Szukaj w aktualnościach" value="${esc(NX.q)}"></label><label class="sortl"><span>Sortuj</span><select id="nwS">${opts([['new', 'Od najnowszych'], ['old', 'Od najstarszych']], NX.sort)}</select></label></div><div class="nchips" id="nwF" role="group" aria-label="Kategorie">${Object.entries(NCAT).map(([k, n]) => `<button data-a="nCat:${k}">${n}</button>`).join('')}</div><div id="nwL" aria-live="polite"></div></div>`;
    }
    newsList();
  },
  async load(a) { a.error = ''; if (NX.art === a && tab === 'news') R.news(); const r = await B.newsNote(a.n.note); if (r.ok) a.body = r.body; else a.error = r.error; if (NX.art === a && tab === 'news') R.news(); }
};
NewsUI.pages = { news: NewsUI.page };
NewsUI.actions = {
  nCat(c) { NX.cat = c; NX.max = 24; NX.fresh = true; newsList(); },
  newsMore() { NX.max += 24; newsList(); },
  newsClear() { NX.q = ''; $('#nwQ').value = ''; newsList(); $('#nwQ').focus(); },
  newsAgain() { NX.fresh = true; NX.sig = ''; EX.news = null; newsList(); loadNews(true); },
  newsOpen(id) { const n = allNews().find((x) => x.id === id), el = $('#p-news'); if (!n) return; NX.top = tab === 'news' ? el.scrollTop : 0; NX.art = { n }; delete el.dataset.art; if (tab === 'news') R.news(); else go('news'); el.scrollTop = 0; const b = $('.nback', el); if (b) b.focus({ preventScroll: true }); if (n.note) NewsUI.load(NX.art); },
  newsBack() { const id = NX.art && NX.art.n.id, el = $('#p-news'); NX.art = null; NX.fresh = false; R.news(); $('.nw', el).classList.add('ret'); el.scrollTop = NX.top; const c = $(`.ncard .cov[data-a="newsOpen:${CSS.escape(id || '')}"]`, el); if (c) c.focus({ preventScroll: true }); },
  newsRetry() { NewsUI.load(NX.art); },
  newsGo() { const p = NX.art.n.project; know(p); openProj(p.id); }
};
document.addEventListener('input', (e) => { if (e.target.id === 'nwQ') { NX.q = e.target.value; NX.max = 24; newsList(); } });
document.addEventListener('change', (e) => { if (e.target.id === 'nwS') { NX.sort = e.target.value; newsList(); } });
document.addEventListener('error', (e) => { const p = e.target.closest && e.target.closest('#p-news .npic'); if (p) { e.target.remove(); putCover(p); } }, true);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && tab === 'news' && NX.art && $('#modal').hidden && $('#install').hidden && !NT.open && !e.defaultPrevented) NewsUI.actions.newsBack(); });
