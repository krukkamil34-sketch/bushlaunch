package pl.bushstar.any;

import pl.bushstar.any.boot.Boot;

/** Kamera Freelook: ruch myszy obraca widok, a postać zostaje tak, jak stała. */
final class Look {
    private Look() {}
    static boolean on, invert; static float yaw, pitch; private static Object was;
    static void init() { Boot.ops((y, p) -> on ? yaw : y, (y, p) -> on ? pitch : p, (x, y) -> { if (!on) return x; turn(x * .15, y * .15); return 0; }, (x, y) -> on ? 0 : y); }
    private static void turn(double x, double y) { yaw += (float) x; pitch = Math.max(-90, Math.min(90, pitch + (float) (invert ? -y : y))); }
    static boolean can() { return Old.body && In.api instanceof In2 || Boot.cam && Boot.turn && Game.view() != null; }
    static void start() { if (on || Game.player() == null) return; float y = Game.yaw(), p = Game.pitch(); if (Float.isNaN(y + p)) return; yaw = y; pitch = p; was = Game.view(); if (was == null || !Game.view(null)) return; on = true; }
    static void stop() { if (!on) return; on = false; if (Boolean.getBoolean("bush.debug")) Bush.info("freelook " + yaw + " " + pitch + " postac " + Game.yaw() + " " + Game.pitch()); Old.back(); Game.view(was); }
    /** Minecraft do 1.12.2: gra czyta mysz tuż przed rysowaniem świata, więc na czas tej jednej klatki postać dostaje kierunek kamery. */
    static void old(int dx, int dy) { float f = Old.sens() * .6f + .2f, k = f * f * f * 8 * .15f; turn(dx * k, -dy * k * (Old.inverted() ? -1 : 1)); Old.lend(yaw, pitch); }
}
