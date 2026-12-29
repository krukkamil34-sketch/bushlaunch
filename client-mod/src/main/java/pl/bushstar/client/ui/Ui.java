package pl.bushstar.client.ui;

import java.util.*;
import java.util.function.*;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.screen.Screen;
import net.minecraft.text.Text;
import pl.bushstar.client.*;

/**
 * Podstawa ekranów klienta. Ekran rysuje się od nowa co klatkę i przy okazji zgłasza obszary klikalne,
 * dzięki czemu to, co widać, zawsze zgadza się z tym, co reaguje na mysz.
 */
public abstract class Ui extends Screen {
    protected interface Click { void at(float x, float y, int button); }
    protected record Zone(float x, float y, float w, float h, Click click, Click drag, DoubleConsumer wheel) { boolean in(float a, float b) { return a >= x && b >= y && a < x + w && b < y + h; } }
    protected final Screen parent; private List<Zone> zones = new ArrayList<>(), next = new ArrayList<>(); private Zone held; private int heldButton;
    protected float mx, my, dt, vw, vh, k = 1, open; private long last; private float[] clip; private String tip; private final Map<String, Float> anim = new HashMap<>();
    protected String focus; private String text = ""; private Consumer<String> typed; private Runnable enter; private int max; private boolean allSelected;
    /** Oczekiwanie na klawisz: dostaje kod albo 0 przy czyszczeniu. */
    protected IntConsumer capture; protected String captureId;
    private String picker;

    protected Ui(Screen parent, String title) { super(Text.literal(title)); this.parent = parent; }
    protected abstract void paint(DrawContext c);
    protected float zoom() { return Math.min(width / 480f, height / 270f) * Mods.theme.size.f() / 100; }
    protected void ground(DrawContext c) { if (Bush.mc().world == null) Scene.draw(c, width, height, mx * k, my * k); else Draw.grad(0, 0, width, height, 0x90080412, 0xB0120828); }

    @Override public void render(DrawContext c, int mouseX, int mouseY, float delta) {
        long n = System.nanoTime(); dt = last == 0 ? 0 : Math.min(.1f, (n - last) / 1e9f); last = n; open = Theme.ease(open, 1, dt, 13); if (Bush.mc().world == null) Bush.frame();
        Draw.begin(c); k = 1; mx = mouseX; my = mouseY; ground(c); k = Math.max(.4f, zoom()); mx = (float) (Bush.mc().mouse.getX() * width / Math.max(1, Bush.mc().getWindow().getWidth())) / k; my = (float) (Bush.mc().mouse.getY() * height / Math.max(1, Bush.mc().getWindow().getHeight())) / k; vw = width / k; vh = height / k; next = new ArrayList<>(); clip = null; tip = null;
        var m = c.getMatrices(); m.push(); try { m.scale(k, k, 1f); Draw.k = k; Draw.alpha = open; paint(c); if (tip != null) drawTip(c); } catch (Throwable t) { Bush.log("Ekran " + getClass().getSimpleName(), t); } finally { m.pop(); Draw.k = 1; Draw.alpha = 1; } zones = next; Toast.draw(c, width, height);
    }
    @Override public void renderBackground(DrawContext c, int x, int y, float d) {}
    @Override public boolean shouldPause() { return false; }
    @Override public void close() { Config.save(); Bush.mc().setScreen(parent); }
    @Override public void removed() { commit(); if (Bush.ready) Config.save(); }

    // ---- obszary ----
    protected void clip(float x, float y, float w, float h) { clip = new float[]{x, y, w, h}; Draw.clip(x, y, w, h); }
    protected void unclip() { clip = null; Draw.unclip(); }
    protected boolean hover(float x, float y, float w, float h) { return mx >= x && my >= y && mx < x + w && my < y + h && (clip == null || mx >= clip[0] && my >= clip[1] && mx < clip[0] + clip[2] && my < clip[1] + clip[3]); }
    protected void zone(float x, float y, float w, float h, Click click, Click drag, DoubleConsumer wheel) {
        if (clip != null) { float a = Math.max(x, clip[0]), b = Math.max(y, clip[1]); w = Math.min(x + w, clip[0] + clip[2]) - a; h = Math.min(y + h, clip[1] + clip[3]) - b; x = a; y = b; if (w <= 0 || h <= 0) return; }
        next.add(new Zone(x, y, w, h, click, drag, wheel));
    }
    protected void click(float x, float y, float w, float h, Runnable r) { zone(x, y, w, h, (a, b, n) -> { if (n == 0) { Bush.click(); r.run(); } }, null, null); }
    protected float anim(String id, float to, float rate) { float v = Theme.ease(anim.getOrDefault(id, to), to, dt, rate); anim.put(id, v); return v; }
    protected void tip(String s) { tip = s; }
    private void drawTip(DrawContext c) { List<String> l = Draw.wrap(tip, 170, 7.5f, Draw.BODY); float w = 0; for (String s : l) w = Math.max(w, Draw.width(s, 7.5f, Draw.BODY)); float h = l.size() * 10 + 7, x = Math.min(mx + 8, vw - w - 16), y = my + 12 + h > vh ? my - h - 4 : my + 12; Draw.framed(x, y, w + 12, h, 5, Theme.LINE, 0xF5180F29); float q = y + 4; for (String s : l) { Draw.text(s, x + 6, q, 7.5f, Theme.TEXT, Draw.BODY); q += 10; } }

    private Zone find(double x, double y, Predicate<Zone> p) { float a = (float) x / k, b = (float) y / k; for (int i = zones.size() - 1; i >= 0; i--) if (zones.get(i).in(a, b) && p.test(zones.get(i))) return zones.get(i); return null; }
    @Override public boolean mouseClicked(double x, double y, int b) {
        if (capture != null) { if (b > 1) { finish(1000 + b); return true; } finish(-1); return true; }
        commit(); held = find(x, y, z -> z.click != null || z.drag != null); heldButton = b; if (held == null) return outside((float) x / k, (float) y / k, b); Zone h = held; if (h.click != null) safe(() -> h.click.at((float) x / k, (float) y / k, b)); if (h.drag != null && b == 0) safe(() -> h.drag.at((float) x / k, (float) y / k, b)); return true;
    }
    protected boolean outside(float x, float y, int b) { return false; }
    @Override public boolean mouseDragged(double x, double y, int b, double dx, double dy) { Zone h = held; if (h != null && h.drag != null && heldButton == 0) safe(() -> h.drag.at((float) x / k, (float) y / k, b)); return true; }
    @Override public boolean mouseReleased(double x, double y, int b) { held = null; return true; }
    @Override public boolean mouseScrolled(double x, double y, double h, double v) { Zone z = find(x, y, q -> q.wheel != null); if (z != null) safe(() -> z.wheel.accept(v)); return true; }
    protected boolean dragging() { return held != null && held.drag != null; }
    private void safe(Runnable r) { try { r.run(); } catch (Throwable t) { Bush.log("Klikniecie", t); Toast.show("Bush Client", L.t("Nie udało się wykonać tej czynności", "That action failed")); } }

    // ---- klawiatura ----
    private void finish(int key) { IntConsumer q = capture; capture = null; captureId = null; if (key >= 0) q.accept(key); }
    @Override public boolean keyPressed(int key, int scan, int mods) {
        if (capture != null) { finish(key == 256 ? -1 : key == 261 || key == 259 ? 0 : key); return true; }
        if (focus != null) {
            boolean ctrl = (mods & 2) != 0;
            if (key == 256) { focus = null; return true; }
            if (key == 257 || key == 335) { Runnable e = enter; commit(); if (e != null) safe(e); return true; }
            if (key == 259) { if (allSelected || ctrl) edit(""); else if (!text.isEmpty()) edit(text.substring(0, text.offsetByCodePoints(text.length(), -1))); }
            if (ctrl && key == 65) allSelected = true; if (ctrl && key == 67) Bush.mc().keyboard.setClipboard(text); if (ctrl && key == 86) insert(Bush.mc().keyboard.getClipboard().replaceAll("[\\r\\n\\t§]", " "));
            return true;
        }
        if (key == 256 || key == Config.menuKey) { back(); return true; }
        return key(key, mods);
    }
    protected boolean key(int key, int mods) { return false; }
    protected void back() { close(); }
    @Override public boolean charTyped(char ch, int mods) { if (focus == null) return false; if (ch >= 32 && ch != 127 && ch != '§') insert(String.valueOf(ch)); return true; }
    private void insert(String s) { String b = allSelected ? "" : text; if (b.length() + s.length() > max) s = s.substring(0, Math.max(0, max - b.length())); edit(b + s); }
    private void edit(String s) { text = s; allSelected = false; safe(() -> typed.accept(text)); }
    protected void commit() { focus = null; enter = null; }
    protected void focus(String id, String value, int max, Consumer<String> typed, Runnable enter) { focus = id; text = value; this.max = max; this.typed = typed; this.enter = enter; allSelected = false; }

    // ---- kontrolki ----
    protected void field(String id, float x, float y, float w, String value, String hint, int max, Consumer<String> typed, Runnable enter) {
        boolean f = id.equals(focus), h = hover(x, y, w, 16); Draw.framed(x, y, w, 16, 5, f ? Theme.accent() : h ? Theme.mix(Theme.LINE, Theme.accent(), .4f) : Theme.LINE, Theme.BG); String s = f ? text : value; float room = w - 12;
        if (s.isEmpty() && !f) Draw.text(Draw.cut(hint, room, 8, Draw.BODY), x + 6, y + 4, 8, Theme.FAINT, Draw.BODY); else { String t = s; if (f) while (!t.isEmpty() && Draw.width(t, 8, Draw.BODY) > room - 2) t = t.substring(1); else t = Draw.cut(s, room, 8, Draw.BODY); float tw = Draw.width(t, 8, Draw.BODY); if (f && allSelected) Draw.rect(x + 5, y + 3, tw + 2, 10, Theme.fade(Theme.accent(), .5f)); Draw.text(t, x + 6, y + 4, 8, Theme.TEXT, Draw.BODY); if (f && System.currentTimeMillis() / 500 % 2 == 0) Draw.rect(x + 7 + tw, y + 3.5f, .8f, 9, Theme.accent2()); }
        click(x, y, w, 16, () -> focus(id, value, max, typed, enter));
    }
    protected void button(float x, float y, float w, float h, String label, String icon, boolean main, Runnable r) {
        float a = anim("b" + label + (int) x + "," + (int) y, hover(x, y, w, h) ? 1 : 0, 18); if (main) Draw.round(x, y, w, h, 6, Theme.mix(Theme.accent(), 0xFFFFFFFF, a * .12f)); else Draw.framed(x, y, w, h, 6, Theme.mix(Theme.LINE, Theme.accent(), a * .7f), Theme.mix(Theme.CARD, Theme.CARD2, a));
        float fs = Math.min(8.5f, h * .55f), tw = Draw.width(label, fs, Draw.BOLD), iw = icon == null ? 0 : fs + 4; if (tw + iw > w - 8) { label = Draw.cut(label, w - 8 - iw, fs, Draw.BOLD); tw = Draw.width(label, fs, Draw.BOLD); } float sx = x + (w - tw - iw) / 2; int col = main ? on(Theme.accent()) : Theme.TEXT; if (icon != null) Draw.icon(icon, sx, y + (h - fs - 1) / 2, fs + 1, col); Draw.text(label, sx + iw, y + (h - fs) / 2, fs, col, Draw.BOLD); click(x, y, w, h, r);
    }
    /** Kolor napisu czytelny na podanym tle. */
    protected static int on(int c) { return .299 * (c >> 16 & 255) + .587 * (c >> 8 & 255) + .114 * (c & 255) > 150 ? 0xFF120B1F : 0xFFFFFFFF; }
    protected void iconButton(float x, float y, float s, String icon, String tip, int col, Runnable r) { boolean h = hover(x, y, s, s); if (h) { Draw.round(x, y, s, s, 5, Theme.CARD2); if (tip != null) tip(tip); } Draw.icon(icon, x + s * .22f, y + s * .22f, s * .56f, h ? Theme.TEXT : col); click(x, y, s, s, r); }
    protected void toggle(String id, float x, float y, boolean v, Consumer<Boolean> set) { float a = anim("t" + id, v ? 1 : 0, 16); Draw.round(x, y, 20, 11, 5.5f, Theme.mix(0xFF35294D, Theme.accent(), a)); Draw.round(x + 1.5f + a * 9, y + 1.5f, 8, 8, 4, Theme.mix(0xFFA79BC0, 0xFFFFFFFF, a)); click(x - 3, y - 3, 26, 17, () -> set.accept(!v)); }
    protected void slider(String id, float x, float y, float w, Setting.Num s) {
        double q = (s.v - s.min) / (s.max - s.min); float a = anim("s" + id, hover(x - 4, y - 5, w + 8, 14) ? 1 : 0, 18); Draw.round(x, y + 1, w, 3, 1.5f, 0xFF35294D); Draw.round(x, y + 1, (float) (w * q), 3, 1.5f, Theme.accent()); float r = 3.5f + a; Draw.round((float) (x + w * q) - r, y + 2.5f - r, 2 * r, 2 * r, r, 0xFFFFFFFF);
        zone(x - 5, y - 6, w + 10, 16, null, (px, py, b) -> { s.set(s.min + (px - x) / w * (s.max - s.min)); s.touch(); }, null);
    }
    protected void keyChip(String id, float x, float y, float w, int key, boolean warn, IntConsumer set) {
        boolean c = id.equals(captureId), h = hover(x, y, w, 15); Draw.framed(x, y, w, 15, 5, c ? Theme.accent2() : warn ? Theme.BAD : h ? Theme.accent() : Theme.LINE, Theme.BG); String s = c ? L.t("Naciśnij…", "Press…") : Mods.key(key); Draw.center(Draw.cut(s, w - 6, 7.5f, Draw.BOLD), x + w / 2, y + 3.8f, 7.5f, c ? Theme.accent2() : key == 0 ? Theme.FAINT : Theme.TEXT, Draw.BOLD);
        if (h && !c) tip(L.t("Kliknij i naciśnij klawisz. Delete czyści, Esc anuluje.", "Click and press a key. Delete clears, Esc cancels.")); click(x, y, w, 15, () -> { captureId = id; capture = q -> { set.accept(q); Config.dirty(); }; });
    }
    protected float scroll(String id, float x, float y, float w, float h, float content) {
        float max = Math.max(0, content - h), to = Math.max(0, Math.min(max, anim.getOrDefault("to" + id, 0f))); anim.put("to" + id, to); float v = anim(id, to, 20);
        zone(x, y, w, h, null, null, d -> anim.put("to" + id, Math.max(0, Math.min(max, anim.getOrDefault("to" + id, 0f) - (float) d * 28)))); if (max > 0) { float bh = Math.max(16, h * h / content); Draw.round(x + w + 2, y + (h - bh) * v / max, 2, bh, 1, 0xFF3C2E58); } return v;
    }
    protected void rewind(String id) { anim.put("to" + id, 0f); anim.put(id, 0f); }

    // ---- ustawienia modułu ----
    protected float rowHeight(Setting s, float w) {
        if (s instanceof Setting.Pairs p) return 34 + p.v.size() * 20; if (s instanceof Setting.Col c && c.id.equals(pick(c))) return 104; if (s instanceof Setting.Str) return 34; if (s instanceof Setting.Mode m && wide(m, w)) return 18 + 19 * chips(m, 0, 0, w, false); return 22;
    }
    private String pick(Setting.Col c) { return picker != null && picker.equals(System.identityHashCode(c) + "") ? c.id : null; }
    private boolean wide(Setting.Mode m, float w) { float q = 0; for (String s : m.options()) q += Draw.width(s, 7.5f, Draw.BOLD) + 16; return q > w * .6f; }
    private int chips(Setting.Mode m, float x, float y, float w, boolean draw) {
        float a = 0; int row = 0, i = 0; for (String s : m.options()) { float q = Draw.width(s, 7.5f, Draw.BOLD) + 13; if (a > 0 && a + q > w) { a = 0; row++; } if (draw) { boolean on = m.v == i, h = hover(x + a, y + row * 19, q, 15); Draw.round(x + a, y + row * 19, q, 15, 5, on ? Theme.accent() : h ? Theme.CARD2 : Theme.BG); Draw.text(s, x + a + 6.5f, y + row * 19 + 3.8f, 7.5f, on ? on(Theme.accent()) : Theme.DIM, Draw.BOLD); int n = i; click(x + a, y + row * 19, q, 15, () -> { m.v = n; m.touch(); }); } a += q + 3; i++; } return row + 1;
    }
    protected void row(String id, Setting s, float x, float y, float w) {
        if (s instanceof Setting.Action a) { button(x, y + 2, Math.min(w, 150), 17, a.name(), null, false, a.run); return; }
        Draw.text(Draw.cut(s.name(), s instanceof Setting.Num ? w - 158 : s instanceof Setting.Str || s instanceof Setting.Pairs ? w : w - 70, 8.5f, Draw.BODY), x, y + 6, 8.5f, Theme.TEXT, Draw.BODY);
        if (s instanceof Setting.Bool b) toggle(id, x + w - 20, y + 5, b.v, v -> { b.v = v; b.touch(); });
        else if (s instanceof Setting.Num n) { slider(id, x + w - 145, y + 8, 100, n); Draw.right(n.show(), x + w, y + 6, 8, Theme.DIM, Draw.BOLD); }
        else if (s instanceof Setting.Key q) keyChip(id, x + w - 66, y + 3, 66, q.v, false, v -> { q.v = v; q.touch(); });
        else if (s instanceof Setting.Str t) field(id, x, y + 17, w, t.v, "", t.max, v -> { t.v = v; t.touch(); }, null);
        else if (s instanceof Setting.Mode m) { if (wide(m, w)) chips(m, x, y + 18, w, true); else { float q = -3; for (String o : m.options()) q += Draw.width(o, 7.5f, Draw.BOLD) + 16; chips(m, x + w - q, y + 3, q + 1, true); } }
        else if (s instanceof Setting.Col c) { boolean o = c.id.equals(pick(c)); Draw.round(x + w - 26, y + 4, 26, 13, 4, Theme.LINE); check(x + w - 25, y + 5, 24, 11); Draw.round(x + w - 25, y + 5, 24, 11, 3.5f, c.v); click(x + w - 28, y + 2, 30, 17, () -> picker = o ? null : System.identityHashCode(c) + ""); if (o) picker(id, c, x, y + 22, w); }
        else if (s instanceof Setting.Pairs p) pairs(id, p, x, y + 18, w);
    }
    private void check(float x, float y, float w, float h) { for (float a = 0; a < w; a += 4) for (float b = 0; b < h; b += 4) Draw.rect(x + a, y + b, Math.min(4, w - a), Math.min(4, h - b), ((int) (a / 4 + b / 4) & 1) == 0 ? 0xFF5A5069 : 0xFF3A3247); }
    private final Map<Setting, Float> hues = new IdentityHashMap<>();
    private void picker(String id, Setting.Col c, float x, float y, float w) {
        float[] q = hsb(c.v); float hue = q[1] < .02f || q[2] < .02f ? hues.getOrDefault(c, q[0]) : q[0]; float sw = Math.min(150, w - 130), sh = 62; int a = c.v >>> 24, N = 50;
        for (int i = 0; i < N; i++) Draw.grad(x + i * sw / N, y, sw / N + .13f, sh, 0xFF000000 | rgb(hue, i / (N - 1f), 1), 0xFF000000); float px = x + q[1] * sw, py = y + (1 - q[2]) * sh; Draw.round(px - 3, py - 3, 6, 6, 3, 0xFFFFFFFF); Draw.round(px - 2, py - 2, 4, 4, 2, c.v | 0xFF000000);
        zone(x, y, sw, sh, null, (mx, my, b) -> { float s = lim((mx - x) / sw), v = 1 - lim((my - y) / sh); hues.put(c, hue); c.v = a << 24 | rgb(hue, s, v); c.touch(); }, null);
        for (int i = 0; i < 36; i++) Draw.rect(x + i * sw / 36, y + sh + 5, sw / 36 + .13f, 5, 0xFF000000 | rgb(i / 36f, 1, 1)); Draw.round(x + hue * sw - 1.5f, y + sh + 3.5f, 3, 8, 1.5f, 0xFFFFFFFF); zone(x, y + sh + 2, sw, 11, null, (mx, my, b) -> { float h = Math.min(.999f, lim((mx - x) / sw)); hues.put(c, h); float s = q[1], v = q[2]; if (s < .02f || v < .02f) { s = Math.max(s, .6f); v = Math.max(v, .8f); } c.v = a << 24 | rgb(h, s, v); c.touch(); }, null);
        float rx = x + sw + 12, rw = w - sw - 12; Draw.text(L.t("Krycie", "Opacity"), rx, y, 7.5f, Theme.DIM, Draw.BODY); Draw.right(Math.round(a / 2.55f) + "%", rx + rw, y, 7.5f, Theme.TEXT, Draw.BOLD); Draw.round(rx, y + 13, rw, 3, 1.5f, 0xFF35294D); Draw.round(rx, y + 13, rw * a / 255, 3, 1.5f, Theme.accent()); Draw.round(rx + rw * a / 255 - 3.5f, y + 11, 7, 7, 3.5f, 0xFFFFFFFF); zone(rx - 4, y + 8, rw + 8, 13, null, (mx, my, b) -> { c.v = Math.round(lim((mx - rx) / rw) * 255) << 24 | c.v & 0xFFFFFF; c.touch(); }, null);
        field(id + "hex", rx, y + 24, Math.min(rw, 74), String.format("#%06X", c.v & 0xFFFFFF), "#9B4DFF", 7, s -> { if (s.matches("#?[0-9a-fA-F]{6}")) { c.v = c.v & 0xFF000000 | Integer.parseInt(s.replace("#", ""), 16); c.touch(); } }, null);
        int[] sw2 = {0xF3EFFC, 0x9B4DFF, 0xD65CFF, 0x4CC9FF, 0x56D79A, 0xFFC857, 0xFF6B7A, 0x120B1F}; for (int i = 0; i < sw2.length; i++) { int v = sw2[i]; float bx = rx + i % 8 * Math.min(13, rw / 8); Draw.round(bx, y + 47, 10, 10, 3, Theme.LINE); Draw.round(bx + .7f, y + 47.7f, 8.6f, 8.6f, 2.5f, 0xFF000000 | v); click(bx, y + 47, 11, 11, () -> { c.v = c.v & 0xFF000000 | v; c.touch(); }); }
    }
    static float[] hsb(int c) { float r = (c >> 16 & 255) / 255f, g = (c >> 8 & 255) / 255f, b = (c & 255) / 255f, M = Math.max(r, Math.max(g, b)), m = Math.min(r, Math.min(g, b)), d = M - m, h = d == 0 ? 0 : M == r ? ((g - b) / d % 6 + 6) % 6 : M == g ? (b - r) / d + 2 : (r - g) / d + 4; return new float[]{h / 6, M == 0 ? 0 : d / M, M}; }
    static int rgb(float h, float s, float v) { float q = h * 6; int i = (int) q; float f = q - i, a = v * (1 - s), b = v * (1 - s * f), c = v * (1 - s * (1 - f)); float[] r = switch (i % 6) { case 0 -> new float[]{v, c, a}; case 1 -> new float[]{b, v, a}; case 2 -> new float[]{a, v, c}; case 3 -> new float[]{a, b, v}; case 4 -> new float[]{c, a, v}; default -> new float[]{v, a, b}; }; return Math.round(r[0] * 255) << 16 | Math.round(r[1] * 255) << 8 | Math.round(r[2] * 255); }
    static float lim(float v) { return Math.max(0, Math.min(1, v)); }
    protected void pairs(String id, Setting.Pairs p, float x, float y, float w) {
        float aw = p.keyed ? 70 : Math.min(110, w * .3f); int i = 0;
        for (String[] r : new ArrayList<>(p.v)) { float q = y + i * 20; int n = i; if (p.keyed) { int key; try { key = Integer.parseInt(r[0]); } catch (NumberFormatException e) { key = 0; } keyChip(id + "k" + i, x, q, aw, key, false, v -> { r[0] = "" + v; p.touch(); }); } else field(id + "a" + i, x, q, aw, r[0], p.a(), 40, v -> { r[0] = v; p.touch(); }, null); field(id + "b" + i, x + aw + 4, q, w - aw - 24, r[1], p.b(), 240, v -> { r[1] = v; p.touch(); }, null); iconButton(x + w - 16, q, 16, "trash-2", L.t("Usuń wiersz", "Remove row"), Theme.FAINT, () -> { if (n < p.v.size()) p.v.remove(n); p.touch(); }); i++; }
        if (p.v.size() < 24) { button(x, y + i * 20, 84, 15, L.t("Dodaj wiersz", "Add row"), "plus", false, () -> { p.v.add(new String[]{p.keyed ? "0" : "", ""}); p.touch(); }); }
    }
    protected static void logo(float x, float y, float s) { Draw.image("logo", x, y, s, s, 0xFFFFFFFF); }
}
