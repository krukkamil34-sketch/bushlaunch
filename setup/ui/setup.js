const B = window.setup, $ = (s, r = document) => r.querySelector(s), esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`), gb = (n) => (n >= 1e9 ? `${(n / 1e9).toLocaleString(LG, { maximumFractionDigits: 1 })} GB` : `${Math.ceil(n / 1e6)} MB`);
let LG = 'pl', I = null, S = { scr: '', opts: {}, dir: '', free: 0, dirErr: '', kind: 'install', groups: new Set(), p: 0 };
const t = (k, ...a) => (STR[LG][k] || k).replace(/\{(\d)\}/g, (_, i) => a[i]);
const TICK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>', box = (id, on, label, sub = '') => `<label class="ck"><input type="checkbox" id="${id}" ${on ? 'checked' : ''}><i>${TICK}</i><span>${label}${sub ? `<small>${sub}</small>` : ''}</span></label>`;
const req = (ok, s) => `<li class="${ok ? '' : 'no'}">${ok ? TICK : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg>'}${s}</li>`;
const why = (e) => (e.code === 'SPACE' ? (e.need ? t('e_SPACE', gb(e.need), gb(e.free)) : t('e_SPACE0')) : t(STR[LG][`e_${e.code}`] ? `e_${e.code}` : 'e_UNKNOWN'));

const VIEW = {
  welcome() {
    const o = I.old, need = I.size + (50 << 20), c = o ? o.cmp : 1, main = !o ? 'install' : !o.whole || c === 0 ? 'repair' : c > 0 ? 'update' : 'older';
    return `<h1>BUSH<br>CLIENT</h1><p class="ver">${t('ver', esc(I.version))}</p><p class="lead">${!o ? t('hello') : !o.whole ? t('oldB') : c > 0 ? t('oldU', esc(o.version), esc(I.version)) : c === 0 ? t('oldR') : t('oldD', esc(o.version), esc(I.version))}</p>
      <div class="acts"><button class="go" id="start" ${I.sys.ok ? '' : 'disabled'}>${t(main)}</button><button class="btn" id="opts" ${I.sys.ok ? '' : 'disabled'}>${t('custom')}</button></div>${I.sys.ok ? '' : `<p class="bad" role="alert">${t('reqBad')}</p>`}
      <ul class="req">${req(I.sys.ok, t('reqW'))}${req(I.sys.ramOk, t('reqR'))}${req(!!o || S.free >= need, t('reqS', gb(need)))}</ul>`;
  },
  options() {
    return `<h2>${t('optT')}</h2><label class="fld" for="dir">${t('dir')}</label><div class="pick"><input id="dir" value="${esc(S.dir)}" spellcheck="false" autocomplete="off"><button class="btn" id="browse">${t('browse')}</button></div><div class="under"><p id="dirMsg" role="status"></p><button class="lnk" id="reset">${t('reset')}</button></div>
      <div class="cks">${['desktop', 'menu', 'launch', 'autoUpdate'].map((k) => box(`o_${k}`, S.opts[k], t(`o_${k}`))).join('')}</div><div class="acts"><button class="go" id="start">${t(I.old && I.old.whole && I.old.cmp > 0 ? 'update' : I.old && (!I.old.whole || I.old.cmp === 0) ? 'repair' : 'install')}</button><button class="btn" id="back">${t('back')}</button></div>`;
  },
  work() { return `<h2>${t({ install: 'doing', update: 'doingU', repair: 'doingR', uninstall: 'doingX' }[S.kind])}</h2><p class="pct"><span id="pct">0</span>%</p><div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" id="bar"><i></i></div><p class="stage" id="stage">${t(S.kind === 'uninstall' ? 's_closing' : 's_prepare')}</p><p class="file" id="file"></p><p class="left" id="left"></p><div class="acts">${S.kind === 'uninstall' ? '' : `<button class="btn" id="stop">${t('cancel')}</button>`}</div>`; },
  done() { const r = S.res, u = S.kind; return `<div class="okm">${TICK}</div><h2 class="big">${t({ install: 'done', update: 'doneU', repair: 'doneR' }[u])}</h2><p class="lead">${u === 'repair' ? t('donePR', r.changed) : t(u === 'update' ? 'donePU' : 'doneP', esc(I.version))}</p>${r.warn.map((w) => `<p class="warn">${t(`w_${w}`)}</p>`).join('')}<div class="cks">${box('run', S.opts.launch, t('run'))}</div><div class="acts"><button class="go" id="finish">${t('finish')}</button></div>`; },
  fail() { return `<h2>${t(S.kind === 'uninstall' ? 'errX' : 'errT')}</h2><p class="lead" role="alert">${why(S.err)}</p>${S.kind === 'uninstall' ? '' : `<p class="note">${t('safe')}</p>`}<div class="acts"><button class="go" id="retry">${t('retry')}</button><button class="btn" id="log">${t('log')}</button></div>`; },
  remove() { return `<h2>${t('unT')}</h2><p class="lead sm">${t('un')}</p><div class="cks two">${['settings', 'cache', 'data', 'worlds'].map((k) => box(`u_${k}`, S.groups.has(k), t(`u_${k}`), t(`u_${k}D`))).join('')}</div><p class="note" id="keep">${S.groups.size ? '' : t('unK')}</p><div class="acts"><button class="go red" id="un">${t('unB')}</button><button class="btn" id="quit">${t('cancel')}</button></div>`; },
  sure() { const g = [...S.groups]; return `<h2>${t('sureT')}</h2><ul class="list">${g.map((k) => `<li><b>${t(`u_${k}`)}</b><small>${t(`u_${k}D`)}</small></li>`).join('')}</ul>${g.some((k) => k !== 'worlds') ? `<p class="bad">${t('sureN')}</p>` : ''}${g.includes('worlds') ? `<p class="bad">${t('sureW')}</p>` : ''}<div class="cks">${box('agree', false, t('sureC'))}</div><div class="acts"><button class="go red" id="really" disabled>${t('sureB')}</button><button class="btn" id="back">${t('back')}</button></div>`; },
  gone() { const kept = S.groups.size < 4; return `<h2 class="big">${t('unDone')}</h2><p class="lead">${t('unDoneP')}</p>${kept ? `<p class="note">${t('unKept')}<br><code>${esc(I.data)}</code></p>` : ''}${S.res.bad.length ? `<p class="warn">${t('unBad')}<br><code>${S.res.bad.map(esc).join('<br>')}</code></p>` : ''}<div class="acts"><button class="go" id="finish">${t('finish')}</button></div>`; }
};
function show(n) {
  const v = $('#view'), put = () => { S.scr = n; v.innerHTML = `<div class="scr s-${n}">${VIEW[n]()}</div>`; const f = $('.go:not([disabled])', v); if (f) f.focus({ preventScroll: true, focusVisible: false }); if (n === 'options') probe(); }; $('#dlg').hidden = true;
  const o = v.firstElementChild; if (!o || matchMedia('(prefers-reduced-motion: reduce)').matches) return put(); o.classList.add('out'); o.inert = true; S.scr = n; setTimeout(put, 170);
}
let probeN = 0; async function probe() { const me = ++probeN, m = $('#dirMsg'); if (!m) return; m.className = ''; m.textContent = t('checking'); const r = await B.check(S.dir); if (me !== probeN || !$('#dirMsg')) return; S.dirErr = r.ok ? '' : why(r); if (r.ok) S.free = r.free; m.className = r.ok ? '' : 'bad'; m.textContent = r.ok ? t('need', gb(I.size + (50 << 20)), gb(r.free)) : S.dirErr; $('#start').disabled = !r.ok; if (r.ok && r.dir !== S.dir && document.activeElement !== $('#dir')) { S.dir = r.dir; $('#dir').value = r.dir; } }

const SPAN = { prepare: [0, 0.1], folders: [0.1, 0.11], files: [0.11, 0.88], parts: [0.11, 0.88], swap: [0.88, 0.95], links: [0.95, 0.97], config: [0.97, 0.99], finish: [0.99, 1], closing: [0, 0.05] };
function progress(d) {
  if (S.scr !== 'work') return; const un = S.kind === 'uninstall', r = SPAN[d.stage] || [0, 1], p = un ? d.at : r[0] + (r[1] - r[0]) * (d.at || 0); S.p = Math.max(S.p, p); const n = Math.round(S.p * 100); Isle.set(un ? 1 - S.p : S.p);
  if (!$('#pct')) return; $('#pct').textContent = n; $('#bar').setAttribute('aria-valuenow', n); $('#bar i').style.transform = `scaleX(${S.p})`; $('#stage').textContent = t(un && d.stage === 'finish' ? 's_unlink' : `s_${d.stage}`); $('#file').textContent = d.file || ''; $('#left').textContent = d.left ? t('left', d.left) : ''; const s = $('#stop'); if (s) s.disabled = ['swap', 'links', 'config', 'finish'].includes(d.stage) && d.at > 0 || ['links', 'config', 'finish'].includes(d.stage);
}
async function work() {
  const o = I.old; S.kind = I.mode === 'uninstall' ? 'uninstall' : !o ? 'install' : !o.whole || o.cmp === 0 ? 'repair' : 'update'; S.p = 0; Isle.set(S.kind === 'uninstall' ? 1 : 0, false); show('work'); const t0 = Date.now();
  const r = S.kind === 'uninstall' ? await B.uninstall({ groups: [...S.groups] }) : await B.install({ dir: S.dir, opts: S.opts }); await new Promise((f) => setTimeout(f, Math.max(500, 1900 - (Date.now() - t0))));
  if (!r.ok) { if (r.code === 'CANCEL') { Isle.set(1); I = { ...I, ...(await B.info()) }; show(I.mode === 'uninstall' ? 'remove' : 'welcome'); return; } S.err = r; Isle.set(S.kind === 'uninstall' ? 1 : 0.35); show('fail'); return; }
  S.res = r; if (S.kind === 'uninstall') { Isle.set(0); show('gone'); return; } Isle.set(1); if (I.mode === 'update') { $('#stage').textContent = t('wait'); setTimeout(() => B.finish(true), 900); return; } setTimeout(() => { Isle.burst(); show('done'); }, 500);
}
function dialog(html) { const d = $('#dlg'); d.innerHTML = `<div class="box" role="alertdialog" aria-modal="true">${html}</div>`; d.hidden = false; $('button', d).focus(); }
B.on('progress', progress);
B.on('busy', (on) => { if (!on) { $('#dlg').hidden = true; return; } dialog(`<h2>${t('busyT')}</h2><p>${t('busy')}</p><div class="acts"><button class="go" id="kill">${t('busyB')}</button><button class="btn" id="yes">${t('cancel')}</button></div>`); });
B.on('ask', () => { const s = $('#stop'); dialog(S.kind === 'uninstall' || (s && s.disabled) ? `<p>${t('late')}</p><div class="acts"><button class="go" id="no">${t('no')}</button></div>` : `<h2>${t('askT')}</h2><p>${t('ask')}</p><div class="acts"><button class="go" id="no">${t('no')}</button><button class="btn" id="yes">${t('yes')}</button></div>`); });

document.addEventListener('click', async (e) => {
  const b = e.target.closest('button'); if (!b || b.disabled) return; const A = {
    min: () => B.min(), close: () => B.close(), start: () => work(), opts: () => show('options'), back: () => show(I.mode === 'uninstall' ? 'remove' : 'welcome'), log: () => B.log(), quit: () => B.close(), stop: () => B.close(), no: () => { $('#dlg').hidden = true; }, yes: () => { $('#dlg').hidden = true; B.cancel(); }, kill: () => { b.disabled = true; B.closeLauncher(); setTimeout(() => { b.disabled = false; }, 4000); },
    browse: async () => { const r = await B.browse(S.dir); if (r.ok && r.dir) { S.dir = r.dir; $('#dir').value = r.dir; probe(); } }, reset: () => { S.dir = I.def; $('#dir').value = S.dir; probe(); }, retry: () => { Isle.set(1); show(I.mode === 'uninstall' ? 'remove' : ['ACCESS', 'SPACE', 'FOLDER', 'NOTEMPTY'].includes(S.err.code) ? 'options' : 'welcome'); },
    un: () => (S.groups.size ? show('sure') : work()), really: () => work(), finish: () => { b.disabled = true; B.finish(I.mode !== 'uninstall' && S.opts.launch); }
  }; if (A[b.id]) A[b.id]();
});
document.addEventListener('change', (e) => { const { id, checked } = e.target; if (id === 'agree') $('#really').disabled = !checked; if (id === 'run') S.opts.launch = checked; if (id.startsWith('o_')) S.opts[id.slice(2)] = checked; if (id.startsWith('u_')) { S.groups[checked ? 'add' : 'delete'](id.slice(2)); $('#keep').textContent = S.groups.size ? '' : t('unK'); } if (id === 'dir') { S.dir = e.target.value.trim(); probe(); } });
let typing; document.addEventListener('input', (e) => { if (e.target.id === 'dir') { S.dir = e.target.value.trim(); $('#start').disabled = true; clearTimeout(typing); typing = setTimeout(probe, 350); } });
document.addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; if (!$('#dlg').hidden) { const n = $('#no'); if (n) n.click(); } else if (['options', 'sure'].includes(S.scr)) $('#back').click(); });

(async () => {
  I = await B.info(); LG = (I.lang || navigator.language || 'pl').startsWith('pl') ? 'pl' : 'en'; document.documentElement.lang = LG; for (const k of ['min', 'close']) { $(`#${k}`).setAttribute('aria-label', t(k)); $(`#${k}`).title = t(k); }
  if (!I.ok) { S.err = I; S.kind = 'install'; I = { mode: 'install', old: null, sys: { ok: true }, opts: {}, size: 0, version: '' }; show('fail'); return; }
  if (I.mode === 'uninstall') { show('remove'); return; } S.dir = I.dir; S.opts = { ...I.opts }; S.free = I.sys.free; if (I.mode === 'update' && I.old) work(); else { I.mode = 'install'; show('welcome'); }
})();
