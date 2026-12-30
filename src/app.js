/* Bush Client – interfejs. Silnik (logowanie, pobieranie, start gry) jest w main.js, tu tylko go wywołujemy przez `bush`. */
const B = window.bush;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const clamp = (v, a, b, d) => (Number.isFinite(+v) ? Math.min(b, Math.max(a, +v)) : d);

const I = {
  play: '<path d="M3 10.5 12 3l9 7.5V21h-6v-7H9v7H3z"/>', profiles: '<path d="M12 3l9 5-9 5-9-5zM3 13l9 5 9-5"/>', versions: '<path d="M12 2l9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10"/>',
  skins: '<path d="M8 3h8v7H8zM4 11h16v5h-4v5H8v-5H4z"/>', packs: '<path d="M4 8h16v13H4zM2 4h20v4H2zM10 12h4"/>', mods: '<path d="M9 3h6v4h5v6h-3v3h3v5H4v-5h3v-3H4V7h5z"/>',
  news: '<path d="M4 4h16v16H4zM8 8h8M8 12h8M8 16h5"/>', account: '<path d="M8 3h8v8H8zM4 21v-6h16v6"/>', look: '<path d="M4 20l4-1L20 7l-3-3L5 16zM14 7l3 3"/>', settings: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9M13 4v6M7 14v6"/>',
  dots: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.4"/>',
  rps: '<path d="M4 4h16v16H4zM4 12h8V4M12 20v-8h8"/>', shaders: '<path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2 2M16.4 16.4l2 2M5.6 18.4l2-2M16.4 7.6l2-2M9 9h6v6H9z"/>', library: '<path d="M4 4h4v16H4zM10 4h4v16h-4zM16.5 5l3.5-1 1 15-3.5 1z"/>',
  accounts: '<circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-6 7-6s7 2 7 6M16 4.5a4 4 0 0 1 0 7M18.5 15.5c2.2.8 3.5 2.6 3.5 5.5"/>', bell: '<path d="M6 17V11a6 6 0 0 1 12 0v6l2 2H4zM10 22h4"/>', check: '<path d="M4 12l5 5L20 6"/>', warn: '<path d="M12 3l10 18H2zM12 10v5M12 18v.01"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
  fps: '<path d="M13 3L5 13.5h6L10 21l9-11.5h-6.2z"/>', home: '<path d="M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z"/>', servers: '<path d="M3 4h18v6H3zM3 14h18v6H3zM7 7h.01M7 17h.01M12 7h6M12 17h6"/>', perf: '<path d="M3 12h4l3-8 4 16 3-8h4"/>', stats: '<path d="M4 20V11M10 20V4M16 20v-6M21 20H3"/>', backups: '<path d="M3 6h7l2 3h9v11H3zM12 12v5M9.5 14.5L12 17l2.5-2.5"/>', help: '<path d="M9 9a3 3 0 1 1 4 2.8c-.8.3-1 .9-1 1.7M12 17v.01"/><circle cx="12" cy="12" r="9.5"/>',
  heart: '<path d="M12 20S4 15 4 9a4 4 0 0 1 8-1.5A4 4 0 0 1 20 9c0 6-8 11-8 11z"/>', trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14"/>', edit: '<path d="M4 20l4-1L20 7l-3-3L5 16z"/>',
  up: '<path d="M6 15l6-6 6 6"/>', down: '<path d="M6 9l6 6 6-6"/>', eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', off: '<path d="M3 3l18 18M6 7c-3 2-4 5-4 5s4 7 10 7c2 0 4-1 5-2M10 5h2c6 0 10 7 10 7l-2 3"/>'
};
const ico = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;
const ib = (a, n, label, on) => `<button class="ib${on ? ' on' : ''}" data-a="${esc(a)}" aria-label="${esc(label)}" title="${esc(label)}">${ico(n)}</button>`;
const sw = (a, on, label) => `<label class="sw"><input type="checkbox" data-c="${esc(a)}" ${on ? 'checked' : ''} aria-label="${esc(label)}"><i></i></label>`;
const set = (t, d, c) => `<div class="set"><div><b>${t}</b>${d ? `<small>${d}</small>` : ''}</div><div class="ctl">${c}</div></div>`;

const TABS = { home: 'Start', play: 'Graj', profiles: 'Profile gry', versions: 'Wersje', fps: 'FPS Boost', mods: 'Mody', packs: 'Modpacki', rps: 'Resource packi', shaders: 'Shadery', library: 'Biblioteka', servers: 'Serwery', skins: 'Skiny', accounts: 'Konta', perf: 'Wydajność', stats: 'Statystyki', backups: 'Kopie i pliki', news: 'Aktualności', help: 'Pomoc', account: 'Mój profil', look: 'Wygląd', settings: 'Ustawienia' };
/* Kategorie menu. Pojedyncze zakładki stoją same, reszta chowa się pod nazwą kategorii. */
const GROUPS = [['home'], ['play'], ['g-game', 'Gra i serwery', 'profiles', ['profiles', 'versions', 'servers', 'backups']], ['g-mods', 'Mody i dodatki', 'mods', ['mods', 'packs', 'rps', 'shaders', 'library']], ['g-fps', 'FPS i statystyki', 'fps', ['fps', 'perf', 'stats']], ['g-acc', 'Konto i skiny', 'skins', ['accounts', 'skins', 'account']], ['g-info', 'Pomoc i nowości', 'help', ['help', 'news']], ['g-set', 'Ustawienia', 'settings', ['look', 'settings']]];
const groupOf = (id) => GROUPS.find((g) => (g[3] || g).includes(id)), GNAME = { settings: 'Opcje' };
const LOCKED = ['home', 'look', 'settings']; // tych nie da się ukryć, żeby nie zablokować sobie launchera
const DEFUI = {
  theme: PRESETS[0], custom: [], anim: true, speed: 1, scale: 100, navGroup: true, navOpen: '', nav: Object.keys(TABS).map((id) => ({ id, hidden: id === 'account' })), dash: ['profiles', 'updates', 'servers', 'mcnews', 'mods', 'packs', 'bushnews', 'notes'].map((id) => ({ id, hidden: false })), favThemes: [], srvSort: 'fav', help: { seen: {}, recent: [], fav: [], rate: {} },
  keys: { play: 'Ctrl+Enter', home: 'Ctrl+1', profiles: 'Ctrl+2', versions: 'Ctrl+3', skins: 'Ctrl+4', packs: 'Ctrl+5', mods: 'Ctrl+6', library: 'Ctrl+7', look: 'Ctrl+8', settings: 'Ctrl+9', servers: 'Ctrl+Shift+S', help: 'F1', folder: 'Ctrl+O', update: 'Ctrl+U' },
  tab: 'home', lookTab: 'themes', avatar: '', favs: [], profView: 'grid', profSort: 'last', skin: 'b-bush', applied: {}, stats: { opens: 0, minutes: 0, since: Date.now() }
};
const KEYNAMES = { play: 'Uruchom grę', home: 'Start', profiles: 'Profile gry', mods: 'Mody', packs: 'Modpacki', versions: 'Wersje', servers: 'Serwery', library: 'Biblioteka', skins: 'Skiny', look: 'Wygląd', settings: 'Ustawienia', help: 'Pomoc', folder: 'Otwórz folder profilu', update: 'Sprawdź aktualizacje' };

let U, S, skins = [], bgs = {}, hist = [], vers = [], installed = [], news = [];
let tab = 'play', vType = 'release', vQ = '', busy = false, inGame = '', pending = null, rec = '', freshSkin = '', standV, skinV, motion = 'idle';

/* ---------- zapis ---------- */
const timers = {};
const put = (k, v) => { clearTimeout(timers[k]); timers[k] = setTimeout(() => Promise.resolve(B.data.set(k, v())).catch(() => toast('Nie udało się zapisać zmian na dysku.')), 200); };
const saveU = () => put('ui', () => U), saveSkins = () => put('skins', () => skins), saveBgs = () => put('backgrounds', () => bgs);
const setS = async (p) => { Object.assign(S, p); S = await B.setSettings(p); };

/* ---------- drobiazgi ---------- */
function toast(m) { const t = $('#toast'); t.hidden = true; void t.offsetWidth; t.textContent = m; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => (t.hidden = true), 4200); }
function shut(el) { if (el.hidden) return; if (still()) { el.hidden = true; return; } el.classList.add('shut'); setTimeout(() => { el.hidden = true; el.classList.remove('shut'); }, 170); }
let lastFocus;
function modal(html) { $('#toast').hidden = true; lastFocus = document.activeElement; $('#mbox').innerHTML = html; const m = $('#modal'); m.classList.remove('shut'); m.hidden = false; ($('.input,select,textarea,.btn', m) || m).focus(); }
const closeModal = () => { pending = null; shut($('#modal')); if (lastFocus && lastFocus.isConnected) lastFocus.focus(); };
function ask(title, text, label, fn) { modal(`<h2>${esc(title)}</h2><p class="mut">${esc(text)}</p><div class="acts"><button class="btn danger" data-a="ok">${esc(label)}</button><button class="btn ghost" data-a="closeModal">Anuluj</button></div>`); pending = fn; }
function name(title, value, label, fn) { modal(`<h2>${esc(title)}</h2><label><span>Nazwa</span><input class="input" id="nameIn" maxlength="32" value="${esc(value)}"></label><div class="acts"><button class="btn primary" data-a="ok">${esc(label)}</button><button class="btn ghost" data-a="closeModal">Anuluj</button></div>`); $('#nameIn').select(); pending = () => { const v = $('#nameIn').value.trim(); if (!v) return false; fn(v); }; }
const pl = (n, a, b, c) => T(n === 1 ? a : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? b : c);
const dur = (min) => (min < 60 ? `${Math.round(min)} min` : T(`${Math.floor(min / 60)} godz. ${Math.round(min % 60)} min`));
const ago = (t) => T(agoPl(t));
function agoPl(t) { const m = Math.floor((Date.now() - t) / 6e4); if (m < 2) return 'przed chwilą'; if (m < 60) return `${m} min temu`; const h = Math.floor(m / 60); if (h < 24) return `${h} godz. temu`; const d = Math.floor(h / 24); return d === 1 ? 'wczoraj' : `${d} dni temu`; }
const pickFile = (accept) => new Promise((ok) => { const f = $('#file'); f.accept = accept; f.value = ''; f.onchange = () => ok(f.files[0]); f.click(); });
const readAs = (f, how) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r[how](f); });
async function shrink(file, max, type) {
  const src = await readAs(file, 'readAsDataURL'), i = await new Promise((ok, no) => { const x = new Image(); x.onload = () => ok(x); x.onerror = () => no(new Error('To nie jest obraz, który da się otworzyć.')); x.src = src; });
  const k = Math.min(1, max / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = Math.round(i.width * k); c.height = Math.round(i.height * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); return c.toDataURL(type, 0.86);
}

/* ---------- menu i przejścia ---------- */
const shown = () => U.nav.filter((n) => !n.hidden).map((n) => n.id);
const navGroups = () => { const v = shown(); return GROUPS.map((g) => [g, v.filter((id) => (g[3] || g).includes(id))]).filter((x) => x[1].length); };
const visible = () => (U.navGroup ? navGroups().flatMap((x) => x[1]) : shown());
const navBtn = (id, sub) => `<button data-a="go:${id}" data-t="${id}" class="${sub ? 'sub' : ''}${id === tab ? ' on' : ''}" title="${TABS[id]}" ${id === tab ? 'aria-current="page"' : ''}>${ico(id)}<span>${GNAME[id] && sub ? GNAME[id] : TABS[id]}</span></button>`;
function renderNav(anim) {
  const body = !U.navGroup ? shown().map((id) => navBtn(id)).join('') : navGroups().map(([g, l]) => { if (!g[3] || l.length === 1) return navBtn(l[0]); const open = U.navOpen === g[0], has = l.includes(tab); return `<div class="ngr${open ? ' open' : ''}${has ? ' has' : ''}"><button class="gh" data-a="navOpen:${g[0]}" aria-expanded="${open}" title="${g[1]}">${ico(g[2])}<span>${g[1]}</span><svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l7 7-7 7"/></svg></button>${open ? `<div class="nsub${anim ? ' in' : ''}" role="group" aria-label="${g[1]}">${l.map((id) => navBtn(id, 1)).join('')}</div>` : ''}</div>`; }).join('');
  $('#nav').innerHTML = `<div class="ind"></div>${body}`; $('#nav').classList.toggle('flat', !U.navGroup); moveInd();
}
function moveInd() { const b = $('#nav .on'), i = $('#nav .ind'); if (!i) return; i.style.opacity = b ? 1 : 0; if (b) { i.style.transform = `translate(${b.offsetLeft}px,${b.offsetTop}px)`; i.style.width = `${b.offsetWidth}px`; i.style.height = `${b.offsetHeight}px`; if (innerWidth <= 700) b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } }
function go(id, first) {
  if (!TABS[id] || (id === tab && !first)) return;
  const order = visible(), dir = order.indexOf(id) >= order.indexOf(tab) ? 1 : -1, old = $(`#p-${tab}`), nw = $(`#p-${id}`);
  $('#main').style.setProperty('--dir', dir);
  if (old !== nw) { old.classList.remove('on'); if (!still()) { old.classList.add('out'); setTimeout(() => old.classList.remove('out'), 210 / U.speed); } }
  if (id === 'profiles' && !first) PS.edit = '';
  nw.classList.remove('out'); tab = id; const gr = groupOf(id), opens = U.navGroup && gr[3] && U.navOpen !== gr[0]; if (opens) { U.navOpen = gr[0]; renderNav(true); } render(); nw.scrollTop = 0; nw.classList.add('on');
  $$('#nav button').forEach((b) => { const on = b.dataset.t === id; b.classList.toggle('on', on); on ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'); }); $$('#nav .ngr').forEach((x) => x.classList.toggle('has', !!$('.on', x))); moveInd();
  document.body.classList.toggle('inner', id !== 'play'); if (id === 'home' || id === 'play') standV.move($(id === 'home' ? '#homeStand' : '#stand')); U.tab = id; saveU(); runViews();
  AddonUI.enter(id); ExtraUI.enter(id);
}
function runViews() { const vis = !document.hidden && !inGame && $('#login').hidden; standV.run(vis && (tab === 'play' || tab === 'home'), !still()); skinV.run(vis && tab === 'skins', !still()); }
const render = () => { if (R[tab]) R[tab](); };
/* Przejście z klocków między logowaniem a menu */
function blocks(mid) {
  if (still()) { mid(); return; }
  const g = $('#blocks'), cols = ['var(--accent)', 'var(--surface)', 'var(--surface)', 'var(--accent2)', 'var(--base)'];
  g.innerHTML = Array.from({ length: 144 }, (_, i) => `<i style="--c:${cols[(i * 7 + (i >> 3)) % 5]};--k:${((i % 16) + (8 - ((i / 16) | 0))) * 17 + ((i * 53) % 60)}"></i>`).join('');
  g.classList.add('go'); setTimeout(mid, 660 / U.speed); setTimeout(() => { g.classList.remove('go'); g.innerHTML = ''; }, 1480 / U.speed);
}
function showLogin(on) { $('#login').hidden = !on; $('#shell').hidden = on; $('#loginErr').textContent = ''; document.body.classList.toggle('inner', !on && tab !== 'play'); if (!on) moveInd(); runViews(); }

/* ---------- dane pomocnicze ---------- */
let bCache; const lib = () => [...skins, ...(bCache ||= Skins.BUILTIN()).map((s) => ({ ...s, fav: U.favSkins?.includes(s.id) }))];
const skinBy = (id) => lib().find((s) => s.id === id);
const skin = () => skinBy(U.skin) || lib()[0];
const prof = () => PS.list.find((p) => p.id === PS.active) || PS.list[0];
const MODEL = { default: 'Steve', slim: 'Alex' };
const imgs = () => $$('img[data-skin]').forEach(async (i) => { const s = skinBy(i.dataset.skin); if (s) i.src = await Skins.draw(s, i.dataset.kind || 'body'); });
async function avatars() { const src = U.avatar || await Skins.draw(skin(), 'head'); $$('img[data-ava]').forEach((i) => (i.src = src)); }
async function useSkin(id, quiet) { U.skin = id; saveU(); const s = skin(); await Promise.all([standV.skin(s), skinV.skin(s)]); avatars(); if (tab === 'skins') R.skins(); if (!quiet && !still() && standV.v) { skinV.motion('wave'); setTimeout(() => skinV.motion(motion), 1600); } }
function renderMe() { $('#me').innerHTML = `<img class="face" data-ava alt=""><div><b>${esc(S.account ? S.account.name : 'Niezalogowany')}</b><span>${!S.account ? 'Zaloguj się' : S.account.status === 'expired' ? 'Sesja wygasła' : S.account.status === 'offline' ? 'Brak połączenia' : 'Mój profil'}</span></div>`; avatars(); }

/* ---------- strony ---------- */
const stag = (i) => `style="--i:${Math.min(i, 14)}"`;
const R = {
  play() {
    const p = prof(), h = hist[0];
    $('#lastLine').textContent = h ? `Ostatnio: ${h.profile || h.version}, ${ago(h.start)}` : 'Wybierz profil i zagraj pierwszy raz.';
    $('#recent').innerHTML = PS.list.filter((x) => x.lastPlayed).sort((a, b) => b.lastPlayed - a.lastPlayed).slice(0, 4).map((x) => `<button data-a="pickProf:${x.id}" class="${x === p ? 'cur' : ''}">${icoImg(x, 'pic0')}${esc(x.name)}</button>`).join('');
    $('#dockProf').innerHTML = `${icoImg(p)}<label class="pick"><span>Profil</span><select id="selProfile">${opts(PS.list.map((x) => [x.id, x.name]), p.id)}</select></label><div class="pick info"><span>Wersja</span><b>${esc(p.version)}</b></div><div class="pick info"><span>Loader</span><b>${esc(loaderText(p))}</b></div><div class="pick info"><span>Pamięć</span><b>${gb(p.ramMax)}</b></div><button class="btn ghost" data-a="editActive">Zmień</button>`;
    $('#playText').textContent = inGame ? 'Zatrzymaj' : busy ? 'Pokaż postęp' : 'Graj';
  },
  skins() {
    const s = skin(), L = lib().sort((a, b) => b.fav - a.fav), used = U.applied[S.account?.uuid] === s.png.length + s.png.slice(-24) + s.model;
    $('#vbar').innerHTML = [['idle', 'Stoi'], ['walk', 'Idzie'], ['wave', 'Macha']].map(([k, n]) => `<button class="btn ghost ${k === motion ? 'on' : ''}" data-a="motion:${k}">${n}</button>`).join('') + '<button class="btn ghost" data-a="face">Wyśrodkuj</button>';
    $('#skinInfo').innerHTML = `<div class="row"><h3 style="overflow-wrap:anywhere">${esc(s.name)}</h3><div class="ctl" style="flex-wrap:nowrap">${s.builtin ? '' : ib(`skinName:${s.id}`, 'edit', 'Zmień nazwę') + ib(`skinDel:${s.id}`, 'trash', 'Usuń skin')}</div></div><div class="row" style="margin:8px 0 12px"><span class="mut">Model rąk</span><div class="tabs">${Object.entries(MODEL).map(([k, n]) => `<button data-a="model:${k}" class="${s.model === k ? 'on' : ''}" ${s.builtin && s.model !== k ? 'disabled' : ''}>${n}</button>`).join('')}</div></div><button class="btn primary" style="width:100%" data-a="skinApply" ${used ? 'disabled' : ''}>${used ? 'Ustawiony na koncie' : 'Ustaw na koncie Minecraft'}</button>`;
    $('#skinLib').innerHTML = `<div class="grid in" style="--min:142px">${L.map((x, i) => { const inP = PS.list.filter((p) => p.skin === x.id).map((p) => p.name).join(', '); return `<div class="sk tile panel ${x.id === s.id ? 'sel' : ''} ${x.id === freshSkin ? 'new' : ''}" ${stag(i)} data-a="skin:${x.id}" role="button" tabindex="0" aria-label="Wybierz skin ${esc(x.name)}"><div class="pic"><img data-skin="${x.id}" alt=""></div><div class="nm">${esc(x.name)}</div><small>${inP ? `Profil: ${esc(inP)}` : MODEL[x.model]}</small>${ib(`skinFav:${x.id}`, 'heart', x.fav ? 'Usuń z ulubionych' : 'Dodaj do ulubionych', x.fav)}</div>`; }).join('')}</div><p class="mut" style="margin-top:14px">Możesz też przeciągnąć tu plik PNG 64×64.</p>`; freshSkin = ''; imgs();
  },
  account() {
    const a = S.account, p = hist[0], cnt = {}; hist.forEach((h) => (cnt[h.version] = (cnt[h.version] || 0) + 1));
    const top = Object.entries(cnt).sort((x, y) => y[1] - x[1])[0], played = hist.reduce((s, h) => s + (h.end ? (h.end - h.start) / 6e4 : 0), 0), vs = Object.keys(cnt).slice(0, 5);
    $('#p-account').innerHTML = `<div class="head"><h2>Mój profil</h2></div>
    <div class="card0 panel"><img class="face" data-ava alt="Awatar"><div class="g"><h2>${esc(a ? a.name : 'Niezalogowany')}</h2><p class="mut">Skin: ${esc(skin().name)}${p ? `. Ostatni profil: ${esc(p.profile || `bez profilu, ${p.version}`)}` : ''}</p></div><div class="acts"><button class="btn" data-a="avaUp">Zmień awatar</button>${U.avatar ? '<button class="btn ghost" data-a="avaOff">Użyj głowy skina</button>' : ''}<button class="btn ghost" data-a="go:skins">Zmień skin</button><button class="btn ghost" data-a="go:accounts">Konta</button></div></div>
    <div class="stats panel"><div><b>${hist.length}</b><span>${pl(hist.length, 'uruchomienie gry', 'uruchomienia gry', 'uruchomień gry')}</span></div><div><b>${dur(played)}</b><span>czas w grze</span></div><div><b>${esc(top ? top[0] : '–')}</b><span>najczęstsza wersja</span></div><div><b>${dur(U.stats.minutes)}</b><span>w launcherze, ${U.stats.opens} ${pl(U.stats.opens, 'otwarcie', 'otwarcia', 'otwarć')}</span></div></div>
    <div class="two"><div>    <div class="sec"><h3>Ulubione modpacki</h3></div>${U.favs.some((f) => (f.kind || 'packs') === 'packs') ? `<div class="grid" style="--min:240px">${U.favs.filter((f) => (f.kind || 'packs') === 'packs').map((h, i) => addonCard(know({ kind: 'packs', ...h }), i)).join('')}</div>` : '<div class="panel empty">Kliknij serce przy modpacku, a znajdzie się tutaj.<br><button class="btn" data-a="go:packs">Przeglądaj modpacki</button></div>'}</div>
    <div><div class="sec"><h3>Historia uruchomień</h3></div><div class="panel list">${hist.slice(0, 8).map((h) => `<div class="li"><div class="g"><b>${esc(h.profile || h.version)}</b><small>${h.profile ? `${esc(h.version)}, ` : ''}${ago(h.start)}</small></div><span class="mut">${h.end ? dur(Math.max(1, (h.end - h.start) / 6e4)) : ''}</span></div>`).join('') || '<div class="empty">Tu pojawią się Twoje gry.</div>'}</div>${vs.length ? `<div class="sec"><h3>Ostatnio używane wersje</h3></div><div class="chips">${vs.map((v) => `<button data-a="verShow:${esc(v)}">${esc(v)}</button>`).join('')}</div>` : ''}</div></div>`; avatars();
  },
  look() {
    const t = U.theme, T = U.lookTab, own = U.custom.some((c) => c.id === t.id);
    const card = (x, i) => `<div class="th tile panel ${x.id === t.id ? 'sel' : ''}" ${stag(i)} data-a="theme:${x.id}" role="button" tabindex="0" aria-label="Motyw ${esc(x.name)}"><div class="pv ${x.scene === 'photo' || x.scene === 'custom' ? 'photo' : ''}" data-scene="${x.scene}" data-tint="${x.accent2}" data-bg="${esc(x.bg)}"><i style="background:${x.accent}"></i><i style="background:${x.accent2}"></i></div><div class="row"><b>${esc(x.name)}</b><span class="ctl" style="flex-wrap:nowrap;gap:0">${ib(`themeFav:${x.id}`, 'heart', 'Ulubiony motyw', (U.favThemes || []).includes(x.id))}${U.custom.includes(x) ? ib(`themeDel:${x.id}`, 'trash', 'Usuń motyw') : ''}</span></div></div>`;
    const range = (k, a, b, v, u, s = 1) => `<input type="range" min="${a}" max="${b}" step="${s}" value="${v}" data-r="${k}" aria-label="${k}"><span class="val" id="v-${k}">${v}${u}</span>`;
    const body = {
      themes: () => `<div class="grid in" style="--min:200px">${byFav(PRESETS).map(card).join('')}</div><div class="sec"><h3>Moje motywy</h3><div class="acts"><button class="btn" data-a="themeIn">Importuj</button><button class="btn" data-a="themeOut">Eksportuj obecny</button><button class="btn primary" data-a="themeSave">Zapisz obecny wygląd</button></div></div>${U.custom.length ? `<div class="grid" style="--min:200px">${byFav(U.custom).map(card).join('')}</div>` : '<div class="panel empty">Zmień kolory, tło albo efekty i zapisz je jako własny motyw.</div>'}<div class="sec"><h3>Galeria motywów</h3><div class="acts"><button class="btn ghost" data-a="lookReset">Przywróć domyślny wygląd</button>${EX.gal ? '' : '<button class="btn" data-a="galOpen">Pokaż galerię</button>'}</div></div>${EX.gal ? `<div class="grid" style="--min:200px">${EX.gal.length ? EX.gal.map((x, i) => `<div class="th tile panel" ${stag(i)}><div class="pv ${x.scene === 'photo' ? 'photo' : ''}" data-scene="${x.scene}" data-tint="${x.accent2}"><i style="background:${x.accent}"></i><i style="background:${x.accent2}"></i></div><div class="row"><b>${esc(x.name)}</b><button class="btn" data-a="galAdd:${esc(x.id)}">Dodaj</button></div></div>`).join('') : '<p class="mut">Wczytuję…</p>'}</div>` : ''}`,
      colors: () => `<div class="panel">${set('Tryb', '', `<div class="tabs">${[['dark', 'Ciemny'], ['light', 'Jasny']].map(([k, n]) => `<button data-a="mode:${k}" class="${t.mode === k ? 'on' : ''}">${n}</button>`).join('')}</div>`)}${set('Kolor główny', 'Przyciski, zaznaczenie i paski postępu', `<input type="color" data-r="accent" value="${t.accent}" aria-label="Kolor główny">`)}${set('Kolor dodatkowy', 'Gradienty i odcień sceny w tle', `<input type="color" data-r="accent2" value="${t.accent2}" aria-label="Kolor dodatkowy">`)}${set('Przyciemnienie tła', 'Jak mocno tło chowa się za kartami', range('dim', 0, 85, t.dim, '%'))}${set('Zaokrąglenie', '', range('radius', 0, 28, t.radius, ' px'))}</div><div class="sec"><h3>Tło</h3><button class="btn" data-a="bgUp">Wgraj własne tło</button></div><div class="grid" style="--min:160px">${Scene.LIST.filter(([k]) => k !== 'custom' || (t.bg && bgs[t.bg])).map(([k, n], i) => `<div class="th tile panel ${t.scene === k ? 'sel' : ''}" ${stag(i)} data-a="scene:${k}" role="button" tabindex="0" aria-label="Tło ${n}"><div class="pv ${k === 'photo' || k === 'custom' ? 'photo' : ''}" data-scene="${k}" data-tint="${t.accent2}" data-bg="${esc(t.bg)}"></div><div class="row"><b>${n}</b></div></div>`).join('')}</div>`,
      effects: () => `<div class="panel">${set('Tryb wydajności', 'Wyłącza animacje i wszystkie efekty jednym kliknięciem', sw('perf', !U.anim && !Object.values(t.fx).some(Boolean), 'Tryb wydajności'))}${set('Animacje', calm.matches ? 'System ma włączone ograniczanie ruchu, więc animacje są wyłączone' : 'Przejścia, paski i ruch postaci', sw('anim', U.anim, 'Animacje'))}${set('Tempo animacji', '', range('speed', 0.5, 2, U.speed, '×', 0.25))}${set('Intensywność efektów', 'Siła rozmycia, cieni i poświaty', range('intensity', 0, 100, t.intensity, '%'))}</div><div class="sec"><h3>Efekty</h3></div><div class="panel">${Object.entries(FX).map(([k, [n, d]]) => set(n, d, sw(`fx:${k}`, t.fx[k], n))).join('')}</div>`,
      menu: () => `<div class="panel">${set('Wygląd kart', '', `<div class="tabs">${[['glass', 'Szkło'], ['solid', 'Pełne'], ['outline', 'Obrys']].map(([k, n]) => `<button data-a="card:${k}" class="${t.card === k ? 'on' : ''}">${n}</button>`).join('')}</div>`)}${set('Rozmiar interfejsu', '', range('scale', 80, 130, U.scale, '%', 5))}</div><div class="two" style="margin-top:22px"><div><div class="sec"><h3>Zakładki</h3><button class="btn ghost" data-a="navReset">Przywróć układ</button></div><div class="panel navg">${set('Grupuj w kategorie', 'Wyłącz, żeby zobaczyć wszystkie zakładki naraz.', sw('navGroup', U.navGroup, 'Grupuj w kategorie'))}</div><div class="panel list" id="navEd">${navEditor()}</div></div><div><div class="sec"><h3>Skróty klawiszowe</h3></div><div class="panel list">${Object.entries(KEYNAMES).map(([k, n]) => `<div class="li"><div class="g"><b>${n}</b></div><button data-a="rec:${k}" class="${rec === k ? 'rec' : ''}" aria-label="Zmień skrót: ${n}"><kbd>${rec === k ? 'Naciśnij klawisze' : esc(U.keys[k] || 'Brak')}</kbd></button></div>`).join('')}</div></div></div>`
    };
    const y = $('#p-look').scrollTop, same = $('#p-look').dataset.t === T; $('#p-look').dataset.t = T;
    $('#p-look').innerHTML = `<div class="head"><h2>Wygląd</h2><div class="tabs">${[['themes', 'Motywy'], ['colors', 'Kolory i tło'], ['effects', 'Efekty'], ['menu', 'Menu i skróty']].map(([k, n]) => `<button data-a="look:${k}" class="${T === k ? 'on' : ''}">${n}</button>`).join('')}</div></div><div>${body[T]()}</div>`;
    if (same) { $$('#p-look .in').forEach((e) => e.classList.remove('in')); $('#p-look').scrollTop = y; }
    if (own && T === 'colors') $('#p-look .sec').insertAdjacentHTML('beforebegin', '<p class="mut" style="margin-top:10px">Zmiany w swoim motywie zapiszesz w zakładce Motywy.</p>');
    $$('#p-look [data-scene]').forEach((e) => { const d = e.dataset, src = d.scene === 'custom' ? bgs[d.bg] : thumb(d.scene, d.tint); if (src) e.style.backgroundImage = `url("${src}")`; });
  },
};
Object.assign(R, ProfileUI.pages, AddonUI.pages, AccountUI.pages, ExtraUI.pages, NewsUI.pages, FpsUI.pages, HelpUI.pages);
const byFav = (l) => [...l].sort((a, b) => (U.favThemes || []).includes(b.id) - (U.favThemes || []).includes(a.id));
const thumbs = {}, thumb = (s, tint) => (thumbs[s + tint] ||= Scene.thumb(s, tint));

/* ---------- gra i ekran instalacji ---------- */
const STEPS = { login: 'Logowanie do gry', files: 'Pliki gry', libs: 'Biblioteki', assets: 'Zasoby gry', java: 'Java', loader: 'Loader modów', pack: 'Zawartość', start: 'Uruchamianie', fpsfind: 'Dobór modów', fpsmods: 'Mody optymalizacyjne', fpscheck: 'Sprawdzanie zgodności', bench1: 'Pomiar bez modów', bench2: 'Pomiar z FPS Boost' };
const WEIGHT = { login: 3, files: 15, libs: 20, assets: 34, java: 15, loader: 18, pack: 30, start: 3, fpsfind: 14, fpsmods: 20, fpscheck: 5, bench1: 60, bench2: 60 };
let J = null; // bieżące zadanie
const chunk = (() => { // wyspa z klocków, która rośnie razem z postępem
  const N = 7, cells = []; for (let z = 0; z < 4; z++) for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) { const d = Math.hypot(x - 3, y - 3); if (z === 0 ? d < 2.7 : z < 3 ? d < 3.7 : d < 3.7) cells.push([x, y, z, z === 3 ? 'g' : z === 2 ? 'd' : 's']); }
  for (let z = 4; z < 7; z++) cells.push([3, 3, z, 'w']); for (let z = 6; z < 9; z++) for (let x = 1; x < 6; x++) for (let y = 1; y < 6; y++) { const d = Math.abs(x - 3) + Math.abs(y - 3); if (d <= (z === 8 ? 1 : 3) && !(z === 6 && d === 0)) cells.push([x, y, z, 'l']); }
  let shown = 0, target = 0, raf = 0, born = [];
  const draw = (now) => {
    const c = $('#chunk'), g = c.getContext('2d'), a = U.theme.accent, C = { g: a, d: '#7a573c', s: '#7d858a', w: '#6b4b32', l: U.theme.accent2 }, s = 21, m = Scene.mix;
    g.clearRect(0, 0, c.width, c.height);
    if (shown < target) { const n = Math.min(target, shown + Math.max(1, Math.ceil((target - shown) / 14))); for (; shown < n; shown++) born[shown] = now; }
    let moving = shown < target;
    cells.map((v, i) => [v, i]).slice(0, shown).sort((p, q) => p[0][0] + p[0][1] - q[0][0] - q[0][1] || p[0][2] - q[0][2]).forEach(([[x, y, z, k], i]) => {
      const t = still() ? 1 : Math.min(1, (now - born[i]) / 260); if (t < 1) moving = true; const X = 210 + (x - y) * s, Y = 178 + ((x + y) * s) / 2 - z * s - (1 - t) ** 2 * 46, col = C[k]; g.globalAlpha = t;
      const f = (p, q) => { g.fillStyle = q; g.beginPath(); p.forEach(([u, v]) => g.lineTo(X + u * s, Y + v * s)); g.fill(); };
      f([[0, 0], [1, 0.5], [0, 1], [-1, 0.5]], m(col, '#ffffff', 0.14)); f([[-1, 0.5], [0, 1], [0, 2], [-1, 1.5]], k === 'g' ? m(C.d, '#000000', 0.05) : m(col, '#000000', 0.14)); f([[1, 0.5], [0, 1], [0, 2], [1, 1.5]], k === 'g' ? m(C.d, '#000000', 0.25) : m(col, '#000000', 0.32));
    }); g.globalAlpha = 1; raf = moving ? requestAnimationFrame(draw) : 0;
  };
  return { set(p) { target = Math.round(cells.length * p); if (p === 0) { shown = 0; born = []; } if (still()) shown = target; if (!raf) raf = requestAnimationFrame(draw); } };
})();
function progress(d) {
  if (!J) return; const i = Math.max(J.i, J.steps.indexOf(d.step)); if (J.steps.indexOf(d.step) < i) return; J.i = i;
  const all = J.steps.reduce((a, k) => a + WEIGHT[k], 0), p = Math.max(J.p, (J.steps.slice(0, i).reduce((a, k) => a + WEIGHT[k], 0) + (WEIGHT[J.steps[i]] * Math.min(100, d.percent || 0)) / 100) / all); J.p = p; const pct = `${Math.floor(p * 100)}%`;
  $$('#iSteps li').forEach((l, k) => { l.className = k < i ? 'done' : k === i ? 'now' : ''; }); $$('#xp i').forEach((x, k) => x.classList.toggle('f', k < Math.round(p * 20)));
  $('#iPct').textContent = pct; $('#jobPill').textContent = `${J.title}: ${pct}`; $('#iFile').textContent = d.file || ''; $('#iSpeed').textContent = d.speed ? `${(d.speed / 1e6).toLocaleString(I18N.locale, { maximumFractionDigits: 1, minimumFractionDigits: 1 })} MB/s${d.total ? `, ${size(d.bytes)} z ${size(d.total)}` : ''}` : ''; chunk.set(p);
}
const pill = (on) => { $('#jobPill').hidden = !on || !$('#install').hidden; };
/* Uruchamia zadanie z ekranem postępu, anulowaniem i ponawianiem po błędzie. lazy = pokaż ekran dopiero, gdy ruszy praca (np. po wyborze pliku) */
async function runJob(title, steps, fn, done = () => {}, lazy) {
  const box = $('#install'); if (busy) { toast('Poczekaj, aż skończy się bieżące zadanie.'); return; }
  busy = true; J = { title, steps, i: 0, p: 0 }; $('#iTitle').textContent = title; $('#iSteps').innerHTML = steps.map((k) => `<li>${STEPS[k]}</li>`).join(''); $('#xp').innerHTML = '<i></i>'.repeat(20);
  $('#iErr').hidden = true; $('#iGo').hidden = false; chunk.set(0); progress({ step: steps[0] }); box.classList.remove('shut'); box.hidden = !!lazy; J.lazy = lazy; if (lazy === 'mini') pill(true); if (['play', 'home'].includes(tab)) render();
  const r = await fn(); busy = false; const job = J; J = null; pill(false); onJob(title, r, box.hidden);
  if (r.ok) { if (steps.length > 1 || !box.hidden) { $$('#xp i').forEach((x) => x.classList.add('f')); $('#iPct').textContent = '100%'; chunk.set(1); setTimeout(() => { if (!busy) shut(box); }, still() ? 0 : 500); } done(r); } else if (r.cancelled) { shut(box); if (!lazy || job.p) toast('Anulowano'); if (r.installed) installed = r.installed; loadVers(); } else {
    box.classList.remove('shut'); box.hidden = false; $('#iGo').hidden = true; $('#iErr').hidden = false; $('#iErrT').textContent = r.error; $('#iDiag').innerHTML = diagHtml(r.diag); const lg = r.code === 'login', retry = () => { box.hidden = true; runJob(title, steps, fn, done, lazy); }; $('#iAgain').textContent = lg ? 'Zaloguj ponownie' : 'Spróbuj ponownie'; $('#iAgain').onclick = lg ? () => { box.hidden = true; doLogin(retry); } : retry;
  }
  if (['play', 'home'].includes(tab)) render();
}
async function play(force, srv) {
  if (inGame) { ask('Zatrzymać grę?', 'Niezapisany postęp może przepaść. Lepiej wyjść z gry normalnie.', 'Zatrzymaj grę', () => B.stop()); return; }
  if (busy) { $('#install').classList.remove('shut'); $('#install').hidden = false; pill(true); return; }
  if (!S.account) { blocks(() => showLogin(true)); return; }
  const p = prof();
  if (S.account.status === 'expired') { doLogin(() => play(force, srv)); return; }
  if (force !== true && p.loader !== 'vanilla') { const m = await B.content.list(p.id, 'mods'), bad = m.ok ? m.items.filter((i) => i.on && i.issues.some((x) => x.level === 'error')) : []; if (bad.length) { modal(`<h2>Mody mogą zatrzymać grę</h2><p>W profilu ${esc(p.name)} ${bad.length} ${pl(bad.length, 'mod ma problem', 'mody mają problem', 'modów ma problem')}:</p><div class="plan">${bad.slice(0, 5).map((i) => `<div><b>${esc(i.name)}</b><small>${esc(i.issues.find((x) => x.level === 'error').text)}</small></div>`).join('')}</div><div class="acts"><button class="btn primary" data-a="fix:mods|${p.id}">Zobacz mody</button><button class="btn" id="playF">Graj mimo to</button><button class="btn ghost" data-a="closeModal">Anuluj</button></div>`); $('#playF').onclick = () => { closeModal(); play(true, srv); }; return; } }
  runJob(p.name, ['login', ...gameSteps(p), 'start'], async () => {
    if (p.skin && skinBy(p.skin) && !(await applySkin(skinBy(p.skin)))) toast('Nie udało się zmienić skina, gra uruchomi się z poprzednim.');
    return B.launch(p.id, srv);
  }, loadVers);
}
const skinKey = (s) => s.png.length + s.png.slice(-24) + s.model;
let skinErr = '';
async function applySkin(s) { const id = S.account?.uuid; if (!id) return false; if (U.applied[id] === skinKey(s)) return true; const r = await B.applySkin({ png: s.png, model: s.model }); skinErr = r.error || ''; if (r.ok) { U.applied[id] = skinKey(s); saveU(); } return r.ok; }
async function addSkin(file) {
  try { const d = await Skins.read(await readAs(file, 'readAsDataURL')); const s = { id: uid(), name: file.name.replace(/\.png$/i, '').slice(0, 32) || 'Mój skin', fav: false, ...d }; skins.unshift(s); saveSkins(); freshSkin = s.id; await useSkin(s.id); toast(`Dodano skin „${s.name}”`); } catch (e) { toast(e.message); }
}
async function selectProfile(id) { pick1(id); const p = prof(); if (p.skin && skinBy(p.skin)) await useSkin(p.skin, true); render(); }
const touch = () => { saveU(); applyLook(); R.look(); };
const saveTheme = (n, over) => { const t = { ...structuredClone(U.theme), id: over || uid(), name: n }; if (over) U.custom = U.custom.map((c) => (c.id === over ? t : c)); else U.custom.push(t); U.theme = structuredClone(t); touch(); toast(`Zapisano motyw „${n}”`); };
function importTheme(text) {
  let d; try { d = JSON.parse(text); } catch { toast('To nie jest plik motywu Bush Client.'); return false; }
  if (!d || d.bushTheme !== 1) { toast('To nie jest plik motywu Bush Client.'); return false; }
  const t = cleanTheme({ ...d.theme, id: uid() }); t.bg = '';
  if (t.scene === 'custom') { if (/^data:image\/(jpeg|png|webp);base64,[a-z0-9+/=]+$/i.test(d.background || '')) { t.bg = uid(); bgs[t.bg] = d.background; saveBgs(); } else t.scene = 'photo'; }
  U.custom.push(t); U.theme = structuredClone(t); touch(); toast(`Dodano motyw „${t.name}”`);
}

/* ---------- akcje ---------- */
const play0 = () => { $('#install').classList.remove('shut'); $('#install').hidden = false; pill(true); };
const A = {
  go, enter: () => blocks(() => showLogin(false)), play: () => play(), ok: () => { const f = pending; if (f && f() === false) return; closeModal(); }, closeModal, hideInstall: () => { shut($('#install')); setTimeout(() => pill(busy), still() ? 0 : 200); }, showJob: play0, cancelJob: () => B.cancel(), pickProf: (id) => selectProfile(id), editActive() { go('profiles'); ProfileUI.actions.profOpen(PS.active); },
  win: (w) => B.win[w](),
  vType(t) { vType = t; R.versions(); },
  async skinUpload() { const f = await pickFile('image/png'); if (f) addSkin(f); },
  async skinFromAcc(id, b = {}) { if (!S.account) { toast('Najpierw zaloguj się kontem Microsoft.'); return; } b.disabled = true; const r = await B.currentSkin(id || undefined); b.disabled = false; if (!r.ok) { toast(r.error); return; } const old = skins.find((s) => s.png === r.png); if (old) { useSkin(old.id); return; } const s = { id: uid(), name: `Skin ${r.name}`.slice(0, 32), model: r.model, png: r.png, fav: false }; skins.unshift(s); saveSkins(); freshSkin = s.id; U.applied[id || S.account.uuid] = skinKey(s); useSkin(s.id); },
  skin: (id) => useSkin(id),
  skinFav(id) { const s = skins.find((x) => x.id === id); if (s) { s.fav = !s.fav; saveSkins(); } else { const f = (U.favSkins ||= []); U.favSkins = f.includes(id) ? f.filter((x) => x !== id) : [...f, id]; saveU(); } R.skins(); },
  skinName(id) { const s = skins.find((x) => x.id === id); name('Zmień nazwę skina', s.name, 'Zapisz nazwę', (v) => { s.name = v; saveSkins(); R.skins(); }); },
  skinDel(id) { const s = skins.find((x) => x.id === id); ask('Usunąć skin?', `„${s.name}” zniknie z biblioteki. Skin ustawiony na koncie Minecraft się nie zmieni.`, 'Usuń skin', () => { skins = skins.filter((x) => x !== s); PS.list.forEach((p) => { if (p.skin === id) upd(p.id, { skin: '' }); }); saveSkins(); useSkin(skins[0]?.id || 'b-bush', true); }); },
  model(m) { const s = skins.find((x) => x.id === U.skin); if (s) { s.model = m; saveSkins(); useSkin(s.id, true); } },
  motion(m) { motion = m; skinV.motion(still() ? '' : m); R.skins(); if (still()) toast('Animacje są wyłączone w zakładce Wygląd.'); },
  face: () => skinV.face(),
  async skinApply(_, b) { if (!S.account) { toast('Najpierw zaloguj się kontem Microsoft.'); return; } b.disabled = true; b.textContent = 'Wysyłam skin…'; const ok = await applySkin(skin()); toast(ok ? 'Skin ustawiony. W grze zobaczysz go po ponownym wejściu.' : skinErr); R.skins(); },
  async avaUp() { const f = await pickFile('image/*'); if (!f) return; try { U.avatar = await shrink(f, 192, 'image/png'); saveU(); render(); avatars(); } catch (e) { toast(e.message); } },
  avaOff() { U.avatar = ''; saveU(); render(); avatars(); },
  look(t) { U.lookTab = t; rec = ''; saveU(); R.look(); },
  theme(id) { U.theme = structuredClone([...PRESETS, ...U.custom].find((t) => t.id === id)); touch(); },
  themeSave() { const own = U.custom.find((c) => c.id === U.theme.id); if (!own) { name('Zapisz motyw', '', 'Zapisz motyw', (v) => saveTheme(v)); return; } modal(`<h2>Zapisz motyw</h2><p class="mut">Pracujesz na motywie „${esc(own.name)}”.</p><div class="acts"><button class="btn primary" data-a="ok">Zapisz zmiany</button><button class="btn" data-a="themeNew">Zapisz jako nowy</button><button class="btn ghost" data-a="closeModal">Anuluj</button></div>`); pending = () => saveTheme(own.name, own.id); },
  themeNew: () => name('Zapisz motyw', '', 'Zapisz motyw', (v) => saveTheme(v)),
  themeDel(id) { const t = U.custom.find((c) => c.id === id); ask('Usunąć motyw?', `Motywu „${t.name}” nie da się przywrócić.`, 'Usuń motyw', () => { U.custom = U.custom.filter((c) => c !== t); if (U.theme.id === id) U.theme = structuredClone(PRESETS[0]); touch(); }); },
  async themeOut() { const t = U.theme, text = JSON.stringify({ bushTheme: 1, theme: t, background: t.scene === 'custom' ? bgs[t.bg] : undefined }, null, 1); if (B.saveFile) { if (await B.saveFile(`${t.name}.json`, text)) toast('Motyw zapisany do pliku'); return; } modal(`<h2>Eksport motywu</h2><textarea readonly id="tOut">${esc(text)}</textarea><div class="acts"><button class="btn primary" data-a="copyT">Kopiuj</button><button class="btn ghost" data-a="closeModal">Zamknij</button></div>`); },
  copyT: () => navigator.clipboard.writeText($('#tOut').value).then(() => toast('Skopiowano'), () => $('#tOut').select()),
  themeIn() { modal('<h2>Import motywu</h2><button class="btn primary" data-a="themeFile">Wybierz plik motywu</button><label><span>albo wklej treść pliku</span><textarea id="tIn"></textarea></label><div class="acts"><button class="btn" data-a="ok">Dodaj z tekstu</button><button class="btn ghost" data-a="closeModal">Anuluj</button></div>'); pending = () => importTheme($('#tIn').value); },
  async themeFile() { const f = await pickFile('.json,application/json'); if (f && importTheme(await readAs(f, 'readAsText')) !== false) closeModal(); },
  mode(m) { U.theme.mode = m; touch(); }, scene(s) { U.theme.scene = s; touch(); }, card(c) { U.theme.card = c; touch(); },
  async bgUp() { const f = await pickFile('image/*'); if (!f) return; try { const d = await shrink(f, 1920, 'image/jpeg'), id = uid(), used = new Set(U.custom.map((c) => c.bg)); for (const k in bgs) if (!used.has(k)) delete bgs[k]; bgs[id] = d; saveBgs(); U.theme.bg = id; U.theme.scene = 'custom'; touch(); } catch (e) { toast(e.message); } },
  navUp: (i) => moveNav(+i, navNext(+i, -1)), navDown: (i) => moveNav(+i, navNext(+i, 1)),
  navOpen(g) { U.navOpen = U.navOpen === g ? '' : g; saveU(); renderNav(true); const b = $(`#nav [data-a="navOpen:${g}"]`); if (b) { b.focus({ preventScroll: true }); const e = b.parentElement.lastElementChild; e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } },
  navHide(i) { U.nav[i].hidden = !U.nav[i].hidden; saveU(); renderNav(); R.look(); },
  navReset() { U.nav = structuredClone(DEFUI.nav); U.navGroup = true; saveU(); renderNav(); R.look(); },
  rec(k) { rec = rec === k ? '' : k; R.look(); },
  async dir() { const p = await B.pickFolder(); if (p) { await setS({ gameDir: p }); render(); loadVers(); } }
};
Object.assign(A, ProfileUI.actions, AddonUI.actions, AccountUI.actions, ExtraUI.actions, NewsUI.actions, FpsUI.actions, HelpUI.actions);
/* Sąsiad w tej samej kategorii, a bez kategorii po prostu następny na liście */
function navEditor() {
  const row = (n) => { const i = U.nav.indexOf(n), up = navNext(i, -1), dn = navNext(i, 1); return `<div class="li navrow ${n.hidden ? 'off' : ''}" draggable="true" data-i="${i}"><div class="g"><b>${TABS[n.id]}</b></div>${up >= 0 ? ib(`navUp:${i}`, 'up', 'Przesuń wyżej') : ''}${dn >= 0 && dn < U.nav.length ? ib(`navDown:${i}`, 'down', 'Przesuń niżej') : ''}${LOCKED.includes(n.id) ? '' : ib(`navHide:${i}`, n.hidden ? 'off' : 'eye', n.hidden ? 'Pokaż zakładkę' : 'Ukryj zakładkę')}</div>`; };
  return U.navGroup ? GROUPS.map((g) => `${g[3] ? `<h4 class="navh">${g[1]}</h4>` : ''}${U.nav.filter((n) => (g[3] || g).includes(n.id)).map(row).join('')}`).join('') : U.nav.map(row).join('');
}
function navNext(i, d) { if (!U.navGroup) return i + d; const g = groupOf(U.nav[i].id); for (let k = i + d; k >= 0 && k < U.nav.length; k += d) if (groupOf(U.nav[k].id) === g) return k; return -1; }
function moveNav(a, b) { if (U.navGroup && U.nav[b] && groupOf(U.nav[a].id) !== groupOf(U.nav[b].id)) return; if (b < 0 || b >= U.nav.length) return; const [x] = U.nav.splice(a, 1); U.nav.splice(b, 0, x); saveU(); renderNav(); R.look(); }
const C = { // przełączniki
  anim: (v) => { U.anim = v; touch(); }, fx: (v, k) => { U.theme.fx[k] = v; touch(); }, closeOnLaunch: (v) => setS({ closeOnLaunch: v }), autoBoost: (v) => setS({ autoBoost: v }), autoMods: (v) => setS({ autoMods: v }), background: (v) => setS({ background: v }),
  perf: (v) => { U.anim = !v; for (const k in FX) U.theme.fx[k] = !v; touch(); },
  navGroup(v) { U.navGroup = v; U.navOpen = U.navGroup && groupOf(tab)[3] ? groupOf(tab)[0] : ''; saveU(); renderNav(); R.look(); },
  ...ProfileUI.changes, ...AddonUI.changes, ...AccountUI.changes, ...ExtraUI.changes, ...FpsUI.changes
};
const split = (s) => { const i = s.indexOf(':'); return i < 0 ? [s, ''] : [s.slice(0, i), s.slice(i + 1)]; };

function bind() {
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (PS.pop && !e.target.closest('.popw')) { PS.pop = ''; $$('.pop').forEach((x) => x.remove()); $$('.tile.open').forEach((x) => x.classList.remove('open')); } if (b && !b.disabled) { const [f, x] = split(b.dataset.a); A[f](x, b); } else if (e.target.id === 'modal') closeModal(); });
  document.addEventListener('change', (e) => {
    const d = e.target.dataset, v = e.target.value; if (d.c) { const [f, x] = split(d.c); C[f](e.target.checked, x); }
    if (e.target.id === 'selProfile') selectProfile(v); ProfileUI.onChange(e); AddonUI.onChange(e); ExtraUI.onChange(e);
    if (d.r === 'scale') { U.scale = +v; touch(); moveInd(); } if (d.r === 'accent' || d.r === 'accent2') R.look();
  });
  document.addEventListener('input', (e) => { ProfileUI.onInput(e); AddonUI.onInput(e); ExtraUI.onInput(e);
    const k = e.target.dataset.r, v = e.target.value, n = $(`#v-${k}`); if (e.target.id === 'verQ') { vQ = v.trim().toLowerCase(); R.verList(); }
    if (!k) return; if (n) n.textContent = v + { dim: '%', intensity: '%', radius: ' px', speed: '×', scale: '%' }[k];
    if (['accent', 'accent2'].includes(k)) U.theme[k] = v; else if (['dim', 'intensity', 'radius'].includes(k)) U.theme[k] = +v; else if (k === 'speed') U.speed = +v; else return; saveU(); applyLook();
  });
  document.addEventListener('keydown', (e) => {
    const mod = ['Control', 'Shift', 'Alt', 'Meta'].includes(e.key), code = e.code.replace(/^(Key|Digit)/, ''), combo = [e.ctrlKey && 'Ctrl', e.altKey && 'Alt', e.shiftKey && 'Shift', code].filter(Boolean).join('+');
    if (rec) { e.preventDefault(); if (mod) return; const k = rec; rec = ''; if (e.key === 'Backspace' || e.key === 'Delete') U.keys[k] = ''; else if (e.key !== 'Escape') { if (!e.ctrlKey && !e.altKey && !/^F\d+$/.test(code)) { rec = k; toast('Skrót potrzebuje Ctrl, Alt albo klawisza F1–F12.'); return; } for (const o in U.keys) if (U.keys[o] === combo) U.keys[o] = ''; U.keys[k] = combo; } saveU(); R.look(); return; }
    if (e.key === 'Escape') { if (NT.open) { closeN(); return; } if (AC.pop) { AC.pop = ''; R.accounts(); return; } if (!$('#modal').hidden) closeModal(); else if (PS.pop) { PS.pop = ''; HUB[tab] ? R.instList() : R.profList(); } else if (!$('#install').hidden) A.hideInstall(); return; }
    if (!$('#modal').hidden) { if (e.key === 'Enter' && e.target.matches('input')) A.ok(); if (e.key === 'Tab') { const f = $$('button,input,select,textarea', $('#mbox')), i = f.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } } return; }
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role=button]')) { e.preventDefault(); e.target.click(); return; }
    if ($('#login').hidden && !mod) { const k = Object.keys(U.keys).find((x) => U.keys[x] === combo); if (k) { e.preventDefault(); if (k === 'play') play(); else if (k === 'folder') B.files.open(PS.active, ''); else if (k === 'update') { setTab('updates'); A.updCheck(); } else go(k); } }
  });
  AddonUI.bind();
  let from = -1; const ed = $('#p-look');
  ed.addEventListener('dragstart', (e) => { const r = e.target.closest('.navrow'); if (r) { from = +r.dataset.i; r.classList.add('dragging'); e.dataTransfer.effectAllowed = 'move'; } });
  ed.addEventListener('dragover', (e) => { const r = e.target.closest('.navrow'); if (r && from >= 0) { e.preventDefault(); $$('.over', ed).forEach((x) => x.classList.remove('over')); r.classList.add('over'); } });
  ed.addEventListener('drop', (e) => { const r = e.target.closest('.navrow'); if (r && from >= 0) { e.preventDefault(); moveNav(from, +r.dataset.i); } from = -1; });
  ed.addEventListener('dragend', () => { from = -1; $$('.dragging,.over', ed).forEach((x) => x.classList.remove('dragging', 'over')); });
  const sl = $('#p-skins'), lit = (v) => $('#skinLib').classList.toggle('drag', v);
  sl.addEventListener('dragover', (e) => { e.preventDefault(); lit(true); }); sl.addEventListener('dragleave', () => lit(false)); sl.addEventListener('drop', (e) => { e.preventDefault(); lit(false); [...e.dataTransfer.files].forEach(addSkin); });
  addEventListener('resize', moveInd); document.addEventListener('visibilitychange', runViews); calm.addEventListener('change', applyLook);
  B.on('job:progress', (d) => { if (J && J.lazy === true && !J.shown) { J.shown = true; $('#install').hidden = false; } progress(d); });
  B.on('tray:play', (id) => { if (inGame) return; if (PS.list.some((p) => p.id === id)) pick1(id); go('home'); A.play(); });
  B.on('launch:state', async (p) => { inGame = p.state === 'running' ? p.id : ''; if (!inGame && p.code) crashModal(p); hist = (await B.data.get('history')) || []; await refreshP(); render(); runViews(); });
}
async function loadVers() { const r = await B.versions(); vers = r.versions; installed = r.installed; PS.latest = r.latest; if (!r.ok) toast('Brak internetu, lista wersji może być nieaktualna.'); if (['play', 'home', 'versions'].includes(tab) || (tab === 'profiles' && PS.edit)) render(); }

(async function start() {
  const st = await B.getState(); S = st.settings; window.BUSH_HERO = st.hero; $('#appVersion').textContent = st.appVersion;
  const [u, sk, bg, h] = await Promise.all(['ui', 'skins', 'backgrounds', 'history'].map((k) => B.data.get(k)));
  U = { ...structuredClone(DEFUI), ...(u || {}) }; U.theme = cleanTheme(U.theme); U.custom = U.custom.map(cleanTheme); U.nav = U.nav.filter((n) => TABS[n.id]); DEFUI.nav.forEach((d, i) => { if (!U.nav.some((n) => n.id === d.id)) { const at = U.nav.findIndex((n) => n.id === (DEFUI.nav[i - 1] || {}).id); U.nav.splice(at + 1, 0, { ...d }); } }); U.dash = [...U.dash.filter((d) => WID[d.id]), ...DEFUI.dash.filter((d) => !U.dash.some((x) => x.id === d.id))]; U.keys = { ...DEFUI.keys, ...U.keys };
  const code = !S.lang || S.lang === 'auto' ? ((st.locale || 'pl').startsWith('pl') ? 'pl' : (st.langs || {})[st.locale.slice(0, 2)] ? st.locale.slice(0, 2) : 'en') : S.lang; EX.langs = Object.fromEntries(Object.entries(st.langs || {}).map(([k, v]) => [k, v._name])); I18N.load(code, code === 'pl' ? null : (st.langs || {})[code]);
  await refreshP(); await AccountUI.start(); await ExtraUI.start(); FpsUI.start(); pick1(PS.def); PS.sys = await B.sys();
  skins = sk || []; bgs = bg || {}; hist = h || []; U.stats.opens++; saveU(); setInterval(() => { if (!document.hidden) { U.stats.minutes++; saveU(); } }, 6e4);
  standV = new Skins.View($('#stand'), { zoom: 0.78, control: false }); skinV = new Skins.View($('#v3d'), { zoom: 0.8 });
  applyLook(); bind(); tab = visible().includes(U.tab) ? U.tab : 'home'; U.navOpen = U.navGroup && groupOf(tab)[3] ? groupOf(tab)[0] : U.navOpen; renderNav(); renderMe();
  showLogin(!S.account); go(tab, true); if (!S.account) document.body.classList.remove('inner'); useSkin(U.skin, true);
  B.news().then((n) => { news = n; if (['news', 'home'].includes(tab)) render(); }); loadVers();
})();
