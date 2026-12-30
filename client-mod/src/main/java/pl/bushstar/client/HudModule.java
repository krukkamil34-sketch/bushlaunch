package pl.bushstar.client;

import net.minecraft.client.gui.DrawContext;

/** Element ekranu gry: ma pozycję względem krawędzi, rozmiar, przezroczystość i kolory. */
public abstract class HudModule extends Module {
    /** Zakotwiczenie: 0 – początek, 1 – środek, 2 – koniec. */
    public int ax, ay, dax, day; public float dx, dy, ddx, ddy;
    /** Rozmiar treści bez skali – ustawiany przy rysowaniu. */
    public float w = 40, h = 12;
    public final Setting.Num scale, opacity; public final Setting.Col color, back; public final Setting.Bool box;

    protected HudModule(String id, String icon, String pl, String en, String dpl, String den, int ax, int ay, float dx, float dy) { this(Cat.HUD, id, icon, pl, en, dpl, den, ax, ay, dx, dy); }
    protected HudModule(Cat c, String id, String icon, String pl, String en, String dpl, String den, int ax, int ay, float dx, float dy) {
        super(c, id, icon, pl, en, dpl, den);
        this.ax = dax = ax; this.ay = day = ay; this.dx = ddx = dx; this.dy = ddy = dy;
        scale = num("scale", "Rozmiar", "Size", 100, 50, 300, 5, "%");
        opacity = num("opacity", "Widoczność", "Opacity", 100, 10, 100, 5, "%");
        color = col("color", "Kolor tekstu", "Text color", 0xFFF3EFFC);
        box = bool("box", "Tło", "Background", true);
        back = col("back", "Kolor tła", "Background color", 0x8C120B1F).when(() -> box.v);
    }
    /** Rysuje treść od punktu 0,0. W edytorze (edit) pokazuje przykładowe dane, gdy nie ma prawdziwych. */
    protected abstract void draw(DrawContext c, boolean edit);

    public float s() { return scale.f() / 100; }
    public float x(int W) { float q = w * s(); float x = ax == 0 ? dx : ax == 1 ? W / 2f - q / 2 + dx : W - q - dx; return Math.max(0, Math.min(Math.max(0, W - q), x)); }
    public float y(int H) { float q = h * s(); float y = ay == 0 ? dy : ay == 1 ? H / 2f - q / 2 + dy : H - q - dy; return Math.max(0, Math.min(Math.max(0, H - q), y)); }
    /** Ustawia lewy górny róg i dobiera najbliższą krawędź, żeby element trzymał się jej po zmianie okna. */
    public void place(float x, float y, int W, int H) {
        float qw = w * s(), qh = h * s(); x = Math.max(0, Math.min(W - qw, x)); y = Math.max(0, Math.min(H - qh, y));
        float cx = x + qw / 2, cy = y + qh / 2;
        ax = cx < W / 3f ? 0 : cx > W * 2 / 3f ? 2 : 1; ay = cy < H / 3f ? 0 : cy > H * 2 / 3f ? 2 : 1;
        dx = ax == 0 ? x : ax == 1 ? cx - W / 2f : W - qw - x; dy = ay == 0 ? y : ay == 1 ? cy - H / 2f : H - qh - y;
        Config.dirty();
    }
    public void home() { ax = dax; ay = day; dx = ddx; dy = ddy; Config.dirty(); }
    @Override public void reset() { home(); super.reset(); }

    final void render(DrawContext c, int W, int H, boolean edit) {
        guard(() -> {
            Draw.begin(c); Draw.alpha = opacity.f() / 100;
            c.getMatrices().push(); boolean ok = false;
            try { c.getMatrices().translate(x(W), y(H), 0f); c.getMatrices().scale(s(), s(), 1f); draw(c, edit); ok = true; }
            finally { c.getMatrices().pop(); Draw.alpha = 1; }
        });
    }
    public final void preview(DrawContext c, int W, int H) { render(c, W, H, true); }
    protected void box() { if (box.v) Draw.round(0, 0, w, h, Theme.radius(), back.v); }

    /** Wiersze „etykieta|wartość” – wspólny wygląd prostych liczników. */
    protected void lines(String... rows) {
        float lw = 0, vw = 0; for (String r : rows) { int k = r.indexOf('|'); if (k >= 0) { lw = Math.max(lw, Draw.width(r.substring(0, k), 8.5f, Draw.BODY)); vw = Math.max(vw, Draw.width(r.substring(k + 1), 8.5f, Draw.BOLD)); } else vw = Math.max(vw, Draw.width(r, 8.5f, Draw.BOLD)); }
        w = 12 + lw + (lw > 0 ? 6 : 0) + vw; h = rows.length * 11 + 5; box(); float y = 3.5f;
        for (String r : rows) {
            int k = r.indexOf('|');
            if (k >= 0) Draw.text(r.substring(0, k), 6, y, 8.5f, Theme.fade(color.v, .62f), Draw.BODY);
            String v = r.substring(k + 1); Draw.text(v, w - 6 - Draw.width(v, 8.5f, Draw.BOLD), y, 8.5f, color.v, Draw.BOLD); y += 11;
        }
    }
}
