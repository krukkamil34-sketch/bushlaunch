package pl.bushstar.client;

/** Kolory i styl klienta – sterowane modułem Client Theme. */
public final class Theme {
    private Theme() {}
    public static final int[][] SETS = {{0xFF9B4DFF, 0xFFD65CFF}, {0xFF7A5CFF, 0xFF4CC9FF}, {0xFFE0479E, 0xFFFF8A5C}, {0xFF2EC98B, 0xFFA8E05F}, {0xFFE5484D, 0xFFFF9F43}, {0xFFB9B4C7, 0xFFF3EFFC}};
    public static int accent() { return Mods.theme.set.v < SETS.length ? SETS[Mods.theme.set.v][0] : Mods.theme.a.v | 0xFF000000; }
    public static int accent2() { return Mods.theme.set.v < SETS.length ? SETS[Mods.theme.set.v][1] : Mods.theme.b.v | 0xFF000000; }
    public static float radius() { return Mods.theme.round.f(); }
    public static boolean pixel() { return Mods.theme.font.v == 1; }
    public static float speed() { return Mods.theme.anim.v ? 1 : 0; }
    public static final int TEXT = 0xFFF4F0FC, DIM = 0xFFA79BC0, FAINT = 0xFF6F6488, LINE = 0xFF2A1F40, CARD = 0xFF19112A, CARD2 = 0xFF231838, BG = 0xFF0E0818, BAD = 0xFFFF6B7A, OK = 0xFF56D79A;

    public static int fade(int c, float k) { return Math.round((c >>> 24) * k) << 24 | c & 0xFFFFFF; }
    public static int mix(int a, int b, float t) {
        t = Math.max(0, Math.min(1, t)); int r = 0;
        for (int s = 0; s < 32; s += 8) { int x = a >>> s & 255, y = b >>> s & 255; r |= Math.round(x + (y - x) * t) << s; }
        return r;
    }
    /** Animacja: przesuwa wartość do celu; przy wyłączonych animacjach od razu. */
    public static float ease(float now, float to, float dt, float rate) { if (speed() == 0) return to; float n = to + (now - to) * (float) Math.exp(-rate * dt); return Math.abs(n - to) < .002f ? to : n; }
}
