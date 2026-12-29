/* Skiny: wbudowane wzory, miniatury 2D i podgląd 3D (skinview3d). */
const Skins = (() => {
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('Nie udało się odczytać tego pliku.')); i.src = src; });

  /* Oryginalne skiny startowe, malowane kodem */
  function paint(p) {
    const c = canvas(64, 64), g = c.getContext('2d');
    let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const box = (x, y, w, h, col, n = 0.09) => { const m = Scene.mix; for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) { const k = (rnd() - 0.5) * n * 2; g.fillStyle = m(col, k < 0 ? '#000000' : '#ffffff', Math.abs(k)); g.fillRect(x + i, y + j, 1, 1); } };
    const dot = (x, y, col, w = 1, h = 1) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    const arm = p.slim ? 3 : 4;
    // głowa
    box(8, 0, 8, 8, p.hair); box(16, 0, 8, 8, p.skin); box(0, 8, 32, 8, p.skin, 0.04);
    box(0, 8, 8, 5, p.hair); box(16, 8, 16, 6, p.hair); box(8, 8, 8, 2, p.hair); box(24, 8, 8, 8, p.hair);
    dot(8, 10, p.hair); dot(15, 10, p.hair);
    dot(9, 12, '#ffffff'); dot(10, 12, p.eye); dot(13, 12, p.eye); dot(14, 12, '#ffffff');
    dot(11, 14, Scene.mix(p.skin, '#7a2f22', 0.45), 2, 1);
    // tułów
    box(16, 16, 24, 16, p.top); box(20, 20, 8, 12, p.top); dot(23, 20, p.trim, 2, 12); box(16, 30, 24, 2, p.belt);
    dot(20, 24, p.trim, 1, 2); dot(27, 24, p.trim, 1, 2);
    // ręce i nogi
    for (const [x, y] of [[40, 16], [32, 48]]) { box(x, y, 8 + arm * 2, 16, p.top); box(x + 4, y, arm, 4, p.top); box(x + 4 + arm, y, arm, 4, p.skin); box(x, y + 13, 8 + arm * 2, 3, p.skin, 0.04); box(x, y + 11, 8 + arm * 2, 1, p.trim); }
    for (const [x, y] of [[0, 16], [16, 48]]) { box(x, y, 16, 16, p.legs); box(x, y + 13, 16, 3, p.boots); box(x + 8, y, 4, 4, p.boots); }
    // kaptur / hełm na drugiej warstwie
    if (p.hood) { box(40, 0, 8, 8, p.hood); box(32, 8, 8, 8, p.hood); box(48, 8, 16, 8, p.hood); box(40, 8, 8, 2, p.hood); box(40, 10, 1, 5, p.hood); box(47, 10, 1, 5, p.hood); }
    if (p.lamp) { box(40, 0, 8, 8, p.lamp); box(32, 8, 32, 3, p.lamp); dot(43, 8, '#fffbe0', 2, 2); }
    return c.toDataURL();
  }
  const BUILTIN = () => [
    { id: 'b-bush', name: 'Krzak', model: 'default', png: paint({ skin: '#c98f6b', hair: '#3a2a1e', eye: '#1f7a4c', top: '#1f5c3d', trim: '#19f28d', belt: '#2b2118', legs: '#2c3a44', boots: '#1a1f24', hood: '#174a31' }) },
    { id: 'b-gornik', name: 'Górnik', model: 'default', png: paint({ skin: '#b57a55', hair: '#1e1713', eye: '#3a6fb0', top: '#4b5b6b', trim: '#e8a33a', belt: '#3a2a1c', legs: '#39445a', boots: '#2a211b', lamp: '#e8a33a' }) },
    { id: 'b-wisnia', name: 'Wiśnia', model: 'slim', png: paint({ slim: true, skin: '#e8b798', hair: '#7c3150', eye: '#6b3fa0', top: '#f0a0c4', trim: '#fff2f7', belt: '#a14a72', legs: '#5d4a73', boots: '#3c2f4d' }) },
    { id: 'b-nether', name: 'Strażnik Netheru', model: 'default', png: paint({ skin: '#8b5a46', hair: '#2a0d0c', eye: '#ff9d2e', top: '#5b1a18', trim: '#ff8a2b', belt: '#1c0b0b', legs: '#2e1413', boots: '#1a0909', hood: '#3d1110' }) }
  ].map((s) => ({ ...s, builtin: true, fav: false }));

  /* Sprawdza PNG i rozpoznaje model po przezroczystym pikselu ręki */
  async function read(dataUrl) {
    const i = await load(dataUrl);
    if (i.width !== 64 || (i.height !== 64 && i.height !== 32)) throw new Error(`Skin musi mieć 64×64 albo 64×32 piksele. Ten plik ma ${i.width}×${i.height}.`);
    const c = canvas(64, i.height), g = c.getContext('2d'); g.drawImage(i, 0, 0);
    const slim = i.height === 64 && g.getImageData(54, 24, 1, 1).data[3] === 0;
    return { png: c.toDataURL(), model: slim ? 'slim' : 'default' };
  }

  const memo = new Map();
  async function draw(skin, kind) {
    const key = kind + skin.model + skin.png;
    if (memo.has(key)) return memo.get(key);
    const i = await load(skin.png), old = i.height === 32, a = skin.model === 'slim' ? 3 : 4;
    const c = kind === 'head' ? canvas(8, 8) : canvas(16, 32), g = c.getContext('2d');
    const put = (sx, sy, w, h, x, y) => g.drawImage(i, sx, sy, w, h, x, y, w, h);
    if (kind === 'head') { put(8, 8, 8, 8, 0, 0); put(40, 8, 8, 8, 0, 0); } else {
      put(8, 8, 8, 8, 4, 0); put(20, 20, 8, 12, 4, 8); put(44, 20, a, 12, 4 - a, 8); put(4, 20, 4, 12, 4, 20);
      if (old) { put(44, 20, a, 12, 12, 8); put(4, 20, 4, 12, 8, 20); } else {
        put(36, 52, a, 12, 12, 8); put(20, 52, 4, 12, 8, 20);
        put(20, 36, 8, 12, 4, 8); put(44, 36, a, 12, 4 - a, 8); put(52, 52, a, 12, 12, 8); put(4, 36, 4, 12, 4, 20); put(4, 52, 4, 12, 8, 20);
      }
      put(40, 8, 8, 8, 4, 0);
    }
    const url = c.toDataURL(); memo.set(key, url); return url;
  }

  /* Podgląd 3D; bez WebGL pokazuje miniaturę */
  class View {
    constructor(host, { zoom = 0.85, control = true } = {}) {
      this.host = host; this.on = false; this.animate = true;
      this.canvas = document.createElement('canvas'); host.append(this.canvas);
      try {
        this.v = new skinview3d.SkinViewer({ canvas: this.canvas, width: 300, height: 400, zoom });
        this.v.fov = 38; this.v.zoom = zoom; this.v.controls.enableZoom = control; this.v.controls.enableRotate = true; this.v.controls.enablePan = false;
        this.v.playerWrapper.rotation.y = -0.42; this.v.renderPaused = true;
        this.ro = new ResizeObserver(() => this.size()); this.ro.observe(host);
      } catch { this.v = null; this.canvas.remove(); this.img = new Image(); this.img.className = 'flat'; host.append(this.img); }
    }
    /* Jeden podgląd dla kilku ekranów: przenosi płótno zamiast tworzyć nowe */
    move(host) { if (this.host === host) return; this.host = host; host.append(this.v ? this.canvas : this.img); if (this.ro) { this.ro.disconnect(); this.ro.observe(host); } this.size(); }
    size() { const w = this.host.clientWidth, h = this.host.clientHeight; if (w && h && this.v) { this.v.setSize(w, h); if (!this.on || !this.animate) this.v.render(); } }
    async skin(s) {
      this.cur = s.png;
      if (!this.v) { this.img.src = await draw(s, 'body'); return; }
      await this.v.loadSkin(s.png, { model: s.model }); this.v.render();
    }
    motion(name) {
      if (!this.v) return;
      const A = { idle: skinview3d.IdleAnimation, walk: skinview3d.WalkingAnimation, wave: skinview3d.WaveAnimation }[name];
      this.v.animation = A ? new A() : null; if (name === 'walk') this.v.animation.speed = 0.7;
      if (!A) this.v.playerObject.resetJoints(); this.v.render();
    }
    /* Rysuje tylko wtedy, gdy podgląd jest widoczny */
    run(on, animate = true) { this.on = on; this.animate = animate; if (this.v) { this.v.renderPaused = !on; if (on) this.size(); } }
    face() { if (this.v) { this.v.controls.reset(); this.v.playerWrapper.rotation.y = -0.42; this.v.render(); } }
    turn(d) { if (this.v) { this.v.playerWrapper.rotation.y += d; this.v.render(); } }
  }
  return { BUILTIN, read, draw, View };
})();
