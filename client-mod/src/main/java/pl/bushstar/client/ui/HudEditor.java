package pl.bushstar.client.ui;

import java.util.*;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.screen.Screen;
import pl.bushstar.client.*;

/** Edytor HUD: przeciąganie, zmiana rozmiaru narożnikiem lub kółkiem, kolory i widoczność z podglądem na żywo. */
public final class HudEditor extends Ui {
    private HudModule sel; private float gx, gy; private boolean list; private float snapX = -1, snapY = -1; private long moved;
    public HudEditor(Screen p) { super(p, "HUD Editor"); }
    public HudEditor select(HudModule m) { sel = m; return this; }
    @Override protected void ground(DrawContext c) { if (Bush.mc().world == null) Scene.draw(c, width, height, mx, my); Draw.rect(0, 0, width, height, 0x59080412); }
    @Override protected void paint(DrawContext c) {
        // elementy rysujemy w układzie gry, a panel we własnym układzie
        var m = c.getMatrices(); m.push(); m.scale(1 / k, 1 / k, 1f); if (Mods.editor.guides.v) { Draw.rect(width / 2f - .25f, 0, .5f, height, 0x20FFFFFF); Draw.rect(0, height / 2f - .25f, width, .5f, 0x20FFFFFF); if (dragging()) { if (snapX >= 0) Draw.rect(snapX - .25f, 0, .6f, height, Theme.accent2()); if (snapY >= 0) Draw.rect(0, snapY - .25f, width, .6f, Theme.accent2()); } }
        for (HudModule h : Mods.HUD) if (h.active()) {
            float a = Draw.alpha; h.preview(c, width, height); Draw.k = k; Draw.alpha = a; float s = h.s(), x = h.x(width), y = h.y(height), w = h.w * s, q = h.h * s; boolean on = h == sel, hv = mx * k >= x && my * k >= y && mx * k < x + w && my * k < y + q;
            if (on || hv) { int col = on ? Theme.accent2() : 0x90FFFFFF; Draw.rect(x - 1, y - 1, w + 2, .7f, col); Draw.rect(x - 1, y + q + .3f, w + 2, .7f, col); Draw.rect(x - 1, y - 1, .7f, q + 2, col); Draw.rect(x + w + .3f, y - 1, .7f, q + 2, col); } else { Draw.rect(x - 1, y - 1, w + 2, .4f, 0x30FFFFFF); Draw.rect(x - 1, y + q + .6f, w + 2, .4f, 0x30FFFFFF); }
            zone(x / k, y / k, w / k, q / k, (px, py, b) -> { sel = h; gx = px * k - h.x(width); gy = py * k - h.y(height); if (b == 1) h.home(); }, (px, py, b) -> drag(h, px * k - gx, py * k - gy), v -> { sel = h; h.scale.set(h.scale.v + v * 5); h.scale.touch(); });
            if (on) { Draw.round(x + w - 3, y + q - 3, 6, 6, 3, Theme.accent2()); zone((x + w - 5) / k, (y + q - 5) / k, 10 / k, 10 / k, null, (px, py, b) -> { float ox = h.x(width), oy = h.y(height); float v = Math.max((px * k - ox) / h.w, (py * k - oy) / h.h); h.scale.set(v * 100); h.place(ox, oy, width, height); h.scale.touch(); }, null); }
        }
        m.pop(); if (dragging() && moved > System.currentTimeMillis() - 150) return; panel(c);
    }
    private void drag(HudModule h, float x, float y) {
        moved = System.currentTimeMillis(); snapX = snapY = -1; float w = h.w * h.s(), q = h.h * h.s();
        if (Mods.editor.snap.v) { float d = Mods.editor.near.f(); List<float[]> xs = new ArrayList<>(List.of(new float[]{0, 0}, new float[]{4, 0}, new float[]{width / 2f, .5f}, new float[]{width - 4, 1}, new float[]{width, 1})), ys = new ArrayList<>(List.of(new float[]{0, 0}, new float[]{4, 0}, new float[]{height / 2f, .5f}, new float[]{height - 4, 1}, new float[]{height, 1})); for (HudModule o : Mods.HUD) if (o != h && o.active()) { float a = o.x(width), b = o.y(height), ow = o.w * o.s(), oh = o.h * o.s(); xs.add(new float[]{a, 0}); xs.add(new float[]{a + ow, 1}); ys.add(new float[]{b, 0}); ys.add(new float[]{b + oh, 1}); ys.add(new float[]{b + oh + 2, 0}); ys.add(new float[]{b - 2, 1}); } float bx = d, by = d, nx = x, ny = y; for (float[] g : xs) { float e = Math.abs(x + w * g[1] - g[0]); if (e < bx) { bx = e; nx = g[0] - w * g[1]; snapX = g[0]; } } for (float[] g : ys) { float e = Math.abs(y + q * g[1] - g[0]); if (e < by) { by = e; ny = g[0] - q * g[1]; snapY = g[0]; } } x = nx; y = ny; }
        h.place(x, y, width, height);
    }
    private void panel(DrawContext c) {
        float bw = 262, bx = (vw - bw) / 2, by = vh - 26; Draw.framed(bx, by, bw, 21, 8, Theme.LINE, Theme.fade(Theme.BG, .96f)); button(bx + 3, by + 2.5f, 84, 16, L.t("Elementy", "Elements"), "layout-dashboard", list, () -> { list = !list; if (list) sel = null; }); button(bx + 90, by + 2.5f, 84, 16, L.t("Resetuj", "Reset layout"), "rotate-ccw", false, () -> { for (HudModule h : Mods.HUD) { h.home(); h.scale.reset(); } Toast.show(L.t("Edytor HUD", "HUD Editor"), L.t("Przywrócono układ", "Layout restored")); }); button(bx + 177, by + 2.5f, 82, 16, L.t("Gotowe", "Done"), "check", true, this::close);
        if (list) { float w = 168, h = vh - 46, x = vw - w - 8, y = 8; back(x, y, w, h); Draw.text(L.t("Elementy ekranu", "Screen elements"), x + 10, y + 9, 10, Theme.TEXT, Draw.BOLD); clip(x + 8, y + 26, w - 14, h - 34); float s = scroll("hl", x + 8, y + 26, w - 18, h - 34, Mods.HUD.size() * 20); int i = 0; for (HudModule m : Mods.HUD) { float q = y + 26 - s + i * 20; if (hover(x + 8, q, w - 18, 18)) Draw.round(x + 8, q, w - 18, 18, 5, Theme.CARD2); Draw.icon(m.icon, x + 12, q + 4, 10, m.active() ? Theme.accent2() : Theme.FAINT); Draw.text(Draw.cut(m.name(), w - 66, 8, Draw.BODY), x + 27, q + 5, 8, m.active() ? Theme.TEXT : Theme.DIM, Draw.BODY); click(x + 8, q, w - 46, 18, () -> { if (!m.active()) m.set(true); sel = m; list = false; }); toggle("hl" + m.id, x + w - 34, q + 3.5f, m.active(), m::set); i++; } unclip(); return; }
        if (sel == null || !sel.active()) { Draw.center(L.t("Przeciągnij element. Kółko zmienia rozmiar, prawy przycisk przywraca miejsce.", "Drag an element. Scroll resizes it, right click restores its place."), vw / 2, by - 13, 7.5f, Theme.DIM, Draw.BODY); return; }
        HudModule e = sel; float w = 186, h = Math.min(vh - 46, 236), x = (e.x(width) + e.w * e.s() / 2) > width / 2f ? 8 : vw - w - 8, y = 8; back(x, y, w, h); Draw.icon(e.icon, x + 10, y + 9, 12, Theme.accent2()); Draw.text(Draw.cut(e.name(), w - 72, 10, Draw.BOLD), x + 27, y + 10, 10, Theme.TEXT, Draw.BOLD); iconButton(x + w - 42, y + 6, 17, "eye-off", L.t("Wyłącz element", "Turn off"), Theme.DIM, () -> { e.set(false); sel = null; }); iconButton(x + w - 24, y + 6, 17, "x", null, Theme.DIM, () -> sel = null);
        Draw.text("X " + Math.round(e.x(width)) + "   Y " + Math.round(e.y(height)) + "   " + Math.round(e.w * e.s()) + " × " + Math.round(e.h * e.s()), x + 10, y + 27, 7.5f, Theme.FAINT, Draw.BODY); float ih = h - 48, tot = 0; for (Setting s : e.settings) if (s.visible.getAsBoolean()) tot += rowHeight(s, w - 24); clip(x + 8, y + 40, w - 12, ih); float s = scroll("hs" + e.id, x + 10, y + 40, w - 20, ih, tot), q = y + 40 - s; int i = 0; for (Setting t : e.settings) { i++; if (!t.visible.getAsBoolean()) continue; small(e.id + t.id, t, x + 10, q, w - 24); q += rowHeight(t, w - 24); } unclip();
    }
    private void small(String id, Setting t, float x, float y, float w) { if (t instanceof Setting.Num n) { Draw.text(Draw.cut(n.name(), w - 88, 8, Draw.BODY), x, y + 6, 8, Theme.TEXT, Draw.BODY); slider(id, x + w - 84, y + 8, 50, n); Draw.right(n.show(), x + w, y + 6, 7.5f, Theme.DIM, Draw.BOLD); } else row(id, t, x, y, w); }
    private void back(float x, float y, float w, float h) { Draw.framed(x, y, w, h, 9, Theme.LINE, Theme.fade(Theme.BG, .96f)); zone(x, y, w, h, (a, b, n) -> {}, null, null); }
    @Override protected boolean outside(float x, float y, int b) { sel = null; list = false; return true; }
    @Override protected void back() { if (sel != null || list) { sel = null; list = false; } else close(); }
    @Override protected boolean key(int key, int mods) {
        if (sel == null) return false; float d = (mods & 1) != 0 ? 10 : 1, x = sel.x(width), y = sel.y(height); switch (key) { case 262 -> x += d; case 263 -> x -= d; case 264 -> y += d; case 265 -> y -= d; case 261 -> { sel.set(false); sel = null; return true; } default -> { return false; } } sel.place(x, y, width, height); return true;
    }
}
