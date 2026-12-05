const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

const P = {
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/><path d="m3 17.5 9 5 9-5" opacity=".5"/>',
  puzzle: '<path d="M19.439 7.85c-.049.322.059.648.289.878l1.568 1.568c.47.47.706 1.087.706 1.704s-.235 1.233-.706 1.704l-1.611 1.611a.98.98 0 0 1-.837.276c-.47-.07-.802-.48-.968-.925a2.501 2.501 0 1 0-3.214 3.214c.446.166.855.497.925.968a.979.979 0 0 1-.276.837l-1.61 1.61a2.404 2.404 0 0 1-1.705.707 2.402 2.402 0 0 1-1.704-.706l-1.568-1.568a1.026 1.026 0 0 0-.877-.29c-.493.074-.84.504-1.02.968a2.5 2.5 0 1 1-3.237-3.237c.464-.18.894-.527.967-1.02a1.026 1.026 0 0 0-.289-.877l-1.568-1.568A2.402 2.402 0 0 1 1.998 12c0-.617.236-1.234.706-1.704L4.23 8.77c.24-.24.581-.353.917-.303.515.077.877.528 1.073 1.01a2.5 2.5 0 1 0 3.259-3.259c-.482-.196-.933-.558-1.01-1.073-.05-.336.062-.676.303-.917l1.525-1.525A2.402 2.402 0 0 1 12 1.998c.617 0 1.234.236 1.704.706l1.568 1.568c.23.23.556.338.877.29.493-.074.84-.504 1.02-.968a2.5 2.5 0 1 1 3.236 3.236c-.464.18-.894.527-.967 1.02Z"/>',
  news: '<path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2"/><path d="M18 14h-8"/><path d="M15 18h-5"/><path d="M10 6h8v4h-8V6Z"/>',
  gear: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  cpu: '<rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M15 2v2M15 20v2M2 15h2M2 9h2M20 15h2M20 9h2M9 2v2M9 20v2"/>',
  chev: '<path d="m6 9 6 6 6-6"/>'
};
const svg = (n) => n === 'play'
  ? '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 3l14 9-14 9z"/></svg>'
  : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${P[n]}</svg>`;

const STEVE = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 8 8' shape-rendering='crispEdges'><rect width='8' height='8' fill='%23c69a7b'/><rect width='8' height='2' fill='%234a3322'/><rect y='2' width='1' height='1' fill='%234a3322'/><rect x='7' y='2' width='1' height='1' fill='%234a3322'/><rect x='1' y='4' width='2' height='1' fill='%23fff'/><rect x='5' y='4' width='2' height='1' fill='%23fff'/><rect x='2' y='4' width='1' height='1' fill='%234a3fa0'/><rect x='5' y='4' width='1' height='1' fill='%234a3fa0'/><rect x='3' y='5' width='2' height='1' fill='%237a4a35'/><rect x='2' y='6' width='4' height='1' fill='%235a3322'/></svg>";
const head = (name, size = 64) => `https://mc-heads.net/avatar/${encodeURIComponent(name)}/${size}`;
const TYPE = { release: 'Release', snapshot: 'Snapshot', old_beta: 'Beta', old_alpha: 'Alpha' };

let S, C, news = [], all = [], installed = [];
let vFilter = 'release', vQuery = '';
let launching = false;
const RAMS = [2, 4, 6, 8, 12, 16];

function img(el, src) { el.onerror = () => { el.onerror = null; el.src = STEVE; }; el.src = src; }
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => (t.hidden = true), 4500); }
function relTime(ts) {
  if (!ts) return 'jeszcze nie grano';
  const m = Math.floor((Date.now() - ts) / 60000);
  if (m < 2) return 'przed chwilą';
  if (m < 60) return `${m} min temu`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} godz. temu`;
  const d = Math.floor(h / 24);
  return d === 1 ? 'wczoraj' : `${d} dni temu`;
}
const save = (patch) => bush.setSettings(patch).then((s) => { S = { ...S, ...s }; });

/* ---------- render ---------- */
function renderRecent() {
  const box = $('#recentList');
  box.innerHTML = '';
  if (!S.recent.length) { box.innerHTML = '<div class="r-empty">Brak historii</div>'; return; }
  S.recent.forEach((r) => {
    const b = document.createElement('button');
    b.className = 'r-item' + (r.id === S.version ? ' sel' : '');
    b.innerHTML = `<span class="sq"></span><span>${r.id}</span><span class="rt">${TYPE[r.type] || 'Release'}</span>`;
    b.onclick = () => setVersion(r.id);
    box.appendChild(b);
  });
}
function renderAccount() {
  const a = S.account;
  $('#accName').textContent = a ? a.name : 'Zaloguj się';
  $('#accSub').innerHTML = a ? '<span class="mslogo"><i></i><i></i><i></i><i></i></span>Microsoft' : 'Konto Microsoft';
  img($('#accAvatar'), a ? head(a.name) : STEVE);
  $('#setAcc').textContent = a ? `${a.name} (Microsoft)` : 'Niezalogowano';
}
function renderDock() {
  $('#verLabel').textContent = S.version;
  $('#ramLabel').textContent = `${S.ram} GB`;
  renderRecent();
}
function renderHero() { $('#lastPlayed').textContent = `Ostatnio grane: ${relTime(S.lastPlayed)} · Survival`; }
function renderFriends() {
  const f = C.friends || [];
  const box = $('#friendAvatars');
  box.innerHTML = '';
  f.slice(0, 3).forEach((n) => { const i = document.createElement('img'); i.alt = n; img(i, head(n, 32)); box.appendChild(i); });
  const n = f.length;
  $('#friendCount').textContent = `${n} ${n === 1 ? 'znajomy' : 'znajomych'}`;
}
function renderNet() {
  const on = navigator.onLine;
  $('#netDot').classList.toggle('off', !on);
  $('#netText').textContent = on ? 'online' : 'offline';
}
function renderSettings() {
  $('#ramRange').value = S.ram; $('#ramVal').textContent = `${S.ram} GB`;
  $('#closeOnLaunch').checked = !!S.closeOnLaunch;
  $('#javaVal').textContent = S.javaPath || 'Automatyczna (pobierana przez launcher)';
  $('#dirVal').textContent = S.gameDir;
}
function renderMini() {
  [0, 1].forEach((i) => {
    const n = news[i] || {};
    $(`#m${i + 1}Tag`).textContent = n.tag || '';
    $(`#m${i + 1}Title`).textContent = n.title || '';
  });
}
function renderNews() {
  $('#newsGrid').innerHTML = news.map((n) => `<div class="ncard"><div class="mini-tag mono">${n.tag || ''}</div><h4></h4><p></p><small>${n.date || ''}</small></div>`).join('');
  $$('#newsGrid .ncard').forEach((c, i) => { $('h4', c).textContent = news[i].title; $('p', c).textContent = news[i].body || ''; });
}

/* ---------- wersje ---------- */
function setVersion(id) { S.version = id; save({ version: id }); renderDock(); renderVersions(); $('#verMenu').hidden = true; }
function renderVersions() {
  const rows = all.filter((v) => v.type === vFilter && v.id.toLowerCase().includes(vQuery)).slice(0, 300);
  const list = $('#vList');
  if (!rows.length) { list.innerHTML = '<div class="empty">Brak wersji do wyświetlenia</div>'; return; }
  list.innerHTML = '';
  rows.forEach((v) => {
    const d = document.createElement('div');
    d.className = 'vrow' + (v.id === S.version ? ' sel' : '');
    d.innerHTML = `<span class="vid"></span><span class="vtype mono">${v.type}</span><span class="vdate">${(v.releaseTime || '').slice(0, 10)}</span>${installed.includes(v.id) ? '<span class="vtag">ZAINSTALOWANA</span>' : ''}<button class="btn">${v.id === S.version ? 'Wybrana' : 'Wybierz'}</button>`;
    $('.vid', d).textContent = v.id;
    $('.btn', d).onclick = () => setVersion(v.id);
    list.appendChild(d);
  });
}
function buildMenu() {
  const m = $('#verMenu');
  m.innerHTML = '<div class="dh">OSTATNIE</div>';
  const add = (id, t) => { const b = document.createElement('button'); b.className = id === S.version ? 'sel' : ''; b.innerHTML = `<span>${id}</span><small>${t}</small>`; b.onclick = () => setVersion(id); m.appendChild(b); };
  S.recent.forEach((r) => add(r.id, TYPE[r.type] || 'Release'));
  m.insertAdjacentHTML('beforeend', '<div class="dh">RELEASE</div>');
  all.filter((v) => v.type === 'release').slice(0, 40).forEach((v) => add(v.id, 'Release'));
  const more = document.createElement('button');
  more.innerHTML = '<span>Wszystkie wersje…</span>';
  more.onclick = () => { m.hidden = true; go('versions'); };
  m.appendChild(more);
}
async function loadVersions() {
  const r = await bush.versions();
  all = r.versions; installed = r.installed;
  if (!r.ok) toast('Brak internetu – pokazuję tylko zainstalowane wersje.');
  renderVersions();
}

/* ---------- nawigacja ---------- */
function moveInd() {
  const a = $('.nav-item.active');
  if (a) $('#navInd').style.transform = `translateY(${a.offsetTop}px)`;
}
async function go(page) {
  $$('.nav-item').forEach((b) => b.classList.toggle('active', b.dataset.page === page));
  moveInd();
  $$('.page').forEach((p) => p.classList.toggle('active', p.id === `page-${page}`));
  if (page === 'mods') {
    const f = await bush.mods();
    $('#modList').innerHTML = f.length ? f.map((x) => `<div class="vrow"><span class="vid" style="width:auto"></span></div>`).join('') : '<div class="empty">Folder mods jest pusty</div>';
    $$('#modList .vid').forEach((e, i) => (e.textContent = f[i]));
  }
  if (page === 'settings') renderSettings();
  if (page === 'versions') renderVersions();
}

/* ---------- gra ---------- */
function setProgress(label, pct) {
  $('#pLabel').textContent = label;
  $('#pPct').textContent = pct ? `${pct}%` : '';
  $('#pFill').style.width = `${pct || 0}%`;
}
function setBusy(b, text) {
  launching = b;
  $('#playBtn').disabled = b;
  $('#playText').textContent = text || (b ? 'START…' : 'GRAJ');
}
async function play() {
  if (launching) return;
  if (!S.account) { openModal(); return; }
  setBusy(true);
  setProgress('SPRAWDZANIE PLIKÓW', 0);
  const r = await bush.launch(S.version);
  if (!r.ok) { setBusy(false); setProgress('BŁĄD', 0); toast(r.error); }
}

/* ---------- konto ---------- */
function openModal() {
  const a = S.account;
  $('#mErr').textContent = '';
  $('#mAccount').hidden = !a; $('#mLogin').hidden = !!a;
  if (a) $('#mAccText').textContent = `Zalogowano jako ${a.name} (Microsoft).`;
  $('#modal').hidden = false;
}
async function afterLogin(r) {
  if (!r.ok) { $('#mErr').textContent = r.error; return; }
  S.account = r.account; renderAccount(); $('#modal').hidden = true;
}

/* ---------- init ---------- */
async function init() {
  $$('[data-icon]').forEach((e) => (e.innerHTML = svg(e.dataset.icon)));
  const st = await bush.getState();
  S = st.settings; C = st.config;
  $('#appVersion').textContent = `v${st.appVersion}`;

  $('#wMin').onclick = () => bush.win.min();
  $('#wMax').onclick = () => bush.win.max();
  $('#wClose').onclick = () => bush.win.close();
  $$('.nav-item').forEach((b) => (b.onclick = () => go(b.dataset.page)));

  $('#verChip').onclick = (e) => { e.stopPropagation(); const m = $('#verMenu'); if (m.hidden) buildMenu(); m.hidden = !m.hidden; $('#verChip .chev').style.transform = m.hidden ? '' : 'rotate(180deg)'; };
  document.addEventListener('click', () => { $('#verMenu').hidden = true; $('#verChip .chev').style.transform = ''; });
  $('#ramChip').onclick = () => { const i = RAMS.indexOf(S.ram); const n = RAMS[(i + 1) % RAMS.length]; S.ram = n; save({ ram: n }); renderDock(); };
  $('#playBtn').onclick = play;

  $('#vTabs').onclick = (e) => { const t = e.target.closest('.tab'); if (!t) return; vFilter = t.dataset.t; $$('.tab').forEach((x) => x.classList.toggle('active', x === t)); renderVersions(); };
  $('#vSearch').oninput = (e) => { vQuery = e.target.value.trim().toLowerCase(); renderVersions(); };
  $('#openMods').onclick = () => bush.openFolder('mods');

  $('#ramRange').oninput = (e) => { S.ram = +e.target.value; $('#ramVal').textContent = `${S.ram} GB`; renderDock(); };
  $('#ramRange').onchange = () => save({ ram: S.ram });
  $('#closeOnLaunch').onchange = (e) => save({ closeOnLaunch: e.target.checked });
  $('#javaPick').onclick = async () => { const p = await bush.pickJava(); if (p) { await save({ javaPath: p }); renderSettings(); } };
  $('#javaAuto').onclick = async () => { await save({ javaPath: '' }); renderSettings(); };
  $('#dirPick').onclick = async () => { const p = await bush.pickFolder(); if (p) { await save({ gameDir: p }); renderSettings(); loadVersions(); } };
  $('#dirOpen').onclick = () => bush.openFolder('game');
  $('#setAccBtn').onclick = openModal;

  $('#accountBtn').onclick = openModal;
  $('#mClose').onclick = () => ($('#modal').hidden = true);
  $('#mMs').onclick = async () => { $('#mErr').textContent = ''; $('#mMs').disabled = true; afterLogin(await bush.loginMicrosoft()); $('#mMs').disabled = false; };
  $('#mLogout').onclick = async () => { await bush.logout(); S.account = null; renderAccount(); $('#modal').hidden = true; };

  bush.on('launch:progress', (p) => setProgress(p.label, p.percent));
  bush.on('launch:state', (p) => {
    if (p.state === 'running') setBusy(true, 'W GRZE');
    else { setBusy(false); setProgress('GOTOWY DO STARTU', 0); if (p.settings) S = { ...S, ...p.settings }; renderDock(); renderHero(); }
  });
  bush.on('launch:log', (l) => console.log(l));
  window.addEventListener('online', renderNet); window.addEventListener('offline', renderNet);

  moveInd(); window.addEventListener('resize', moveInd);
  renderAccount(); renderDock(); renderHero(); renderFriends(); renderNet(); renderSettings();
  news = await bush.news(); renderMini(); renderNews();
  loadVersions();
}
init();
