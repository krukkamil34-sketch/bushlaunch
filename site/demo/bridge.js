/* Pokaz na stronie: wchodzi od razu na przykładowe konto i słucha zakładek oraz motywów ze strony */
(() => {
  const up = (m) => parent !== window && parent.postMessage(m, '*'); let ready = false; const wait = [];
  const run = (m) => { if (m.theme) { const t = PRESETS.find((p) => p.id === m.theme); if (t) { U.theme = cleanTheme(t); applyLook(); } } if (m.tab && m.tab in TABS) { if (m.tab === 'mods') A.hcSub('mods|find'); else go(m.tab); } };
  addEventListener('message', (e) => { if (e.source !== parent || !e.data || typeof e.data !== 'object') return; ready ? run(e.data) : wait.push(e.data); });
  const t = setInterval(() => { if (typeof U === 'undefined' || !U) return; if (!$('#login').hidden && !$('#loginGo').hidden) { A.login(); return; } if ($('#login').hidden && S.account) { clearInterval(t); setTimeout(() => { ready = true; wait.forEach(run); up({ demo: 'ready' }); }, 500); } }, 300);
})();
