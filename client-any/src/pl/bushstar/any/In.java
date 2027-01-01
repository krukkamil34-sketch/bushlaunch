package pl.bushstar.any;

import java.nio.*;
import java.util.*;
import pl.bushstar.any.mc.*;

/** Klawiatura i mysz. Gdy menu klienta jest otwarte, gra nie dostaje zdarzeń; gdy zamknięte – dostaje wszystkie bez zmian. */
public final class In {
    private In() {}
    /** Różnice między GLFW, SDL i LWJGL 2. */
    public interface Api { void start() throws Exception; void size(int[] wh); boolean grabbed(); void grab(boolean v); boolean focused(); String clip() throws Exception; void clip(String s) throws Exception; void ints(int p, IntBuffer b); void bools(int p, ByteBuffer b); void poll(); void opened(); }
    private static final boolean DEBUG = Boolean.getBoolean("bush.debug");
    public static Api api; private static final boolean[] down = new boolean[1100], game = new boolean[1100]; private static boolean was, lost, first = true; static double dx, dy, gx, gy;
    static MinecraftClient mc() { return MinecraftClient.getInstance(); }
    /** Gracz ukrył interfejs klawiszem F1 – dla wersji, w których gra nie zdradza tego w opcjach. */ static boolean noHud;
    /** Minecraft do 1.12.2, także na telefonie, gdzie stare wersje rysują przez GLFW. */ static boolean old;
    public static boolean menu() { return mc().currentScreen != null; }
    public static boolean down(int k) { return k >= 0 && k < down.length && down[k]; }

    /** Zwraca true, gdy zdarzenie ma dostać gra. a: 1 – wciśnięcie, 0 – puszczenie, 2 – powtórzenie. */
    static boolean key(int k, int s, int a, int m) {
        if (DEBUG) Bush.info("klawisz " + k + " " + a + " mysz " + api.grabbed() + " menu " + menu());
        if (k < 0 || k >= down.length) return !menu(); down[k] = a != 0;
        if (k >= 290 && k <= 314 && mc().currentScreen instanceof pl.bushstar.any.ui.BushTitle) return true; // F11 i zrzut ekranu działają też w menu głównym
        if (menu()) { if (a != 0) { if (k >= 1000) return false; mc().currentScreen.keyPressed(k, s, m); return false; } if (game[k]) { game[k] = false; return true; } return false; }
        boolean g = api.grabbed(); if (a == 1 && g && k == Config.menuKey) { Bush.open(); return false; }
        if (a == 1 && g && k == 290 && !down[292]) noHud = !noHud;
        if (a != 2 && (g || a == 0)) Bush.key(k, a); if (menu()) return false; game[k] = a != 0; return true;
    }
    static boolean ch(int c) { if (!menu()) return true; if (c < 65536) mc().currentScreen.charTyped((char) c, 0); return false; }
    static boolean button(int b, int a) {
        int k = 1000 + b; if (menu()) { down[k] = a != 0; Screen s = mc().currentScreen; double[] p = pos(); if (a == 1) s.mouseClicked(p[0], p[1], b); else s.mouseReleased(p[0], p[1], b); held = a == 1 ? b : -1; if (a == 0 && game[k]) { game[k] = false; return true; } return false; }
        if (a == 1 && b < 2 && api.grabbed()) Mods.Cps.click(b); if (b < 2) { down[k] = a != 0; game[k] = a != 0; return true; } return key(k, 0, a, 0);
    } private static int held = -1;
    private static double[] pos() { MinecraftClient.Window w = mc().getWindow(); return new double[]{mc().mouse.x * w.sw / Math.max(1, w.w), mc().mouse.y * w.sh / Math.max(1, w.h)}; }
    /** x, y w pikselach obrazu. */
    static boolean move(double x, double y) { if (!menu()) return true; double[] o = pos(); mc().mouse.x = x; mc().mouse.y = y; double[] p = pos(); if (held >= 0) mc().currentScreen.mouseDragged(p[0], p[1], held, p[0] - o[0], p[1] - o[1]); return false; }
    static boolean wheel(double v) { if (menu()) { double[] p = pos(); mc().currentScreen.mouseScrolled(p[0], p[1], 0, v); return false; } return !Mods.zoom.scroll(v); }

    public static void open() { was = api.grabbed(); lost = false; held = -1; for (int k = 0; k < game.length; k++) if (game[k] && release != null) { game[k] = false; release(k); } if (was) api.grab(false); mc().mouse.x = mc().getWindow().w / 2.0; mc().mouse.y = mc().getWindow().h / 2.0; api.opened(); }
    /** Oddaje grze puszczenie klawisza; null – gra dostanie prawdziwe zdarzenie, gdy gracz go puści. */ static java.util.function.IntConsumer release; private static void release(int k) { try { release.accept(k); } catch (Throwable t) { Bush.log("Puszczenie klawisza", t); } }
    /** Mysz wraca do gry, chyba że w międzyczasie okno straciło fokus i gra sama się zatrzymała. */
    public static void close() { held = -1; Boolean gui = Game.gui(); if (was && (gui == null ? !lost : !gui)) api.grab(true); Bush.settle = 3; }
    static void frame() { if (menu() && !api.focused()) lost = true; }
}
