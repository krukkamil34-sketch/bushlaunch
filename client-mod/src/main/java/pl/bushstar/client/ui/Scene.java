package pl.bushstar.client.ui;

import net.minecraft.client.gui.DrawContext;
import pl.bushstar.client.*;

/** Tło ekranów poza światem: fioletowa dolina z klocków, gwiazdy albo gładki przejściowy kolor. */
final class Scene {
    private Scene() {}
    private static float px, py; private static long last;
    private static float hash(int n) { n = n << 13 ^ n; return (n * (n * n * 15731 + 789221) + 1376312589 & 0x7fffffff) / 2147483648f; }
    private static float hill(int i, int seed) { float r = 0, a = 1, s = 9; for (int o = 0; o < 3; o++) { float x = i / s; int q = (int) Math.floor(x); float f = x - q; f = f * f * (3 - 2 * f); r += a * (hash(q + seed + o * 57) * (1 - f) + hash(q + 1 + seed + o * 57) * f); a *= .45f; s *= .45f; } return r / 1.65f; }
    static void draw(DrawContext c, float w, float h, float mx, float my) {
        int kind = Mods.mainMenu.scene.v; long n = System.nanoTime(); float dt = Math.min(.1f, (n - last) / 1e9f), t = (n / 1000000) % 100000000 / 1000f; last = n; boolean mv = Mods.mainMenu.move.v && Theme.speed() > 0; float k = 1 - (float) Math.exp(-4 * dt); px += ((mv ? mx / w - .5f : 0) - px) * k; py += ((mv ? my / h - .5f : 0) - py) * k; if (Theme.speed() == 0) t = 0;
        int a = Theme.accent(), b = Theme.accent2(); Draw.grad(0, 0, w, h * .62f, 0xFF0A0614, Theme.mix(0xFF1A0E33, a, kind == 2 ? .08f : .22f)); Draw.grad(0, h * .62f, w, h * .38f + 1, Theme.mix(0xFF1A0E33, a, kind == 2 ? .08f : .22f), 0xFF0E0818); if (kind == 2) return;
        for (int i = 0; i < 70; i++) { float x = hash(i * 3 + 1) * w - px * 8, y = hash(i * 3 + 2) * h * (kind == 1 ? 1 : .6f) - py * 5, s = hash(i * 3 + 3) > .85f ? 1.6f : .8f, tw = .35f + .65f * (float) Math.abs(Math.sin(t * .5f + i * 1.7f)); Draw.rect(x, y, s, s, Theme.fade(i % 6 == 0 ? b : 0xFFE9DEFF, tw * .8f)); } if (kind == 1) return;
        float mxx = w * .74f - px * 14, myy = h * .27f - py * 9, ms = h * .15f; Draw.glow(mxx, myy, ms * 2.4f, Theme.fade(b, .28f)); Draw.rect(mxx - ms / 2, myy - ms / 2, ms, ms, Theme.mix(b, 0xFFFFFFFF, .72f)); Draw.rect(mxx - ms * .3f, myy - ms * .25f, ms * .25f, ms * .25f, Theme.mix(b, 0xFFFFFFFF, .5f)); Draw.rect(mxx + ms * .1f, myy + ms * .08f, ms * .17f, ms * .17f, Theme.mix(b, 0xFFFFFFFF, .55f));
        float[] q = {.030f, .042f, .060f}, base = {.60f, .71f, .84f}, amp = {.17f, .15f, .13f}; for (int l = 0; l < 3; l++) { float s = Math.max(5, h * q[l]), off = px * (18 + l * 26) + t * (.5f + l * .5f); int i0 = (int) Math.floor(off / s) - 1, body = Theme.mix(0xFF0B0616, a, .30f - l * .11f), top = Theme.mix(body, b, .42f - l * .08f);
            for (int i = i0; i * s - off < w + s; i++) { float y = Math.round((h * (base[l] - hill(i, l * 900) * amp[l]) - py * (6 + l * 6)) / s) * s, x = i * s - off; Draw.rect(x, y, s + .13f, h - y + 1, body); Draw.rect(x, y, s + .13f, s * .22f, top); if (l == 2 && hash(i * 7 + 5) > .8f) { Draw.rect(x - s * .5f, y - s * 1.1f, s * 2, s * 1.1f, Theme.mix(body, a, .34f)); Draw.rect(x, y - s * 1.7f, s, s * .6f, Theme.mix(body, a, .46f)); Draw.rect(x - s * .1f, y - s * .7f, s * .22f, s * .22f, b); } } }
    }
}
