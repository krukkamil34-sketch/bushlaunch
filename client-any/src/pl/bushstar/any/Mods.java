package pl.bushstar.any;

import java.util.*;
import java.util.function.Supplier;
import pl.bushstar.any.Module.Cat;
import pl.bushstar.any.mc.*;
import pl.bushstar.any.ui.*;

/** Moduły, które działają bez moda. Zależne od danych z gry sprawdzają, czy dana wersja je udostępnia. */
public final class Mods {
    private Mods() {}
    public static final List<Module> ALL = new ArrayList<>(); public static final List<HudModule> HUD = new ArrayList<>();
    private static <T extends Module> T reg(T m, String need) { m.need = need; ALL.add(m); if (m instanceof HudModule) HUD.add((HudModule) m); return m; }
    static void init() {}
    private static MinecraftClient mc() { return Bush.mc(); }
    //KEYNAMES
    private static String f(String p, Object... a) { return String.format(Locale.ROOT, p, a); }

    private static class Lines extends HudModule {
        final Supplier<String[]> real; final String[] demo;
        Lines(Cat c, String id, String icon, String pl, String en, String dpl, String den, int ax, int ay, float dx, float dy, Supplier<String[]> s, String... demo) { super(c, id, icon, pl, en, dpl, den, ax, ay, dx, dy); real = s; this.demo = demo; }
        protected void draw(DrawContext c, boolean edit) { String[] v = real.get(); if (v == null || v.length == 0) { if (!edit) return; v = demo; } lines(v); }
    }
    // ---- HUD ----
    public static final Module fps = reg(new Lines(Cat.HUD, "fps", "gauge", "Licznik FPS", "FPS Counter", "Liczba klatek na sekundę.", "Frames per second.", 0, 0, 6, 6, () -> new String[]{"FPS|" + Bush.fps()}, "FPS|240").on(), "");
    public static final class Cps extends Lines {
        private static final Deque<Long> l = new ArrayDeque<>(), r = new ArrayDeque<>();
        Cps() { super(Cat.HUD, "cps", "mouse-pointer-click", "Licznik CPS", "CPS Counter", "Kliknięcia na sekundę lewym i prawym przyciskiem.", "Clicks per second for both buttons.", 0, 0, 6, 26, () -> new String[]{"CPS|" + left() + " · " + right()}, "CPS|9 · 0"); }
        public static void click(int b) { (b == 0 ? l : r).add(System.currentTimeMillis()); } private static int count(Deque<Long> q) { long n = System.currentTimeMillis(); while (!q.isEmpty() && n - q.peek() > 1000) q.poll(); return q.size(); } static int left() { return count(l); } static int right() { return count(r); }
    }
    public static final Cps cps = reg(new Cps(), "");
    public static final class Keys extends HudModule {
        final Setting.Bool mouse = bool("mouse", "Przyciski myszy z CPS", "Mouse buttons with CPS", true), space = bool("space", "Spacja", "Space bar", true); public final Setting.Col hit = col("hit", "Kolor wciśniętego klawisza", "Pressed key color", 0xD99B4DFF); private final float[] glow = new float[7]; private long last;
        Keys() { super("keystrokes", "keyboard", "Klawisze", "Keystrokes", "Podgląd WASD, spacji i kliknięć.", "Shows WASD, space and clicks.", 0, 1, 6, 0); }
        private void key(int i, int k, String s, String sub, float x, float y, float w, float h, float dt) { glow[i] = Theme.ease(glow[i], In.down(k) ? 1 : 0, dt, 22); if (box.v) Draw.round(x, y, w, h, Theme.radius(), Theme.mix(back.v, hit.v, glow[i])); else if (glow[i] > 0) Draw.round(x, y, w, h, Theme.radius(), Theme.fade(hit.v, glow[i])); Draw.center(s, x + w / 2, y + (sub == null ? h / 2 - 4.5f : h / 2 - 8), 9, color.v, Draw.BOLD); if (sub != null) Draw.center(sub, x + w / 2, y + h / 2 + 1.5f, 6.5f, Theme.fade(color.v, .7f), Draw.BODY); }
        protected void draw(DrawContext c, boolean e) { long n = System.nanoTime(); float dt = Math.min(.1f, (n - last) / 1e9f), y = 44; last = n; w = 64; key(0, 87, "W", null, 22, 0, 20, 20, dt); key(1, 65, "A", null, 0, 22, 20, 20, dt); key(2, 83, "S", null, 22, 22, 20, 20, dt); key(3, 68, "D", null, 44, 22, 20, 20, dt); if (mouse.v) { key(4, 1000, "L", Cps.left() + " CPS", 0, y, 31, 20, dt); key(5, 1001, L.t("P", "R"), Cps.right() + " CPS", 33, y, 31, 20, dt); y += 22; } if (space.v) { glow[6] = Theme.ease(glow[6], In.down(32) ? 1 : 0, dt, 22); if (box.v) Draw.round(0, y, 64, 10, Theme.radius(), Theme.mix(back.v, hit.v, glow[6])); Draw.round(20, y + 4, 24, 2, 1, color.v); y += 12; } h = y - 2; }
    }
    public static final Keys keys = reg(new Keys(), "");
    public static final class Coords extends HudModule {
        final Setting.Bool nether = bool("nether", "Przelicznik na Nether", "Nether conversion", true), inline = bool("inline", "W jednym wierszu", "Single line", false);
        Coords() { super("coords", "map-pin", "Współrzędne", "Coordinates", "Pozycja i przelicznik na Nether.", "Position and Nether conversion.", 0, 0, 6, 46); on(); }
        protected void draw(DrawContext c, boolean e) { double[] p = Game.pos(); if (p == null) { if (!e) return; p = new double[]{128, 64, -342}; } List<String> r = new ArrayList<>(); if (inline.v) r.add(f("XYZ|%.0f / %.0f / %.0f", p[0], p[1], p[2])); else { r.add(f("X|%.1f", p[0])); r.add(f("Y|%.1f", p[1])); r.add(f("Z|%.1f", p[2])); } String d = Game.dim(); if (nether.v && d.endsWith("overworld")) r.add(f("Nether|%.0f / %.0f", p[0] / 8, p[2] / 8)); if (nether.v && d.endsWith("the_nether")) r.add(f(L.t("Świat", "Overworld") + "|%.0f / %.0f", p[0] * 8, p[2] * 8)); lines(r.toArray(new String[0])); }
    }
    public static final Coords coords = reg(new Coords(), "pos");
    public static final class Compass extends HudModule {
        final Setting.Bool deg = bool("deg", "Pokaż stopnie", "Show degrees", true); final Setting.Num span = num("span", "Szerokość", "Width", 180, 100, 320, 10, "");
        Compass() { super("direction", "compass", "Kompas", "Direction HUD", "Pasek z kierunkami świata i stopniami.", "A bar with compass directions and degrees.", 1, 0, 0, 6); }
        protected void draw(DrawContext c, boolean e) {
            float yaw = Game.yaw(); if (Float.isNaN(yaw)) { if (!e) return; yaw = 200; } w = span.f(); h = deg.v ? 24 : 16; box(); yaw = ((yaw + 180) % 360 + 360) % 360; String[] d = L.polish() ? new String[]{"PN", "PN-WSCH", "WSCH", "PD-WSCH", "PD", "PD-ZACH", "ZACH", "PN-ZACH"} : new String[]{"N", "NE", "E", "SE", "S", "SW", "W", "NW"};
            for (int a = 0; a < 360; a += 15) { float o = ((a - yaw) % 360 + 540) % 360 - 180, x = w / 2 + o * (w / 150), k = 1 - Math.abs(o) / 72; float half = a % 45 == 0 ? Draw.width(d[a / 45], a % 90 == 0 ? 9 : 6.5f, a % 90 == 0 ? Draw.BOLD : Draw.BODY) / 2 : 1; if (k <= .05f || x < half + 4 || x > w - half - 4) continue; if (a % 45 == 0) { boolean main = a % 90 == 0; Draw.center(d[a / 45], x, main ? 3.5f : 4.5f, main ? 9 : 6.5f, Theme.fade(a == 0 ? Theme.accent2() : color.v, Math.min(1, k * 1.6f)), main ? Draw.BOLD : Draw.BODY); } else Draw.rect(x - .4f, 5, .8f, 6, Theme.fade(color.v, k * .5f)); }
            Draw.rect(w / 2 - .5f, 0, 1, 3, Theme.accent()); if (deg.v) Draw.center(Math.round(yaw) % 360 + "°", w / 2, 14.5f, 7.5f, Theme.fade(color.v, .75f), Draw.BODY);
        }
    }
    public static final Compass compass = reg(new Compass(), "yaw");
    public static final Module ping = reg(new Lines(Cat.HUD, "ping", "wifi", "Ping", "Ping Display", "Opóźnienie do serwera.", "Latency to the server.", 0, 0, 62, 6, () -> { if (Game.local()) return new String[]{"Ping|" + L.t("lokalnie", "local")}; int p = Game.ping(); return p < 0 ? null : new String[]{"Ping|" + (p == 0 ? "–" : p + " ms")}; }, "Ping|24 ms"), "ping");
    public static final class Armor extends HudModule {
        final Setting.Bool hand = bool("hand", "Przedmiot w ręce", "Held item", true); final Setting.Mode show = mode("show", "Wytrzymałość", "Durability", 0, "Liczba|Procent", "Number|Percent"); private String[][] now = new String[5][];
        Armor() { super("armor", "shield", "Stan zbroi", "Armor Status", "Wytrzymałość zbroi i przedmiotu w ręce.", "Durability of armor and the held item.", 2, 2, 6, 6); on(); } protected void tick() { String[] s = {"HEAD", "CHEST", "LEGS", "FEET", "MAINHAND"}; for (int i = 0; i < 5; i++) now[i] = i < 4 || hand.v ? Game.stack(s[i]) : null; }
        protected void draw(DrawContext c, boolean e) { String[][] v = now; boolean any = false; for (String[] s : v) any |= s != null; if (!any) { if (!e) return; v = new String[][]{{L.t("Hełm", "Helmet"), "300", "363", "1"}, {L.t("Napierśnik", "Chestplate"), "420", "528", "1"}}; } float y = 3.5f, m = 0; for (String[] s : v) if (s != null) { m = Math.max(m, Draw.width(Draw.cut(s[0], 90, 8, Draw.BODY), 8, Draw.BODY)); y += 11; } w = m + 44; h = y + 1.5f; box(); y = 3.5f; for (String[] s : v) if (s != null) { int left = Integer.parseInt(s[1]), max = Integer.parseInt(s[2]); float q = max > 0 ? left / (float) max : 1; Draw.text(Draw.cut(s[0], 90, 8, Draw.BODY), 6, y, 8, Theme.fade(color.v, .75f), Draw.BODY); Draw.right(max <= 0 ? "×" + s[3] : show.v == 0 ? s[1] : Math.round(q * 100) + "%", w - 6, y, 8.5f, q > .5f ? color.v : q > .2f ? 0xFFFFC857 : Theme.BAD, Draw.BOLD); y += 11; } }
    }
    public static final Armor armor = reg(new Armor(), "armor");
    public static final class Potions extends HudModule {
        private List<String[]> now = new ArrayList<>(); Potions() { super("potions", "flask-conical", "Efekty mikstur", "Potion Effects", "Lista efektów z poziomem i czasem.", "Active effects with level and time.", 2, 0, 6, 34); } protected void tick() { now = Game.effects(); } private static String roman(int a) { return a > 0 && a < 10 ? " " + new String[]{"II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"}[a - 1] : a >= 10 ? " " + (a + 1) : ""; }
        protected void draw(DrawContext c, boolean e) { List<String[]> l = now; if (l.isEmpty()) { if (!e) return; l = Arrays.asList(new String[]{L.t("Szybkość", "Speed"), "84", "1"}, new String[]{L.t("Siła", "Strength"), "8", "0"}); } List<String> r = new ArrayList<>(); for (String[] s : l) { int t = Integer.parseInt(s[1]); r.add(s[0] + roman(Integer.parseInt(s[2])) + "|" + (t < 0 ? "–" : t / 60 + ":" + f("%02d", t % 60))); } lines(r.toArray(new String[0])); }
    }
    public static final Potions potions = reg(new Potions(), "fx");
    public static final class Clock extends HudModule {
        final Setting.Bool sec = bool("sec", "Sekundy", "Seconds", false), h12 = bool("h12", "Format 12-godzinny", "12-hour format", false), world = bool("world", "Czas w świecie", "World time", false); Clock() { super("clock", "clock", "Zegar", "Clock", "Godzina z komputera i pora dnia w świecie.", "System time and the in-world time.", 2, 0, 6, 6); }
        protected void draw(DrawContext c, boolean e) { String a = java.time.LocalTime.now().format(java.time.format.DateTimeFormatter.ofPattern((h12.v ? "h:mm" : "HH:mm") + (sec.v ? ":ss" : "") + (h12.v ? " a" : ""), Locale.ENGLISH)); long t = world.v ? Game.time() : -1; if (t < 0) { lines(a); return; } t = (t + 6000) % 24000; lines(L.t("Godzina", "Time") + "|" + a, L.t("Świat", "World") + "|" + f("%02d:%02d", t / 1000, t % 1000 * 60 / 1000)); }
    }
    public static final Clock clock = reg(new Clock(), "");

    // ---- wydajność ----
    private static long mb(long b) { return b >> 20; } public static long used() { Runtime r = Runtime.getRuntime(); return mb(r.totalMemory() - r.freeMemory()); } public static long maxMem() { return mb(Runtime.getRuntime().maxMemory()); }
    public static final class Mem extends HudModule { final Setting.Bool bar = bool("bar", "Pasek", "Bar", true); Mem() { super(Cat.PERF, "memory", "memory-stick", "Pamięć", "Memory Display", "Użycie pamięci przydzielonej grze.", "Memory used by the game.", 0, 0, 6, 110); } protected void draw(DrawContext c, boolean e) { long u = used(), m = maxMem(); lines("RAM|" + u + " / " + m + " MB"); if (bar.v) { float q = u / (float) m; Draw.round(6, h - 3, w - 12, 1.5f, .75f, Theme.fade(color.v, .15f)); Draw.round(6, h - 3, (w - 12) * q, 1.5f, .75f, q > .85f ? Theme.BAD : Theme.accent()); } } }
    public static final Mem memory = reg(new Mem(), "");
    public static void graph(float x, float y, float w, float h, int n) { float max = 20; for (float v : Bush.frames) max = Math.max(max, Math.min(100, v)); float bw = w / n; for (int i = 0; i < n; i++) { float v = Bush.frames[((Bush.frame - n + i) % Bush.frames.length + Bush.frames.length) % Bush.frames.length], q = Math.min(1, v / max) * h; Draw.rect(x + i * bw, y + h - q, Math.max(.5f, bw - .25f), q, v > 50 ? Theme.BAD : v > 25 ? 0xFFFFC857 : Theme.accent()); } Draw.rect(x, y + h - 16.7f / max * h, w, .4f, 0x40FFFFFF); }
    public static final class Perf extends HudModule { final Setting.Bool graph = bool("graph", "Wykres czasu klatek", "Frame time graph", true); Perf() { super(Cat.PERF, "perfhud", "activity", "Panel wydajności", "Performance HUD", "FPS, najgorszy 1%, czas klatki i wykres.", "FPS, 1% low, frame time and a graph.", 2, 1, 6, 0); } protected void draw(DrawContext c, boolean e) { w = 118; String[][] r = {{"FPS", "" + Bush.fps()}, {L.t("Najgorszy 1%", "1% low"), "" + Bush.low()}, {L.t("Czas klatki", "Frame time"), f("%.1f ms", Bush.frameMs())}}; h = 40 + (graph.v ? 28 : 0); box(); float y = 4; for (String[] s : r) { Draw.text(s[0], 6, y, 8, Theme.fade(color.v, .62f), Draw.BODY); Draw.right(s[1], w - 6, y, 8.5f, color.v, Draw.BOLD); y += 11; } if (graph.v) graph(6, y + 1, w - 12, 24, 80); } }
    public static final Perf perf = reg(new Perf(), "");
    public static final class Chunk extends HudModule { Chunk() { super(Cat.PERF, "chunks", "grid-3x3", "Chunki", "Chunk Display", "Numer chunka i pozycja w chunku.", "Chunk number and position in it.", 0, 2, 6, 30); } protected void draw(DrawContext c, boolean e) { double[] p = Game.pos(); if (p == null) { if (!e) return; p = new double[]{132, 0, -342}; } int x = (int) Math.floor(p[0]), z = (int) Math.floor(p[2]); lines("Chunk|" + (x >> 4) + ", " + (z >> 4), L.t("Pozycja", "Position") + "|" + (x & 15) + ", " + (z & 15)); } }
    public static final Chunk chunks = reg(new Chunk(), "pos");
    public static final class Dynamic extends Module { final Setting.Num away = num("away", "Limit w tle", "Limit in background", 15, 5, 60, 1, " FPS"); private long at; Dynamic() { super(Cat.PERF, "dynamicfps", "timer", "Dynamiczny FPS", "Dynamic FPS", "Ogranicza klatki, gdy okno gry jest w tle.", "Limits frames when the game is in the background."); on(); }
        void pace() { long n = System.nanoTime(); if (active() && !In.api.focused()) { long left = (long) (1e9 / away.v) - (n - at); if (left > 0) try { Thread.sleep(Math.min(200, left / 1000000)); } catch (InterruptedException e) { Thread.currentThread().interrupt(); } } at = System.nanoTime(); } }
    public static final Dynamic dynamic = reg(new Dynamic(), "");

    // ---- wygląd ----
    public static final class Blur extends Module { final Setting.Num power = num("power", "Siła", "Strength", 45, 10, 90, 5, "%"); private long last; Blur() { super(Cat.VISUAL, "motionblur", "wind", "Rozmycie ruchu", "Motion Blur", "Łączy kolejne klatki, dając wrażenie płynności. Obejmuje też interfejs gry.", "Blends consecutive frames, including the game's interface."); } void frame(int w, int h) { long n = System.nanoTime(); float dt = Math.min(.25f, (n - last) / 1e9f); last = n; if (dt >= .25f) Gl.fresh = true; Gl.blur(w, h, (float) Math.pow(power.f() / 100, dt * 60)); } }
    public static final Blur blur = reg(new Blur(), "");
    //CROSS
    public static final Cross cross = reg(new Cross(), "");
    public static final class Zoom extends Module {
        final Setting.Num power = num("power", "Przybliżenie", "Zoom", 4, 1.5, 10, .5, "×"); final Setting.Bool smooth = bool("smooth", "Płynne przejście", "Smooth transition", true), wheel = bool("wheel", "Kółko zmienia przybliżenie", "Scroll changes zoom", true), info = bool("info", "Pokaż wartość", "Show value", true); private boolean held; private float k = 1, extra = 1; private Object was; private long last;
        Zoom() { super(Cat.VISUAL, "zoom", "zoom-in", "Zoom", "Zoom", "Przybliża widok po przytrzymaniu klawisza.", "Zooms in while the key is held."); on(); bind(67); } protected void pressed(boolean d) { if (!active()) return; held = d && Game.can("fov"); if (d) extra = 1; } protected void disabled() { held = false; restore(); }
        private void restore() { if (was != null && Game.setOpt("fov", was)) was = null; k = 1; }
        void step() { long n = System.nanoTime(); float dt = Math.min(.1f, (n - last) / 1e9f), to = held && !In.menu() && In.api.grabbed() ? Math.max(1.1f, power.f() * extra) : 1; last = n; if (to == 1 && was == null) { k = 1; return; } if (was == null) { was = Game.getOpt("fov"); if (!(was instanceof Number)) { was = null; held = false; return; } } k = smooth.v && In.api.grabbed() ? k + (to - k) * (1 - (float) Math.exp(-16 * dt)) : to; if (to == 1 && k < 1.02f) { restore(); return; } double b = ((Number) was).doubleValue(), v = Math.toDegrees(2 * Math.atan(Math.tan(Math.toRadians(b) / 2) / k)); Game.setOpt("fov", was instanceof Integer ? (Object) (int) Math.max(1, Math.round(v)) : (Object) v); }
        public boolean scroll(double v) { if (!active() || !held || !wheel.v) return false; extra = Math.max(.3f, Math.min(6, extra * (v > 0 ? 1.15f : 1 / 1.15f))); return true; }
        void overlay(DrawContext c, int W, int H) { step(); if (!info.v || k < 1.05f) return; Draw.begin(c); String s = f("%.1f×", k); float w = Draw.width(s, 8.5f, Draw.BOLD) + 12; Draw.round((W - w) / 2, H / 2f + 22, w, 14, 7, 0x8C120B1F); Draw.center(s, W / 2f, H / 2f + 24.5f, 8.5f, Theme.TEXT, Draw.BOLD); }
        protected void tick() { if (was != null && (In.menu() || !In.api.grabbed())) { held = false; restore(); } }
    }
    public static final Zoom zoom = reg(new Zoom(), "fov");
    public static final class Freelook extends Module {
        final Setting.Mode how = mode("how", "Działanie klawisza", "Key behavior", 0, "Przytrzymaj|Przełącz", "Hold|Toggle"); final Setting.Bool invert = bool("invert", "Odwróć górę i dół", "Invert up and down", false);
        Freelook() { super(Cat.VISUAL, "freelook", "eye", "Freelook", "Freelook", "Rozglądasz się wokół postaci bez obracania jej. Niektóre serwery tego zabraniają – sprawdź regulamin.", "Look around without turning your character. Some servers forbid it – check the rules."); on(); bind(342); }
        protected void pressed(boolean d) { if (!active()) return; if (how.v == 1) { if (d) { if (Look.on) Look.stop(); else go(); } } else if (d) go(); else Look.stop(); }
        private void go() { Look.invert = invert.v; Look.start(); } protected void disabled() { Look.stop(); }
        protected void tick() { if (Look.on && (Game.player() == null || how.v == 0 && (In.menu() || !In.api.grabbed()))) Look.stop(); }
    }
    public static final Freelook freelook = reg(new Freelook(), "look");
    public static final class Bright extends Module { final Setting.Num power = num("power", "Jasność", "Brightness", 100, 10, 100, 5, "%"); private Object was; Bright() { super(Cat.VISUAL, "fullbright", "sun", "Fullbright", "Fullbright", "Rozjaśnia ciemne miejsca. Niektóre serwery tego zabraniają – sprawdź regulamin.", "Brightens dark areas. Some servers forbid it – check the rules."); }
        protected void tick() { if (Game.player() == null) return; Object v = Game.getOpt("gamma"); if (!(v instanceof Number)) return; double want = 1 + 14 * power.v / 100, now = ((Number) v).doubleValue(); if (was == null) { if (Config.state.has("gamma")) was = Config.state.get("gamma").getAsDouble(); else { was = now <= 1 ? now : 1.0; Config.state.addProperty("gamma", (Double) was); Config.dirty(); } } if (Math.abs(now - want) > .01) Game.setOpt("gamma", want); }
        protected void disabled() { double v = was instanceof Number ? ((Number) was).doubleValue() : Config.state.has("gamma") ? Config.state.get("gamma").getAsDouble() : -1; if (v >= 0 && Game.setOpt("gamma", v)) { was = null; Config.state.remove("gamma"); } } }
    public static final Bright bright = reg(new Bright(), "gamma");

    // ---- interfejs i rozgrywka ----
    public static final class Editor extends Module { public final Setting.Bool snap = bool("snap", "Przyciągaj do krawędzi i środka", "Snap to edges and center", true), guides = bool("guides", "Linie pomocnicze", "Guide lines", true); public final Setting.Num near = num("near", "Siła przyciągania", "Snap distance", 4, 1, 12, 1, ""); Editor() { super(Cat.UI, "hudeditor", "layout-dashboard", "Edytor HUD", "HUD Editor", "Układanie elementów ekranu myszą.", "Arrange screen elements with the mouse."); on(); action("open", "Otwórz edytor", "Open editor", () -> mc().setScreen(new HudEditor(mc().currentScreen))); } protected void pressed(boolean d) { if (d && active()) mc().setScreen(new HudEditor(null)); } }
    public static final Editor editor = reg(new Editor(), "");
    public static final class MainMenu extends Module { public final Setting.Mode scene = mode("scene", "Tło", "Background", 0, "Fioletowa dolina|Gwiazdy|Gładkie", "Violet valley|Stars|Plain"); public final Setting.Bool load = bool("load", "Własny ekran ładowania", "Custom loading screen", true), move = bool("move", "Ruch tła za myszą", "Background follows mouse", true); MainMenu() { super(Cat.UI, "mainmenu", "house", "Menu główne", "Custom Main Menu", "Ekran startowy i ekran ładowania Bush Client.", "Bush Client title and loading screens."); on(); } }
    public static final MainMenu mainMenu = reg(new MainMenu(), "");
    public static final class Quick extends Module { public final Setting.Pairs list = add(new Setting.Pairs("list", "Szybkie wejścia", "Quick entries", false, "Nazwa|Name", "/komenda|/command")); Quick() { super(Cat.GAME, "quickplay", "rocket", "Szybka gra", "Quick Play", "Twoje komendy trybów pod jednym klawiszem.", "Your game mode commands under one key."); on(); bind(75); action("open", "Otwórz Szybką grę", "Open Quick Play", () -> mc().setScreen(new QuickScreen(mc().currentScreen))); } protected void pressed(boolean d) { if (d && active() && Game.can("chat")) mc().setScreen(new QuickScreen(null)); } }
    public static final Quick quick = reg(new Quick(), "chat");
    public static final class AutoText extends Module { final Setting.Pairs list = add(new Setting.Pairs("list", "Klawisze i teksty", "Keys and texts", true, "Klawisz|Key", "Wiadomość lub /komenda|Message or /command")); private long last; AutoText() { super(Cat.GAME, "autotext", "text-cursor-input", "Auto Text", "Auto Text", "Wysyła przypisaną wiadomość lub komendę jednym klawiszem.", "Sends a chosen message or command with one key."); } void key(int k) { if (!active() || k == 0) return; long n = System.currentTimeMillis(); for (String[] s : list.v) if (s[0].equals(String.valueOf(k))) { if (n - last < 1000) { Toast.show(name(), L.t("Odczekaj sekundę", "Wait a second")); return; } last = n; Bush.say(s[1]); return; } } }
    public static final AutoText autoText = reg(new AutoText(), "chat");
    //WATCH
    public static final Watch watch = reg(new Watch(), "");
    public static final class Sprint extends HudModule { private boolean sprint = true; final Setting.Bool label = bool("label", "Pokazuj napis", "Show label", true); Sprint() { super(Cat.GAME, "sprint", "footprints", "Stały sprint", "Toggle Sprint", "Sprint bez trzymania klawisza. Klawisz modułu wstrzymuje i wznawia.", "Sprint without holding the key. The module key pauses it.", 0, 2, 6, 6); } protected void pressed(boolean d) { if (!d) return; if (!active()) { super.pressed(true); return; } sprint = !sprint; if (!sprint) Game.sprintKey(false); Toast.show(name(), sprint ? L.t("Włączony", "On") : L.t("Wstrzymany", "Paused")); } protected void disabled() { Game.sprintKey(false); } protected void tick() { if (sprint && !In.menu() && In.api.grabbed()) Game.sprintKey(true); }
        protected void draw(DrawContext c, boolean e) { if (label.v || e) lines(!sprint ? L.t("Sprint wstrzymany", "Sprint paused") : Game.sprinting() ? L.t("Sprint", "Sprinting") : L.t("Sprint gotowy", "Sprint ready")); } }
    public static final Sprint sprint = reg(new Sprint(), "sprint");

    // ---- personalizacja ----
    //SWITCHER
    public static final Switcher switcher = reg(new Switcher(), "");
    public static final class Presets extends Module {
        public static final String[][] SETS = {{"PvP", "PvP", "swords", "Klawisze, CPS, zbroja, mikstury i zoom", "Keystrokes, CPS, armor, potions and zoom", "fps cps keystrokes armor potions ping zoom sprint"}, {"Przetrwanie", "Survival", "pickaxe", "Współrzędne, kompas, zbroja i zegar", "Coordinates, compass, armor and clock", "fps coords direction armor clock zoom potions"}, {"Wydajność", "Performance", "zap", "Panel wydajności i pamięć", "Performance panel and memory", "perfhud memory zoom"}, {"Nagrywanie", "Recording", "video", "Czysty ekran i rozmycie ruchu", "Clean screen and motion blur", "motionblur zoom"}}; private static final Set<String> KEEP = new HashSet<>(Arrays.asList("hudeditor", "quickplay", "profiles", "presets", "theme", "mainmenu", "freelook", "dynamicfps"));
        Presets() { super(Cat.CUSTOM, "presets", "sliders-horizontal", "Zestawy modułów", "Module Presets", "Gotowe zestawy: PvP, Przetrwanie, Wydajność i Nagrywanie.", "Ready sets: PvP, Survival, Performance and Recording."); on(); for (String[] s : SETS) action(s[1], "Włącz: " + s[0], "Apply: " + s[1], () -> use(s)); }
        public static void use(String[] s) { Set<String> want = new HashSet<>(Arrays.asList(s[5].split(" "))); for (Module m : ALL) if (!KEEP.contains(m.id) || want.contains(m.id)) m.set(want.contains(m.id)); Config.save(); Toast.show(L.t("Zestaw", "Preset"), L.t(s[0], s[1])); }
    }
    public static final Presets presets = reg(new Presets(), "");
    public static final class ThemeMod extends Module {
        public final Setting.Mode set = mode("set", "Zestaw kolorów", "Color set", 0, "Bush Violet|Noc|Zachód słońca|Las|Lawa|Popiół|Własny", "Bush Violet|Night|Sunset|Forest|Lava|Ash|Custom"); public final Setting.Col a = col("a", "Kolor główny", "Main color", 0xFF9B4DFF), b = col("b", "Kolor dodatkowy", "Second color", 0xFFD65CFF); public final Setting.Num glass = num("glass", "Krycie okna menu", "Menu opacity", 94, 60, 100, 2, "%"), round = num("round", "Zaokrąglenie HUD", "HUD rounding", 4, 0, 10, 1, ""), size = num("size", "Rozmiar menu", "Menu size", 100, 70, 125, 5, "%"); public final Setting.Bool anim = bool("anim", "Animacje menu", "Menu animations", true);
        ThemeMod() { super(Cat.CUSTOM, "theme", "palette", "Motyw klienta", "Client Theme", "Kolory i animacje całego klienta.", "Colors and animations of the whole client."); on(); a.when(() -> set.v == 6); b.when(() -> set.v == 6); } protected void disabled() { for (Setting s : settings) s.reset(); on = true; Toast.show(name(), L.t("Przywrócono wygląd domyślny", "Default look restored")); }
    }
    public static final ThemeMod theme = reg(new ThemeMod(), "");
}
