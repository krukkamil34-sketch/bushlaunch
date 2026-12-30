package pl.bushstar.client.ui;

import net.minecraft.client.gui.DrawContext;
import pl.bushstar.client.*;

/** Ekran ładowania klienta – zasłania logo gry i pokazuje prawdziwy postęp wczytywania. */
public final class Loading {
    private Loading() {}
    private static float shown; private static long last;
    public static void draw(DrawContext c, float progress, long done) {
        Draw.begin(c); long now = System.nanoTime(), ms = now / 1000000; float dt = Math.min(.1f, (now - last) / 1e9f); if (now - last > 500000000L) shown = 0; last = now; float a = done < 0 ? 1 : 1 - Ui.lim((ms - done - 200) / 700f); if (a <= .02f) return;
        float w = c.getScaledWindowWidth(), h = c.getScaledWindowHeight(), k = Math.min(w / 480, h / 270); Draw.alpha = a; Draw.grad(0, 0, w, h, 0xFF150A2B, 0xFF0A0614); shown += (Math.max(shown, progress) - shown) * (1 - (float) Math.exp(-9 * dt)); if (done >= 0) shown = 1;
        float cx = w / 2, cy = h / 2 - 22 * k, s = 74 * k; Draw.glow(cx, cy, 120 * k, Theme.fade(Theme.accent(), .30f + .06f * (float) Math.sin(ms / 500.0))); Draw.image("logo", cx - s / 2, cy - s / 2, s, s, 0xFFFFFFFF); Draw.center("BUSH CLIENT", cx, cy + 44 * k, 13 * k, Theme.TEXT, Draw.TITLE);
        // własna czcionka: czcionka gry nie jest jeszcze wtedy wczytana
        float bw = 190 * k, by = cy + 68 * k; Draw.round(cx - bw / 2, by, bw, 4 * k, 2 * k, 0xFF2A1F40); if (shown > .01f) Draw.round(cx - bw / 2, by, Math.max(4 * k, bw * shown), 4 * k, 2 * k, Theme.accent()); Draw.center(Math.round(shown * 100) + "%", cx, by + 9 * k, 8 * k, Theme.DIM, Draw.TITLE);
        Draw.text("Bush Client " + Bush.VERSION, 8 * k, h - 14 * k, 6.5f * k, Theme.FAINT, Draw.TITLE); Draw.right("Minecraft " + Bush.MC, w - 8 * k, h - 14 * k, 6.5f * k, Theme.FAINT, Draw.TITLE); Draw.alpha = 1;
    }
}
