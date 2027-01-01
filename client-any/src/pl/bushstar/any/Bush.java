package pl.bushstar.any;

import java.nio.file.*;
import java.util.*;
import pl.bushstar.any.mc.*;
import pl.bushstar.any.ui.*;

/** Klient w edycji dla każdej wersji: rysuje swoje menu i HUD na gotowej klatce, tuż przed jej pokazaniem. */
public final class Bush implements Runnable {
    public static final String VERSION = "1.2.0"; public static String MC = "?", USER = "", FACE = "", UPDATE = ""; public static boolean ready; static Path dir;
    private static final Set<String> logged = new HashSet<>(); public static final float[] frames = new float[240]; public static int frame; private static long lastFrame, tickAt, shownAt; private static int fps, count; static int settle; public static boolean inGame;
    private final DrawContext c = new DrawContext(); private final int[] wh = new int[2]; private boolean hello;
    public static MinecraftClient mc() { return MinecraftClient.getInstance(); }
    public static void info(String s) { System.out.println("[BushClient] " + s); }
    public static void log(String m, Throwable t) { synchronized (logged) { if (logged.size() > 100 || !logged.add(m)) return; } info(m + (t == null ? "" : ": " + t)); if (t != null) t.printStackTrace(System.out); }
    public static Set<String> logged() { return logged; }

    public Bush(Properties p, String kind) throws Exception {
        MC = p.getProperty("version", "?"); dir = Paths.get(p.getProperty("dir", ".")); L.game = p.getProperty("lang", "pl"); USER = p.getProperty("user", ""); FACE = p.getProperty("face", ""); UPDATE = p.getProperty("update", "");
        In.api = kind.equals("lwjgl2") ? new In2() : kind.equals("sdl") ? (In.Api) Class.forName("pl.bushstar.any.InSdl").getConstructor().newInstance() : (In.Api) Class.forName("pl.bushstar.any.InGlfw").getConstructor().newInstance();
        In.old = In.api instanceof In2 || MC.matches("1\\.(\\d|1[0-2])(\\..*)?"); Look.init(); In.api.start(); Game.start(p.getProperty("mappings", "")); Mods.init(); Config.load(); ready = true; info(VERSION + " (" + kind + ") - modulow: " + Mods.ALL.size());
        Runtime.getRuntime().addShutdownHook(new Thread(() -> { try { Config.save(); } catch (Throwable t) { /* zamykanie gry */ } }));
    }
    public static int fps() { return fps; }
    private boolean ours; private long doneAt, lastLoad; private boolean noLoad;
    /** Menu główne: pojawia się, gdy gra pokazuje swój ekran tytułowy, i znika razem z nim. */
    private void title(MinecraftClient mc) {
        boolean t = Mods.mainMenu.active() && Title.open(); if (t) { inGame = false; mc.player = mc.world = null; }
        if (t && mc.currentScreen == null) { ours = true; mc.setScreen(new BushTitle()); } else if (!t && ours) { ours = false; mc.setScreen(null); }
    }
    /** Ekran ładowania: prawdziwy postęp gry; po zakończeniu płynnie znika. */
    private float loading(long now) {
        if (noLoad || !Mods.mainMenu.active() || !Mods.mainMenu.load.v) return -1; Object o = Game.overlay(); if (o == null) { if (doneAt == 0 && lastLoad != 0 && now - lastLoad < 500) doneAt = now; lastLoad = 0; return doneAt != 0 && now - doneAt < 900 ? 1 : (doneAt = 0) - 1; }
        float p = Game.progress(o); if (p < 0) return -1; lastLoad = now; if (Game.fading(o)) { if (doneAt == 0) doneAt = now; } else doneAt = 0; return p;
    }
    public void run() {
        Old.back();
        frame(); long now = System.currentTimeMillis(); count++; if (now - shownAt >= 1000) { if (shownAt != 0) fps = Math.round(count * 1000f / (now - shownAt)); count = 0; shownAt = now; }
        In.api.size(wh); int w = wh[0], h = wh[1]; if (w < 64 || h < 64) return; int s = Math.max(1, (int) (Math.min(w / 640f, h / 360f) + .7f)); MinecraftClient mc = mc(); MinecraftClient.Window win = mc.getWindow(); win.w = w; win.h = h; win.sw = (w + s - 1) / s; win.sh = (h + s - 1) / s;
        Game.refresh(); In.api.poll(); In.frame(); boolean g = In.api.grabbed(); if (settle > 0) settle--; title(mc); if (mc.currentScreen == null) inGame = Game.known ? Game.player() != null : g || settle > 0; mc.player = inGame ? this : null; mc.world = mc.player;
        if (now - tickAt >= 50) { tickAt = now; tick(g); }
        Screen scr = mc.currentScreen; boolean hud = inGame && !(scr instanceof Ui) && !Game.hideGui() && !Boolean.TRUE.equals(Game.gui()) && (Game.known || g || settle > 0); long nt = System.nanoTime() / 1000000; float load = loading(nt); if (!hud && scr == null && load < 0) { Gl.fresh = true; Mods.dynamic.guard(Mods.dynamic::pace); return; }
        try { Gl.begin(w, h); if (hud && g && Mods.blur.active()) Mods.blur.guard(() -> Mods.blur.frame(w, h)); else Gl.fresh = true;
            c.begin(win.sw, win.sh, s, w, h); if (hud) { for (HudModule m : Mods.HUD) if (m.active()) m.render(c, win.sw, win.sh, false); if (Mods.cross.active() && g) Mods.cross.guard(() -> Mods.cross.draw(c)); if (Mods.zoom.active()) Mods.zoom.guard(() -> Mods.zoom.overlay(c, win.sw, win.sh)); Toast.draw(c, win.sw, win.sh - 52); }
            scr = mc.currentScreen; if (scr != null) { scr.width = win.sw; scr.height = win.sh; scr.render(c, 0, 0, 1); } if (load >= 0) try { Loading.draw(c, load, doneAt == 0 ? -1 : doneAt); } catch (Throwable t) { noLoad = true; log("Ekran ladowania", t); } c.draw(); Gl.noScissor();
        } catch (java.io.IOException e) { throw new IllegalStateException(e); } finally { Gl.end(); }
        Mods.dynamic.guard(Mods.dynamic::pace);
    }
    private void tick(boolean g) {
        for (Module m : Mods.ALL) if (m.active()) m.guard(m::tick); if (g && !hello && !Config.state.has("hello")) { hello = true; Config.state.addProperty("hello", true); Config.dirty(); Toast.show("Bush Client", L.t("Prawy Shift otwiera menu klienta", "Right Shift opens the client menu")); } Config.autosave();
    }
    static void key(int k, int a) {
        if (!ready) return; boolean d = a == 1; for (Module m : Mods.ALL) { if (m.key == k && k != 0) m.guard(() -> m.pressed(d)); if (d && m.active()) for (Setting s : m.settings) if (s instanceof Setting.Key) { Setting.Key q = (Setting.Key) s; if (q.v == k && k != 0) m.guard(q.action); } } if (d) Mods.autoText.guard(() -> Mods.autoText.key(k));
    }
    public static void open() { mc().setScreen(new BushScreen(null)); }
    public static void click() {} public static void ping(String s, float p) {}
    public static void say(String s) { s = s.trim(); if (s.length() > 250) s = s.substring(0, 250); if (!s.isEmpty() && !Game.say(s)) Toast.show("Bush Client", L.t("Czat nie jest dostępny w tej wersji gry", "Chat is not available in this game version")); }
    public static float frameMs() { return frames[(frame + frames.length - 1) % frames.length]; }
    public static int low() { float[] f = frames.clone(); Arrays.sort(f); int n = Math.max(1, f.length / 100); float s = 0; for (int i = 0; i < n; i++) s += f[f.length - 1 - i]; return s <= 0 ? 0 : Math.round(1000 * n / s); }
    public static void frame() { long n = System.nanoTime(); if (lastFrame != 0) { frames[frame] = Math.min(1000, (n - lastFrame) / 1e6f); frame = (frame + 1) % frames.length; } lastFrame = n; }
}
