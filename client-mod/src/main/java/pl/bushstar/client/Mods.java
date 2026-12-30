package pl.bushstar.client;

import java.util.*;
import java.util.function.Supplier;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.option.KeyBinding;
import net.minecraft.entity.*;
import net.minecraft.entity.effect.StatusEffectInstance;
import net.minecraft.item.ItemStack;
import net.minecraft.registry.Registries;
import net.minecraft.text.Text;
import net.minecraft.util.Identifier;
import pl.bushstar.client.Module.Cat;
import pl.bushstar.client.ui.*;

/** Lista wszystkich modułów klienta – numeracja jak w założeniach projektu. */
public final class Mods {
    private Mods() {}
    public static final List<Module> ALL = new ArrayList<>(); public static final List<HudModule> HUD = new ArrayList<>();
    private static <T extends Module> T reg(T m) { ALL.add(m); if (m instanceof HudModule h) HUD.add(h); return m; }
    static void init() {}
    private static net.minecraft.client.MinecraftClient mc() { return Bush.mc(); }
    public static String key(int k) {
        if (k == 0) return L.t("brak", "none"); if (k == 1002) return L.t("Śr. mysz", "Middle"); if (k >= 1000) return L.t("Mysz ", "Mouse ") + (k - 999);
        if (k >= 33 && k <= 96) return String.valueOf((char) k); if (k >= 290 && k <= 314) return "F" + (k - 289); if (k >= 320 && k <= 329) return "Num " + (k - 320);
        return switch (k) { case 32 -> L.t("Spacja", "Space"); case 256 -> "Esc"; case 257 -> "Enter"; case 258 -> "Tab"; case 259 -> "Backspace"; case 260 -> "Insert"; case 261 -> "Delete"; case 262 -> L.t("Prawo", "Right"); case 263 -> L.t("Lewo", "Left"); case 264 -> L.t("Dół", "Down"); case 265 -> L.t("Góra", "Up"); case 266 -> "Page Up"; case 267 -> "Page Down"; case 268 -> "Home"; case 269 -> "End"; case 280 -> "Caps Lock"; case 330 -> "Num ,"; case 331 -> "Num /"; case 332 -> "Num *"; case 333 -> "Num -"; case 334 -> "Num +"; case 335 -> "Num Enter"; case 340 -> L.t("Lewy Shift", "Left Shift"); case 341 -> L.t("Lewy Ctrl", "Left Ctrl"); case 342 -> L.t("Lewy Alt", "Left Alt"); case 344 -> L.t("Prawy Shift", "Right Shift"); case 345 -> L.t("Prawy Ctrl", "Right Ctrl"); case 346 -> L.t("Prawy Alt", "Right Alt"); default -> L.t("Klawisz ", "Key ") + k; };
    }
    private static String f(String p, Object... a) { return String.format(Locale.ROOT, p, a); }
    public static Object item(String id) { return Registries.ITEM.get(Identifier.of("minecraft", id)); }
    static ItemStack stack(String id) { return new ItemStack((net.minecraft.item.ItemConvertible) item(id)); }

    /** Prosty licznik tekstowy. */
    private static class Lines extends HudModule {
        final Supplier<String[]> real; final String[] demo;
        Lines(Cat c, String id, String icon, String pl, String en, String dpl, String den, int ax, int ay, float dx, float dy, Supplier<String[]> s, String... demo) { super(c, id, icon, pl, en, dpl, den, ax, ay, dx, dy); real = s; this.demo = demo; }
        protected void draw(DrawContext c, boolean edit) { String[] v = mc().player == null ? demo : real.get(); if (v.length == 0) { if (!edit) return; v = demo; } lines(v); }
    }

    // ============ HUD ============
    public static final Module fps = reg(new Lines(Cat.HUD, "fps", "gauge", "Licznik FPS", "FPS Counter", "Liczba klatek na sekundę.", "Frames per second.", 0, 0, 6, 6, () -> new String[]{"FPS|" + mc().getCurrentFps()}, "FPS|240").on());

    public static final class Cps extends Lines {
        private static final Deque<Long> l = new ArrayDeque<>(), r = new ArrayDeque<>();
        Cps() { super(Cat.HUD, "cps", "mouse-pointer-click", "Licznik CPS", "CPS Counter", "Kliknięcia na sekundę lewym i prawym przyciskiem.", "Clicks per second for both buttons.", 0, 0, 6, 26, () -> new String[]{"CPS|" + left() + " · " + right()}, "CPS|9 · 0"); }
        public static void click(int b) { (b == 0 ? l : r).add(System.currentTimeMillis()); }
        private static int count(Deque<Long> q) { long n = System.currentTimeMillis(); while (!q.isEmpty() && n - q.peek() > 1000) q.poll(); return q.size(); }
        static int left() { return count(l); } static int right() { return count(r); }
    }
    public static final Cps cps = reg(new Cps());

    public static final class Keys extends HudModule {
        final Setting.Bool mouse = bool("mouse", "Przyciski myszy z CPS", "Mouse buttons with CPS", true), space = bool("space", "Spacja", "Space bar", true);
        final Setting.Col hit = col("hit", "Kolor wciśniętego klawisza", "Pressed key color", 0xD99B4DFF);
        private final float[] glow = new float[7]; private long last;
        Keys() { super("keystrokes", "keyboard", "Klawisze", "Keystrokes", "Podgląd WASD, spacji i kliknięć.", "Shows WASD, space and clicks.", 0, 1, 6, 0); }
        private void key(int i, KeyBinding b, String s, String sub, float x, float y, float w, float h, float dt) {
            glow[i] = Theme.ease(glow[i], b.isPressed() ? 1 : 0, dt, 22); if (box.v) Draw.round(x, y, w, h, Theme.radius(), Theme.mix(back.v, hit.v, glow[i])); else if (glow[i] > 0) Draw.round(x, y, w, h, Theme.radius(), Theme.fade(hit.v, glow[i]));
            Draw.center(s, x + w / 2, y + (sub == null ? h / 2 - 4.5f : h / 2 - 8), 9, color.v, Draw.BOLD); if (sub != null) Draw.center(sub, x + w / 2, y + h / 2 + 1.5f, 6.5f, Theme.fade(color.v, .7f), Draw.BODY);
        }
        private static String cap(KeyBinding b) { String s = b.getBoundKeyLocalizedText().getString(); return s.length() > 3 ? s.substring(0, 3) : s.toUpperCase(Locale.ROOT); }
        protected void draw(DrawContext c, boolean e) {
            var o = mc().options; long n = System.nanoTime(); float dt = Math.min(.1f, (n - last) / 1e9f); last = n; w = 64; float y = 44;
            key(0, o.forwardKey, cap(o.forwardKey), null, 22, 0, 20, 20, dt); key(1, o.leftKey, cap(o.leftKey), null, 0, 22, 20, 20, dt); key(2, o.backKey, cap(o.backKey), null, 22, 22, 20, 20, dt); key(3, o.rightKey, cap(o.rightKey), null, 44, 22, 20, 20, dt);
            if (mouse.v) { key(4, o.attackKey, "L", Cps.left() + " CPS", 0, y, 31, 20, dt); key(5, o.useKey, L.t("P", "R"), Cps.right() + " CPS", 33, y, 31, 20, dt); y += 22; }
            if (space.v) { glow[6] = Theme.ease(glow[6], o.jumpKey.isPressed() ? 1 : 0, dt, 22); if (box.v) Draw.round(0, y, 64, 10, Theme.radius(), Theme.mix(back.v, hit.v, glow[6])); Draw.round(20, y + 4, 24, 2, 1, color.v); y += 12; }
            h = y - 2;
        }
    }
    public static final Keys keys = reg(new Keys());

    public static final class MouseHud extends HudModule {
        final Setting.Num gain = num("gain", "Czułość podglądu", "Preview gain", 1, .2, 4, .1, "×"); private float px, py, lx, ly; private long last;
        MouseHud() { super("mouse", "mouse", "Podgląd myszy", "Mouse Display", "Pokazuje ruch myszy i wciśnięte przyciski.", "Shows mouse movement and buttons.", 0, 1, 76, 0); }
        protected void draw(DrawContext c, boolean e) {
            w = 40; h = 54; box(); long n = System.nanoTime(); float dt = Math.min(.1f, (n - last) / 1e9f); last = n; var p = mc().player;
            if (p != null) { float a = p.getYaw(), b = p.getPitch(); px += (a - lx) * gain.f(); py += (b - ly) * gain.f(); lx = a; ly = b; }
            px = Math.max(-13, Math.min(13, px)); py = Math.max(-13, Math.min(13, py)); float q = (float) Math.exp(-9 * dt); px *= q; py *= q;
            var o = mc().options; Draw.round(4, 4, 15, 13, 4, o.attackKey.isPressed() ? Theme.accent() : Theme.fade(color.v, .16f)); Draw.round(21, 4, 15, 13, 4, o.useKey.isPressed() ? Theme.accent() : Theme.fade(color.v, .16f));
            Draw.round(4, 19, 32, 31, 5, Theme.fade(color.v, .08f)); Draw.round(20 + px - 3, 34.5f + py - 3, 6, 6, 3, Theme.accent2());
        }
    }
    public static final MouseHud mouse = reg(new MouseHud());

    public static final class Coords extends HudModule {
        final Setting.Bool biome = bool("biome", "Biom", "Biome", true), nether = bool("nether", "Przelicznik na Nether", "Nether conversion", true), inline = bool("inline", "W jednym wierszu", "Single line", false);
        Coords() { super("coords", "map-pin", "Współrzędne", "Coordinates", "Pozycja, biom i przelicznik na Nether.", "Position, biome and Nether conversion.", 0, 0, 6, 46); on(); }
        protected void draw(DrawContext c, boolean e) {
            var p = mc().player; List<String> r = new ArrayList<>(); double x = p == null ? 128 : p.getX(), y = p == null ? 64 : p.getY(), z = p == null ? -342 : p.getZ();
            if (inline.v) r.add(f("XYZ|%.0f / %.0f / %.0f", x, y, z)); else { r.add(f("X|%.1f", x)); r.add(f("Y|%.1f", y)); r.add(f("Z|%.1f", z)); }
            if (p != null) {
                String d = mc().world.getRegistryKey().getValue().getPath();
                if (nether.v && d.equals("overworld")) r.add(f("Nether|%.0f / %.0f", x / 8, z / 8)); if (nether.v && d.equals("the_nether")) r.add(f(L.t("Świat", "Overworld") + "|%.0f / %.0f", x * 8, z * 8));
                if (biome.v) { Object k = mc().world.getBiome(p.getBlockPos()).getKey().orElse(null); if (k != null) { Identifier i = ((net.minecraft.registry.RegistryKey) k).getValue(); r.add(L.t("Biom", "Biome") + "|" + Text.translatable("biome." + i.getNamespace() + "." + i.getPath()).getString()); } }
            }
            lines(r.toArray(new String[0]));
        }
    }
    public static final Coords coords = reg(new Coords());

    public static final class Compass extends HudModule {
        final Setting.Bool deg = bool("deg", "Pokaż stopnie", "Show degrees", true); final Setting.Num span = num("span", "Szerokość", "Width", 180, 100, 320, 10, "");
        Compass() { super("direction", "compass", "Kompas", "Direction HUD", "Pasek z kierunkami świata i stopniami.", "A bar with compass directions and degrees.", 1, 0, 0, 6); }
        protected void draw(DrawContext c, boolean e) {
            w = span.f(); h = deg.v ? 24 : 16; box(); float yaw = mc().player == null ? 200 : mc().player.getYaw(); yaw = ((yaw + 180) % 360 + 360) % 360; // 0 = północ
            String[] d = L.polish() ? new String[]{"PN", "PN-WSCH", "WSCH", "PD-WSCH", "PD", "PD-ZACH", "ZACH", "PN-ZACH"} : new String[]{"N", "NE", "E", "SE", "S", "SW", "W", "NW"};
            for (int a = 0; a < 360; a += 15) {
                float o = ((a - yaw) % 360 + 540) % 360 - 180, x = w / 2 + o * (w / 150), k = 1 - Math.abs(o) / 72; float half = a % 45 == 0 ? Draw.width(d[a / 45], a % 90 == 0 ? 9 : 6.5f, a % 90 == 0 ? Draw.BOLD : Draw.BODY) / 2 : 1; if (k <= .05f || x < half + 4 || x > w - half - 4) continue;
                if (a % 45 == 0) { boolean main = a % 90 == 0; Draw.center(d[a / 45], x, main ? 3.5f : 4.5f, main ? 9 : 6.5f, Theme.fade(a == 0 ? Theme.accent2() : color.v, Math.min(1, k * 1.6f)), main ? Draw.BOLD : Draw.BODY); } else Draw.rect(x - .4f, 5, .8f, 6, Theme.fade(color.v, k * .5f));
            }
            Draw.rect(w / 2 - .5f, 0, 1, 3, Theme.accent()); if (deg.v) Draw.center(Math.round(yaw) % 360 + "°", w / 2, 14.5f, 7.5f, Theme.fade(color.v, .75f), Draw.BODY);
        }
    }
    public static final Compass compass = reg(new Compass());

    static int latency() { var n = mc().getNetworkHandler(); if (n == null || mc().player == null) return -1; var e = n.getPlayerListEntry(mc().player.getUuid()); return e == null ? -1 : e.getLatency(); }
    public static final Module ping = reg(new Lines(Cat.HUD, "ping", "wifi", "Ping", "Ping Display", "Opóźnienie do serwera.", "Latency to the server.", 0, 0, 62, 6, () -> new String[]{"Ping|" + (mc().getServer() != null ? L.t("lokalnie", "local") : latency() <= 0 ? "–" : latency() + " ms")}, "Ping|24 ms"));

    public static final class Armor extends HudModule {
        final Setting.Mode dir = mode("dir", "Układ", "Layout", 0, "Pionowo|Poziomo", "Vertical|Horizontal"), show = mode("show", "Wytrzymałość", "Durability", 0, "Liczba|Procent|Ukryta", "Number|Percent|Hidden"); final Setting.Bool hand = bool("hand", "Przedmiot w ręce", "Held item", true);
        Armor() { super("armor", "shield", "Stan zbroi", "Armor Status", "Zbroja i przedmiot w ręce z wytrzymałością.", "Armor and held item with durability.", 2, 2, 6, 6); on(); }
        protected void draw(DrawContext c, boolean e) {
            List<ItemStack> l = new ArrayList<>(); var p = mc().player; if (p != null) { for (int i = 3; i >= 0; i--) { ItemStack s = p.getInventory().getArmorStack(i); if (!s.isEmpty()) l.add(s); } if (hand.v && !p.getMainHandStack().isEmpty()) l.add(p.getMainHandStack()); }
            if (l.isEmpty()) { if (!e) return; for (String s : new String[]{"diamond_helmet", "diamond_chestplate", "diamond_leggings", "diamond_boots"}) l.add(stack(s)); }
            boolean v = dir.v == 0; float tw = show.v == 2 ? 0 : 24; w = v ? 22 + tw : l.size() * (20 + tw) + 2; h = v ? l.size() * 18 + 4 : 21; box(); float x = 3, y = v ? 3 : 2.5f;
            for (ItemStack s : l) {
                c.drawItem(s, (int) x, (int) y); c.drawStackOverlay(mc().textRenderer, s, (int) x, (int) y);
                if (show.v != 2) { String t = ""; int col = color.v; if (s.isDamageable()) { int m = s.getMaxDamage(), left = m - s.getDamage(); float q = left / (float) m; t = show.v == 0 ? "" + left : Math.round(q * 100) + "%"; col = q > .5f ? color.v : q > .2f ? 0xFFFFC857 : Theme.BAD; } else if (s.getCount() > 1) t = "×" + count(p, s); Draw.text(t, x + 19, y + 4, 8, col, Draw.BOLD); }
                if (v) y += 18; else x += 20 + tw;
            }
        }
    }
    static int count(net.minecraft.entity.player.PlayerEntity p, ItemStack like) { if (p == null) return like.getCount(); int n = 0; for (Object o : p.getInventory().main) if (((ItemStack) o).isOf(like.getItem())) n += ((ItemStack) o).getCount(); for (Object o : p.getInventory().offHand) if (((ItemStack) o).isOf(like.getItem())) n += ((ItemStack) o).getCount(); return n; }
    public static final Armor armor = reg(new Armor());

    public static final class Potions extends HudModule {
        public final Setting.Bool vanilla = bool("vanilla", "Ukryj ikony gry", "Hide the game's icons", true), blink = bool("blink", "Migaj przed końcem", "Blink before ending", true);
        Potions() { super("potions", "flask-conical", "Efekty mikstur", "Potion Effects", "Lista efektów z poziomem i czasem.", "Active effects with level and time.", 2, 0, 6, 6); }
        private static String roman(int a) { return a > 0 && a < 10 ? " " + new String[]{"II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"}[a - 1] : a >= 10 ? " " + (a + 1) : ""; }
        protected void draw(DrawContext c, boolean e) {
            List<String[]> r = new ArrayList<>(); List<Object> fx = new ArrayList<>(); if (mc().player != null) fx.addAll(mc().player.getStatusEffects());
            for (Object o : fx) { StatusEffectInstance s = (StatusEffectInstance) o; int t = s.getDuration() / 20; r.add(new String[]{Text.translatable(s.getTranslationKey()).getString() + roman(s.getAmplifier()), s.isInfinite() ? "∞" : t / 60 + ":" + f("%02d", t % 60), s.isInfinite() || t >= 10 ? "" : "!"}); }
            if (r.isEmpty()) { if (!e) return; r.add(new String[]{L.t("Szybkość II", "Speed II"), "1:24", ""}); r.add(new String[]{L.t("Siła", "Strength"), "0:08", "!"}); fx.clear(); }
            float m = 60; for (String[] s : r) m = Math.max(m, Draw.width(s[0], 8.5f, Draw.BOLD)); w = m + 30; h = r.size() * 21 + 3; box(); float y = 2; int i = 0;
            for (String[] s : r) {
                if (i < fx.size()) c.drawSpriteStretched(id -> net.minecraft.client.render.RenderLayer.getGuiTextured((Identifier) id), mc().getStatusEffectSpriteManager().getSprite(((StatusEffectInstance) fx.get(i)).getEffectType()), 4, (int) y + 1, 18, 18); else Draw.round(5, y + 2, 16, 16, 4, Theme.fade(Theme.accent(), .6f));
                Draw.text(s[0], 25, y + 1.5f, 8.5f, color.v, Draw.BOLD); boolean dim = blink.v && !s[2].isEmpty() && System.currentTimeMillis() / 350 % 2 == 0; Draw.text(s[1], 25, y + 11, 7.5f, s[2].isEmpty() ? Theme.fade(color.v, .65f) : dim ? Theme.fade(Theme.BAD, .4f) : Theme.BAD, Draw.BODY); y += 21; i++;
            }
        }
    }
    public static final Potions potions = reg(new Potions());

    public static final class Clock extends Lines {
        static Setting.Bool world, sec, h12;
        Clock() { super(Cat.HUD, "clock", "clock", "Zegar", "Clock", "Godzina z komputera i pora dnia w świecie.", "System time and the in-world time.", 2, 2, 6, 100, Clock::rows, "21:37"); sec = bool("sec", "Sekundy", "Seconds", false); h12 = bool("h12", "Format 12-godzinny", "12-hour format", false); world = bool("world", "Czas w świecie", "World time", false); }
        static String[] rows() {
            String a = java.time.LocalTime.now().format(java.time.format.DateTimeFormatter.ofPattern((h12.v ? "h:mm" : "HH:mm") + (sec.v ? ":ss" : "") + (h12.v ? " a" : ""), Locale.ENGLISH)); if (!world.v) return new String[]{a};
            long t = (mc().world.getTimeOfDay() + 6000) % 24000; return new String[]{L.t("Godzina", "Time") + "|" + a, L.t("Świat", "World") + "|" + f("%02d:%02d", t / 1000, t % 1000 * 60 / 1000)};
        }
    }
    public static final Clock clock = reg(new Clock());

    // ============ WYDAJNOŚĆ ============
    public static final class Optimizer extends Module {
        public final Setting.Mode level = mode("level", "Poziom", "Level", 1, "Lekki|Zrównoważony|Maksymalny", "Light|Balanced|Maximum");
        final Setting.Bool gfx = bool("gfx", "Szybka grafika i brak chmur", "Fast graphics, no clouds", true), shade = bool("shade", "Uprość cienie", "Simplify shadows", true), dist = bool("dist", "Zmniejsz zasięg renderowania", "Lower render distance", true);
        Optimizer() { super(Cat.PERF, "optimizer", "rocket", "Optymalizator FPS", "FPS Optimizer", "Ustawia opcje grafiki pod wydajność. Wyłączenie przywraca Twoje poprzednie ustawienia.", "Tunes graphics options for speed. Turning it off restores your previous settings."); }
        private void go() {
            Map<String, Object> m = new LinkedHashMap<>(); int v = level.v; var o = mc().options;
            if (gfx.v) { m.put("gfx", new Idx(0)); if (v > 0) m.put("clouds", new Idx(0)); m.put("particles", new Idx(v == 0 ? 1 : 2)); }
            if (shade.v) { if (v > 0) m.put("shadows", false); if (v > 1) m.put("ao", false); m.put("blend", v == 0 ? 2 : v == 1 ? 1 : 0); if (v > 1) m.put("mip", 0); }
            if (dist.v) { m.put("entity", v == 0 ? 1.0 : v == 1 ? .75 : .5); int cap = v == 0 ? 12 : v == 1 ? 8 : 6; m.put("view", Math.min(cap, (Integer) o.getViewDistance().getValue())); m.put("sim", Math.min(v == 2 ? 5 : 6, (Integer) o.getSimulationDistance().getValue())); }
            Map<String, Object> q = new LinkedHashMap<>(); m.forEach((k, x) -> q.put(k, x instanceof Idx i ? Integer.valueOf(i.n) : x)); Opts.apply(id, q);
        }
        private record Idx(int n) {}
        protected void enabled() { go(); } protected void changed() { if (active()) { Opts.restore(id); go(); } } protected void disabled() { Opts.restore(id); }
    }
    public static final Optimizer optimizer = reg(new Optimizer());

    public static final class Ents extends HudModule {
        final Setting.Bool types = bool("types", "Rozbij na rodzaje", "Break down by type", false); private String[] rows = {}; private int wait;
        Ents() { super(Cat.PERF, "entities", "users", "Licznik bytów", "Entity Counter", "Ile stworzeń i przedmiotów jest wczytanych i rysowanych.", "Loaded and rendered entities.", 0, 0, 6, 120); }
        protected void tick() {
            if (mc().world == null || wait-- > 0) return; wait = 10; int all = 0, pl = 0, mob = 0, it = 0;
            for (Object o : mc().world.getEntities()) { all++; if (o instanceof net.minecraft.entity.player.PlayerEntity) pl++; else if (o instanceof LivingEntity) mob++; else if (o instanceof ItemEntity) it++; }
            String a = L.t("Byty", "Entities") + "|" + ((pl.bushstar.client.mixin.WorldRendererAcc) mc().worldRenderer).bush$rendered() + " / " + all;
            rows = types.v ? new String[]{a, L.t("Gracze", "Players") + "|" + pl, L.t("Stworzenia", "Mobs") + "|" + mob, L.t("Przedmioty", "Items") + "|" + it} : new String[]{a};
        }
        protected void draw(DrawContext c, boolean e) { if (rows.length > 0) lines(rows); else if (e) lines(L.t("Byty", "Entities") + "|42 / 118"); }
    }
    public static final Ents entities = reg(new Ents());

    private static long mb(long b) { return b >> 20; }
    public static long used() { Runtime r = Runtime.getRuntime(); return mb(r.totalMemory() - r.freeMemory()); } public static long maxMem() { return mb(Runtime.getRuntime().maxMemory()); }
    public static final class Mem extends HudModule {
        final Setting.Bool bar = bool("bar", "Pasek", "Bar", true);
        Mem() { super(Cat.PERF, "memory", "memory-stick", "Pamięć", "Memory Display", "Użycie pamięci przydzielonej grze.", "Memory used by the game.", 0, 0, 6, 140); }
        protected void draw(DrawContext c, boolean e) { long u = used(), m = maxMem(); lines("RAM|" + u + " / " + m + " MB"); if (bar.v) { float q = u / (float) m; Draw.round(6, h - 3, w - 12, 1.5f, .75f, Theme.fade(color.v, .15f)); Draw.round(6, h - 3, (w - 12) * q, 1.5f, .75f, q > .85f ? Theme.BAD : Theme.accent()); } }
    }
    public static final Mem memory = reg(new Mem());

    /** Wykres czasu klatek – używany w grze i w zakładce Wydajność. */
    public static void graph(float x, float y, float w, float h, int n) {
        float max = 20; for (float v : Bush.frames) max = Math.max(max, Math.min(100, v)); float bw = w / n;
        for (int i = 0; i < n; i++) { float v = Bush.frames[((Bush.frame - n + i) % Bush.frames.length + Bush.frames.length) % Bush.frames.length], q = Math.min(1, v / max) * h; Draw.rect(x + i * bw, y + h - q, Math.max(.5f, bw - .25f), q, v > 50 ? Theme.BAD : v > 25 ? 0xFFFFC857 : Theme.accent()); }
        float g = 16.7f / max * h; Draw.rect(x, y + h - g, w, .4f, 0x40FFFFFF);
    }
    public static String tps() { var s = mc().getServer(); if (s == null) return "–"; float m = s.getAverageTickTime(); return f("%.1f TPS · %.1f ms", Math.min(20, 1000 / Math.max(m, .001f)), m); }
    public static final class Perf extends HudModule {
        final Setting.Bool graph = bool("graph", "Wykres czasu klatek", "Frame time graph", true), srv = bool("tps", "Takt świata (tryb jednoosobowy)", "World ticks (singleplayer)", true);
        Perf() { super(Cat.PERF, "perfhud", "activity", "Panel wydajności", "Performance HUD", "FPS, najgorszy 1%, czas klatki i wykres.", "FPS, 1% low, frame time and a graph.", 2, 1, 6, 0); }
        protected void draw(DrawContext c, boolean e) {
            w = 118; List<String[]> r = new ArrayList<>(); r.add(new String[]{"FPS", "" + mc().getCurrentFps()}); r.add(new String[]{L.t("Najgorszy 1%", "1% low"), "" + Bush.low()}); r.add(new String[]{L.t("Czas klatki", "Frame time"), f("%.1f ms", Bush.frameMs())}); if (srv.v && mc().getServer() != null) r.add(new String[]{L.t("Świat", "World"), f("%.1f ms", mc().getServer().getAverageTickTime())});
            h = r.size() * 11 + 7 + (graph.v ? 28 : 0); box(); float y = 4; for (String[] s : r) { Draw.text(s[0], 6, y, 8, Theme.fade(color.v, .62f), Draw.BODY); Draw.right(s[1], w - 6, y, 8.5f, color.v, Draw.BOLD); y += 11; } if (graph.v) graph(6, y + 1, w - 12, 24, 80);
        }
    }
    public static final Perf perf = reg(new Perf());

    public static final class Chunk extends HudModule {
        Chunk() { super(Cat.PERF, "chunks", "grid-3x3", "Chunki", "Chunk Display", "Numer chunka, pozycja w chunku i liczba narysowanych sekcji.", "Chunk position and rendered sections.", 0, 0, 6, 164); }
        protected void draw(DrawContext c, boolean e) { var p = mc().player; if (p == null) { lines("Chunk|8, -22", L.t("Pozycja", "Position") + "|4, 10"); return; } int x = (int) Math.floor(p.getX()), z = (int) Math.floor(p.getZ()); lines("Chunk|" + (x >> 4) + ", " + (z >> 4), L.t("Pozycja", "Position") + "|" + (x & 15) + ", " + (z & 15), L.t("Sekcje", "Sections") + "|" + mc().worldRenderer.getCompletedChunkCount()); }
    }
    public static final Chunk chunks = reg(new Chunk());

    public static final class Dynamic extends Module {
        final Setting.Num away = num("away", "Limit w tle", "Limit in background", 15, 1, 60, 1, " FPS"), menu = num("menu", "Limit w menu głównym", "Main menu limit", 60, 30, 240, 5, " FPS");
        Dynamic() { super(Cat.PERF, "dynamicfps", "timer", "Dynamiczny FPS", "Dynamic FPS", "Ogranicza klatki, gdy okno gry jest w tle.", "Limits frames when the game is in the background."); on(); }
        public int limit(int v) { if (!mc().isWindowFocused()) return Math.min(v, away.i()); if (mc().world == null) return Math.min(v, menu.i()); return v; }
    }
    public static final Dynamic dynamic = reg(new Dynamic());

    public static final class Particles extends Module {
        final Setting.Num amount = num("amount", "Ilość", "Amount", 50, 0, 100, 5, "%"); private float acc;
        Particles() { super(Cat.PERF, "particles", "sparkles", "Cząsteczki", "Particle Settings", "Zmniejsza liczbę cząsteczek albo wyłącza je całkiem.", "Reduces the number of particles."); }
        public boolean skip() { acc += amount.f() / 100; if (acc >= 1) { acc--; return false; } return true; }
    }
    public static final Particles particles = reg(new Particles());

    public static final class Anims extends Module {
        public final Setting.Bool tex = bool("tex", "Zatrzymaj animowane tekstury", "Freeze animated textures", false); final Setting.Bool bob = bool("bob", "Bez kołysania widoku", "No view bobbing", true), tilt = bool("tilt", "Bez przechyłu po obrażeniach", "No damage tilt", true), dis = bool("dis", "Bez zniekształceń (Nether, nudności)", "No distortion effects", false), fov = bool("fov", "Bez zmian pola widzenia", "No FOV effects", false);
        Anims() { super(Cat.PERF, "animations", "clapperboard", "Ustawienia animacji", "Animation Settings", "Wyłącza wybrane animacje gry. Poprzednie opcje wracają po wyłączeniu modułu.", "Turns off selected animations. Your options return when disabled."); }
        private void go() { Map<String, Object> m = new LinkedHashMap<>(); if (bob.v) m.put("bob", false); if (tilt.v) m.put("tilt", 0.0); if (dis.v) m.put("distort", 0.0); if (fov.v) m.put("fov", 0.0); Opts.apply(id, m); }
        protected void enabled() { go(); } protected void changed() { if (active()) go(); } protected void disabled() { Opts.restore(id); }
    }
    public static final Anims anims = reg(new Anims());

    // ============ WYGLĄD ============
    public static final class Blur extends Module {
        public final Setting.Num power = num("power", "Siła", "Strength", 45, 10, 90, 5, "%");
        Blur() { super(Cat.VISUAL, "motionblur", "wind", "Rozmycie ruchu", "Motion Blur", "Łączy kolejne klatki, dając wrażenie płynności.", "Blends consecutive frames."); }
        protected void disabled() { MotionBlur.reset(); }
    }
    public static final Blur blur = reg(new Blur());

    public static final class Cross extends Module {
        public final Setting.Mode shape = mode("shape", "Kształt", "Shape", 0, "Krzyż|Kropka|Okrąg|Litera T|Strzałka|Krzyż z kropką", "Cross|Dot|Circle|T shape|Chevron|Cross with dot");
        final Setting.Num size = num("size", "Długość", "Length", 5, 1, 20, .5, ""), gap = num("gap", "Odstęp", "Gap", 2, 0, 10, .5, ""), thick = num("thick", "Grubość", "Thickness", 1, .5, 5, .25, "");
        final Setting.Col color = col("color", "Kolor", "Color", 0xFFFFFFFF), target = col("target", "Kolor na celu", "Color on target", 0xFFFF5C7A); final Setting.Bool out = bool("out", "Obrys", "Outline", true), hit = bool("hit", "Zmień kolor na celu", "Change color on target", true), cool = bool("cool", "Pasek ładowania ataku", "Attack cooldown bar", true);
        Cross() { super(Cat.VISUAL, "crosshair", "crosshair", "Własny celownik", "Custom Crosshair", "Zastępuje celownik gry własnym.", "Replaces the game's crosshair."); }
        private void bar(float x, float y, float w, float h, int c) { if (out.v) Draw.rect(x - .5f, y - .5f, w + 1, h + 1, Theme.fade(0xA0000000, (c >>> 24) / 255f)); Draw.rect(x, y, w, h, c); }
        public void paint(float x, float y, boolean on) {
            int c = on && hit.v ? target.v : color.v; float s = size.f(), g = gap.f(), t = thick.f(), q = t / 2; int m = shape.v;
            if (m == 0 || m == 3 || m == 5) { bar(x - g - s, y - q, s, t, c); bar(x + g, y - q, s, t, c); bar(x - q, y + g, t, s, c); if (m != 3) bar(x - q, y - g - s, t, s, c); }
            if (m == 1) { if (out.v) Draw.round(x - s / 2 - .5f, y - s / 2 - .5f, s + 1, s + 1, 99, 0xA0000000); Draw.round(x - s / 2, y - s / 2, s, s, 99, c); } if (m == 5) bar(x - q, y - q, t, t, c);
            if (m == 2) { float r = s + g; int n = Math.max(16, Math.round(r * 5)); for (int i = 0; i < n; i++) { double a = i * 2 * Math.PI / n; Draw.round((float) (x + Math.cos(a) * r) - q, (float) (y + Math.sin(a) * r) - q, t, t, q, c); } }
            if (m == 4) for (float i = 0; i < s; i += .5f) { bar2(x - i - q, y + i, t, c); bar2(x + i - q, y + i, t, c); }
        }
        private void bar2(float x, float y, float t, int c) { Draw.rect(x, y, t, t, c); }
        public void draw(DrawContext c) {
            var o = mc().options; if (!o.getPerspective().isFirstPerson() || mc().player == null) return; Draw.begin(c); float x = c.getScaledWindowWidth() / 2f, y = c.getScaledWindowHeight() / 2f;
            paint(x, y, mc().crosshairTarget instanceof net.minecraft.util.hit.EntityHitResult e && e.getEntity() instanceof LivingEntity); if (cool.v) { float p = mc().player.getAttackCooldownProgress(0f); if (p < 1) { Draw.round(x - 9, y + 12, 18, 2, 1, 0x80000000); Draw.round(x - 9, y + 12, 18 * p, 2, 1, color.v); } }
        }
    }
    public static final Cross cross = reg(new Cross());

    public static final class Zoom extends Module {
        final Setting.Num power = num("power", "Przybliżenie", "Zoom", 4, 1.5, 12, .5, "×"); final Setting.Bool smooth = bool("smooth", "Płynne przejście", "Smooth transition", true), wheel = bool("wheel", "Kółko zmienia przybliżenie", "Scroll changes zoom", true), slow = bool("slow", "Wolniejsza mysz", "Slower mouse", true), info = bool("info", "Pokaż wartość", "Show value", true); final Setting.Mode how = mode("how", "Działanie klawisza", "Key behavior", 0, "Przytrzymaj|Przełącz", "Hold|Toggle");
        public boolean held; private float k = 1, extra = 1; private long last;
        Zoom() { super(Cat.VISUAL, "zoom", "zoom-in", "Zoom", "Zoom", "Przybliża widok po przytrzymaniu klawisza.", "Zooms in while the key is held."); on(); bind(67); }
        protected void pressed(boolean d) { if (!active()) return; if (how.v == 1) { if (d) held = !held; } else held = d; if (d) extra = 1; } protected void disabled() { held = false; }
        protected void tick() { if (mc().currentScreen != null && how.v == 0) held = false; }
        public float factor() { long n = System.nanoTime(); float dt = Math.min(.1f, (n - last) / 1e9f), to = held ? Math.max(1.1f, power.f() * extra) : 1; last = n; if (!smooth.v) return k = to; k += (to - k) * (1 - (float) Math.exp(-16 * dt)); if (Math.abs(k - to) < .003f) k = to; return k; }
        public boolean scroll(double v) { if (!active() || !held || !wheel.v || mc().currentScreen != null) return false; extra = Math.max(.3f, Math.min(6, extra * (v > 0 ? 1.15f : 1 / 1.15f))); return true; }
        public double look(double v) { return active() && slow.v && k > 1.01f ? v / k : v; }
        void overlay(DrawContext c, int W, int H) { if (!info.v || k < 1.05f) return; Draw.begin(c); String s = f("%.1f×", k); float w = Draw.width(s, 8.5f, Draw.BOLD) + 12; Draw.round((W - w) / 2, H / 2f + 22, w, 14, 7, 0x8C120B1F); Draw.center(s, W / 2f, H / 2f + 24.5f, 8.5f, Theme.TEXT, Draw.BOLD); }
    }
    public static final Zoom zoom = reg(new Zoom());

    /** Kamera obraca się wokół postaci, a postać dalej patrzy tam, gdzie patrzyła. Serwer dostaje jej prawdziwy kierunek. */
    public static final class Freelook extends Module {
        final Setting.Mode how = mode("how", "Działanie klawisza", "Key behavior", 0, "Przytrzymaj|Przełącz", "Hold|Toggle"); final Setting.Bool invert = bool("invert", "Odwróć górę i dół", "Invert up and down", false);
        private boolean held; private float yaw, pitch; private net.minecraft.client.option.Perspective was;
        Freelook() { super(Cat.VISUAL, "freelook", "eye", "Freelook", "Freelook", "Rozglądasz się wokół postaci bez obracania jej. Niektóre serwery tego zabraniają – sprawdź regulamin.", "Look around without turning your character. Some servers forbid it – check the rules."); on(); bind(342); }
        protected void pressed(boolean d) { if (!active()) return; if (how.v == 1) { if (d) { if (held) stop(); else start(); } } else if (d) start(); else stop(); }
        protected void disabled() { stop(); }
        protected void tick() { if (held && (mc().player == null || how.v == 0 && mc().currentScreen != null)) stop(); }
        private void start() { var p = mc().player; if (held || p == null) return; yaw = p.getYaw(); pitch = p.getPitch(); was = mc().options.getPerspective(); held = true; var v = was; while (v.isFirstPerson() || v.isFrontView()) v = v.next(); mc().options.setPerspective(v); }
        private void stop() { if (!held) return; held = false; mc().options.setPerspective(was); }
        /** Ruch myszy zamiast do postaci trafia do kamery. */
        public double x(double v) { if (!held) return v; yaw += (float) v * .15f; return 0; }
        public double y(double v) { if (!held) return v; pitch = Math.max(-90, Math.min(90, pitch + (float) (invert.v ? -v : v) * .15f)); return 0; }
        public float yaw(float v) { return held ? yaw : v; } public float pitch(float v) { return held ? pitch : v; }
    }
    public static final Freelook freelook = reg(new Freelook());

    public static final class Bright extends Module {
        public final Setting.Num power = num("power", "Jasność", "Brightness", 100, 10, 100, 5, "%");
        Bright() { super(Cat.VISUAL, "fullbright", "sun", "Fullbright", "Fullbright", "Rozjaśnia ciemne miejsca. Niektóre serwery tego zabraniają – sprawdź regulamin.", "Brightens dark areas. Some servers forbid it – check the rules."); }
    }
    public static final Bright bright = reg(new Bright());

    public static final class HitColor extends Module {
        final Setting.Col color = col("color", "Kolor i siła (przezroczystość)", "Color and strength (alpha)", 0x809B4DFF); private int now;
        HitColor() { super(Cat.VISUAL, "hitcolor", "droplet", "Kolor trafienia", "Hit Color", "Zmienia czerwony błysk trafionych stworzeń na wybrany kolor.", "Changes the red flash of hit entities."); }
        private void put(int argb) {
            var t = ((pl.bushstar.client.mixin.OverlayTextureAcc) mc().gameRenderer.getOverlayTexture()).bush$texture(); var img = t.getImage(); if (img == null) return;
            for (int y = 0; y < 8; y++) for (int x = 0; x < 16; x++) img.setColorArgb(x, y, argb); t.upload(); now = argb;
        }
        protected void tick() { int a = 255 - (color.v >>> 24), v = a << 24 | color.v & 0xFFFFFF; if (v != now) put(v); } protected void disabled() { put(0xB2FF0000); }
    }
    public static final HitColor hitColor = reg(new HitColor());

    public static final class Damage extends Module {
        final Setting.Col hurt = col("hurt", "Kolor obrażeń", "Damage color", 0xFFFF6B7A), heal = col("heal", "Kolor leczenia", "Heal color", 0xFF56D79A); final Setting.Num size = num("size", "Rozmiar", "Size", 11, 6, 24, 1, ""); final Setting.Bool heals = bool("heals", "Pokazuj leczenie", "Show healing", true); final Setting.Mode unit = mode("unit", "Jednostka", "Unit", 0, "Punkty|Serca", "Points|Hearts");
        private static final class N { double x, y, z; float v; long at; } private final List<N> list = new ArrayList<>(); private final Map<Integer, Float> hp = new HashMap<>(); private Object world;
        Damage() { super(Cat.VISUAL, "damage", "heart", "Wskaźnik obrażeń", "Damage Indicator", "Unoszące się liczby, gdy stworzenie w zasięgu wzroku traci zdrowie.", "Floating numbers when a visible entity loses health."); }
        protected void tick() {
            if (mc().world == null) { hp.clear(); return; } if (world != mc().world) { world = mc().world; hp.clear(); list.clear(); } Map<Integer, Float> next = new HashMap<>();
            for (Object o : mc().world.getEntities()) if (o instanceof LivingEntity e && e != mc().player && e.squaredDistanceTo(mc().player) < 1024) {
                float h = Math.max(0, e.getHealth()); Float was = hp.get(e.getId()); next.put(e.getId(), h); if (was == null || Math.abs(was - h) < .05f || h > was && !heals.v || e.isInvisible() || !mc().player.canSee(e)) continue;
                N n = new N(); n.x = e.getX() + (Math.random() - .5) * .6; n.y = e.getY() + e.getHeight() * .85; n.z = e.getZ() + (Math.random() - .5) * .6; n.v = h - was; n.at = System.currentTimeMillis(); if (list.size() < 60) list.add(n);
            }
            hp.clear(); hp.putAll(next);
        }
        void world(DrawContext c, int W, int H, float d) {
            if (!active() || list.isEmpty()) return;
            guard(() -> { Draw.begin(c); long t = System.currentTimeMillis(); list.removeIf(n -> t - n.at > 1100); for (N n : list) { float q = (t - n.at) / 1100f; float[] p = Proj.point(n.x, n.y + q * .8, n.z, W, H); if (p == null) continue; float s = size.f() * Math.max(.5f, Math.min(1.3f, 7 / p[2])); float v = Math.abs(n.v) / (unit.v == 1 ? 2 : 1); String x = (n.v < 0 ? "" : "+") + (v == Math.round(v) ? "" + Math.round(v) : f("%.1f", v)); int col = Theme.fade(n.v < 0 ? hurt.v : heal.v, Math.min(1, (1 - q) * 2)); Draw.center(x, p[0] + .6f, p[1] + .6f, s, Theme.fade(0xB0000000, Math.min(1, (1 - q) * 2)), Draw.BOLD); Draw.center(x, p[0], p[1], s, col, Draw.BOLD); } });
        }
    }
    public static final Damage damage = reg(new Damage());

    public static final class Physics extends Module {
        public final Setting.Num spin = num("spin", "Obrót w locie", "Spin in the air", 100, 0, 300, 10, "%");
        Physics() { super(Cat.VISUAL, "itemphysics", "package", "Fizyka przedmiotów", "Item Physics", "Upuszczone przedmioty kręcą się w locie i leżą płasko na ziemi.", "Dropped items tumble in the air and lie flat on the ground."); }
    }
    public static final Physics physics = reg(new Physics());

    public static final class Sky extends Module {
        final Setting.Bool tint = bool("tint", "Własny kolor nieba", "Custom sky color", true), lock = bool("lock", "Zatrzymaj porę dnia", "Lock time of day", false); final Setting.Col color = col("color", "Kolor nieba", "Sky color", 0xFF6A3DC8), fog = col("fog", "Kolor horyzontu", "Horizon color", 0xFFB07CE8); final Setting.Num hour = num("hour", "Godzina", "Hour", 18, 0, 24, 1, ":00"), mix = num("mix", "Siła koloru", "Color strength", 70, 0, 100, 5, "%");
        Sky() { super(Cat.VISUAL, "sky", "cloud", "Własne niebo", "Custom Sky", "Zmienia kolor nieba i horyzontu oraz porę dnia – tylko u Ciebie.", "Changes sky and horizon colors and time of day – only for you."); hour.when(() -> lock.v); color.when(() -> tint.v); fog.when(() -> tint.v); mix.when(() -> tint.v); }
        private boolean over() { return mc().world != null && mc().world.getRegistryKey().getValue().getPath().equals("overworld"); }
        public int sky(int c) { return active() && tint.v && over() ? Theme.mix(c, color.v | c & 0xFF000000, mix.f() / 100) : c; }
        public int fogColor() { return active() && tint.v && over() ? fog.v : 0; } public float strength() { return mix.f() / 100; }
        public long time(long t) { return active() && lock.v ? (long) ((hour.v * 1000 + 18000) % 24000) : t; }
    }
    public static final Sky sky = reg(new Sky());

    public static final class Weather extends Module {
        final Setting.Mode kind = mode("kind", "Pogoda", "Weather", 0, "Bezchmurnie|Deszcz|Burza", "Clear|Rain|Thunder"); final Setting.Num power = num("power", "Siła deszczu", "Rain strength", 100, 10, 100, 5, "%");
        Weather() { super(Cat.VISUAL, "weather", "cloud-rain", "Pogoda", "Weather Customizer", "Wybierz pogodę widoczną tylko u Ciebie.", "Pick the weather only you can see."); power.when(() -> kind.v > 0); }
        public float rain() { return kind.v == 0 ? 0 : power.f() / 100; } public float thunder() { return kind.v == 2 ? 1 : 0; }
    }
    public static final Weather weather = reg(new Weather());

    public static final class Tags extends Module {
        public final Setting.Bool own = bool("own", "Pokaż mój nick w widoku z trzeciej osoby", "Show my nametag in third person", true); final Setting.Bool hp = bool("hp", "Zdrowie", "Health", true), png = bool("ping", "Ping graczy", "Player ping", false), dist = bool("dist", "Odległość", "Distance", false), tint = bool("tint", "Własny kolor nicku", "Custom name color", false); final Setting.Col color = col("color", "Kolor nicku", "Name color", 0xFFD65CFF);
        Tags() { super(Cat.VISUAL, "nametags", "tag", "Nicki", "Nametag Customizer", "Dodaje do nicków zdrowie, ping lub odległość.", "Adds health, ping or distance to nametags."); color.when(() -> tint.v); }
        public Text name(Object o, Text t) {
            if (!(o instanceof net.minecraft.entity.player.PlayerEntity p) || t == null) return t; var r = tint.v ? Text.literal(t.getString()).withColor(color.v & 0xFFFFFF) : Text.empty().append(t);
            if (hp.v) r.append(Text.literal(f(" %.0f HP", Math.ceil(p.getHealth()))).withColor(p.getHealth() > 10 ? 0x56D79A : p.getHealth() > 5 ? 0xFFC857 : 0xFF6B7A));
            if (png.v && mc().getNetworkHandler() != null) { var e = mc().getNetworkHandler().getPlayerListEntry(p.getUuid()); if (e != null) r.append(Text.literal(" " + e.getLatency() + " ms").withColor(0xA79BC0)); }
            if (dist.v && mc().player != null && p != mc().player) r.append(Text.literal(f(" %.0f m", p.distanceTo(mc().player))).withColor(0xA79BC0)); return r;
        }
    }
    public static final Tags tags = reg(new Tags());

    // ============ INTERFEJS ============
    public static final Hud2.Board board = reg(new Hud2.Board());
    public static final Hud2.Tab tab = reg(new Hud2.Tab());

    public static final class Chat extends Module {
        final Setting.Bool time = bool("time", "Godzina przy wiadomości", "Timestamps", true), mark = bool("mark", "Wyróżnij mój nick", "Highlight my name", true), snd = bool("snd", "Dźwięk przy wzmiance", "Sound on mention", true); public final Setting.Num scale = num("scale", "Rozmiar tekstu", "Text size", 100, 50, 150, 5, "%"), wide = num("wide", "Szerokość", "Width", 320, 120, 600, 10, ""), tall = num("tall", "Wysokość", "Height", 180, 60, 400, 10, "");
        Chat() { super(Cat.UI, "chat", "message-square", "Czat", "Chat Customizer", "Rozmiar czatu, godziny i wyróżnianie wzmianek.", "Chat size, timestamps and mention highlights."); }
        public Text line(Text t) {
            var me = mc().player; String s = t.getString(); Text r = t; String n = me == null ? "" : me.getGameProfile().getName();
            if (mark.v && n.length() > 2 && s.toLowerCase(Locale.ROOT).contains(n.toLowerCase(Locale.ROOT)) && !s.startsWith("<" + n + ">")) { r = Text.empty().append(Text.literal("» ").withColor(Theme.accent2() & 0xFFFFFF)).append(t); if (snd.v) Bush.ping("entity.experience_orb.pickup", 1.4f); }
            return time.v ? Text.empty().append(Text.literal(java.time.LocalTime.now().format(java.time.format.DateTimeFormatter.ofPattern("HH:mm")) + " ").withColor(0x8F84A8)).append(r) : r;
        }
    }
    public static final Chat chat = reg(new Chat());

    public static final class Editor extends Module {
        public final Setting.Bool snap = bool("snap", "Przyciągaj do krawędzi i środka", "Snap to edges and center", true), guides = bool("guides", "Linie pomocnicze", "Guide lines", true); public final Setting.Num near = num("near", "Siła przyciągania", "Snap distance", 4, 1, 12, 1, "");
        Editor() { super(Cat.UI, "hudeditor", "layout-dashboard", "Edytor HUD", "HUD Editor", "Układanie elementów ekranu myszą.", "Arrange screen elements with the mouse."); on(); action("open", "Otwórz edytor", "Open editor", () -> mc().setScreen(new HudEditor(mc().currentScreen))); }
        protected void pressed(boolean d) { if (d && active()) mc().setScreen(new HudEditor(null)); }
    }
    public static final Editor editor = reg(new Editor());

    public static final class MainMenu extends Module {
        public final Setting.Mode scene = mode("scene", "Tło", "Background", 0, "Fioletowa dolina|Gwiazdy|Gładkie", "Violet valley|Stars|Plain"); public final Setting.Bool load = bool("load", "Własny ekran ładowania", "Custom loading screen", true), move = bool("move", "Ruch tła za myszą", "Background follows mouse", true);
        MainMenu() { super(Cat.UI, "mainmenu", "house", "Menu główne", "Custom Main Menu", "Ekran startowy i ekran ładowania Bush Client.", "Bush Client title and loading screens."); on(); }
        void swap() { var s = mc().currentScreen; if (s == null) return; if (active() && s.getClass() == net.minecraft.client.gui.screen.TitleScreen.class) mc().setScreen(new BushTitle()); else if (!active() && s instanceof BushTitle) mc().setScreen(new net.minecraft.client.gui.screen.TitleScreen(false)); }
    }
    public static final MainMenu mainMenu = reg(new MainMenu());

    public static final class Inv extends Module {
        final Setting.Mode kind = mode("kind", "Tło ekwipunku", "Inventory background", 1, "Brak|Gradient|Jednolite", "None|Gradient|Solid"); final Setting.Col a = col("a", "Kolor górny", "Top color", 0x8C0E0818), b = col("b", "Kolor dolny", "Bottom color", 0xB35B2A9E); final Setting.Bool free = bool("free", "Licznik wolnych miejsc", "Free slot counter", true), dur = bool("dur", "Wytrzymałość liczbą", "Durability as a number", false);
        Inv() { super(Cat.UI, "inventory", "backpack", "Ekwipunek", "Inventory Customizer", "Tło ekranów z przedmiotami, wolne miejsca i wytrzymałość.", "Container background, free slots and durability."); a.when(() -> kind.v > 0); b.when(() -> kind.v == 1); }
        public void back(DrawContext c, int W, int H) { if (kind.v == 0) return; c.fillGradient(0, 0, W, H, a.v, kind.v == 1 ? b.v : a.v); }
        public void over(DrawContext c, int x, int y, int bh, net.minecraft.screen.ScreenHandler h) {
            Draw.begin(c); int all = 0, empty = 0;
            for (Object o : h.slots) { var s = (net.minecraft.screen.slot.Slot) o; if (s.inventory instanceof net.minecraft.entity.player.PlayerInventory && s.getIndex() < 36) { all++; if (!s.hasStack()) empty++; } if (dur.v && s.hasStack() && s.getStack().isDamaged()) { ItemStack t = s.getStack(); c.getMatrices().push(); c.getMatrices().translate(0f, 0f, 260f); Draw.text("" + (t.getMaxDamage() - t.getDamage()), x + s.x, y + s.y, 6, 0xFFFFFFFF, Draw.BOLD); c.getMatrices().pop(); } }
            if (free.v && all > 0) { String t = L.t("Wolne miejsca: ", "Free slots: ") + empty + "/" + all; float w = Draw.width(t, 8, Draw.BODY) + 12; Draw.round(x, y + bh + 4, w, 14, 5, 0xC0120B1F); Draw.text(t, x + 6, y + bh + 7, 8, empty < 4 ? Theme.BAD : Theme.TEXT, Draw.BODY); }
        }
    }
    public static final Inv inv = reg(new Inv());
    public static final Hud2.Hotbar hotbar = reg(new Hud2.Hotbar());
    public static final Hud2.Boss boss = reg(new Hud2.Boss());

    // ============ ROZGRYWKA ============
    public static final class AutoGG extends Module {
        final Setting.Str msg = str("msg", "Wiadomość", "Message", "gg", 80), when = str("when", "Wyślij, gdy czat zawiera (po przecinku)", "Send when chat contains (comma separated)", "koniec gry,game over,wygrywa,zwycięzca,winner,victory", 240); final Setting.Num delay = num("delay", "Opóźnienie", "Delay", 1.5, .5, 8, .5, " s"); private long next, sendAt;
        AutoGG() { super(Cat.GAME, "autogg", "trophy", "Auto GG", "Auto GG", "Wysyła „gg” po zakończeniu gry. Najwyżej raz na 30 sekund, tylko na serwerach.", "Sends “gg” after a game. At most once per 30 seconds, servers only."); }
        public void chat(Text t, boolean player) { if (player || mc().getServer() != null || System.currentTimeMillis() < next) return; String s = t.getString().toLowerCase(Locale.ROOT); for (String w : when.v.split(",")) if (!w.isBlank() && s.contains(w.trim().toLowerCase(Locale.ROOT))) { long n = System.currentTimeMillis(); next = n + 30000; sendAt = n + (long) (delay.v * 1000); return; } }
        public void tick0() { tick(); }
        protected void tick() { if (sendAt != 0 && System.currentTimeMillis() >= sendAt) { sendAt = 0; Bush.say(msg.v); } }
    }
    public static final AutoGG autoGG = reg(new AutoGG());

    public static final class Quick extends Module {
        public final Setting.Pairs list = add(new Setting.Pairs("list", "Szybkie wejścia", "Quick entries", false, "Nazwa|Name", "Adres serwera lub /komenda|Server address or /command"));
        Quick() { super(Cat.GAME, "quickplay", "rocket", "Szybka gra", "Quick Play", "Twoje serwery i komendy trybów pod jednym klawiszem.", "Your servers and game mode commands under one key."); on(); bind(75); action("open", "Otwórz Szybką grę", "Open Quick Play", () -> mc().setScreen(new QuickScreen(mc().currentScreen))); }
        protected void pressed(boolean d) { if (d && active()) mc().setScreen(new QuickScreen(null)); }
    }
    public static final Quick quick = reg(new Quick());

    public static final class AutoText extends Module {
        final Setting.Pairs list = add(new Setting.Pairs("list", "Klawisze i teksty", "Keys and texts", true, "Klawisz|Key", "Wiadomość lub /komenda|Message or /command")); private long last;
        AutoText() { super(Cat.GAME, "autotext", "text-cursor-input", "Auto Text", "Auto Text", "Wysyła przypisaną wiadomość lub komendę jednym klawiszem.", "Sends a chosen message or command with one key."); }
        void key(int k) { if (!active() || k == 0) return; long n = System.currentTimeMillis(); for (String[] s : list.v) if (s[0].equals(String.valueOf(k))) { if (n - last < 1000) { Toast.show(name(), L.t("Odczekaj sekundę", "Wait a second")); return; } last = n; Bush.say(s[1]); return; } }
    }
    public static final AutoText autoText = reg(new AutoText());

    public static final class Shorts extends Module {
        final Setting.Pairs list = add(new Setting.Pairs("list", "Skróty", "Shortcuts", false, "Skrót|Shortcut", "Pełny tekst|Full text", new String[]{":gg", "Dobra gra!"}, new String[]{":zw", "Zaraz wracam"}, new String[]{":xyz", "Jestem na {x} {y} {z}"}));
        Shorts() { super(Cat.GAME, "shortcuts", "message-circle", "Skróty czatu", "Chat Shortcuts", "Zamienia skróty na pełny tekst. {x} {y} {z} wstawia Twoją pozycję.", "Expands shortcuts. {x} {y} {z} inserts your position."); on(); }
        public String expand(String s) {
            for (String[] p : list.v) if (!p[0].isBlank()) { if (s.trim().equals(p[0])) s = p[1]; else s = (" " + s + " ").replace(" " + p[0] + " ", " " + p[1] + " ").trim(); }
            var p = mc().player; if (p != null && s.contains("{")) s = s.replace("{x}", "" + (int) Math.floor(p.getX())).replace("{y}", "" + (int) Math.floor(p.getY())).replace("{z}", "" + (int) Math.floor(p.getZ()));
            return s.length() > 256 ? s.substring(0, 256) : s;
        }
    }
    public static final Shorts shorts = reg(new Shorts());

    public static final class Counter extends HudModule {
        final Setting.Bool hand = bool("hand", "Przedmiot w ręce", "Held item", true), hide = bool("hide", "Ukryj brakujące", "Hide missing", true); final Setting.Str ids = str("ids", "Przedmioty (nazwy z gry, po przecinku)", "Items (game ids, comma separated)", "totem_of_undying,golden_apple,ender_pearl,arrow", 200);
        Counter() { super(Cat.GAME, "itemcounter", "boxes", "Licznik przedmiotów", "Item Counter", "Ile masz wybranych przedmiotów w ekwipunku.", "Counts chosen items in your inventory.", 1, 2, 120, 4); }
        protected void draw(DrawContext c, boolean e) {
            var p = mc().player; List<ItemStack> l = new ArrayList<>(); if (hand.v && p != null && !p.getMainHandStack().isEmpty()) l.add(p.getMainHandStack());
            for (String s : ids.v.split(",")) { Identifier id = Identifier.tryParse(s.trim().toLowerCase(Locale.ROOT)); if (id == null || s.isBlank() || !Registries.ITEM.containsId(id)) continue; ItemStack t = new ItemStack((net.minecraft.item.ItemConvertible) Registries.ITEM.get(id)); if (l.stream().anyMatch(q -> q.isOf(t.getItem())) || hide.v && !e && p != null && count(p, t) == 0) continue; l.add(t); }
            if (l.isEmpty()) return; w = 0; h = 20; float[] xs = new float[l.size()]; for (int i = 0; i < l.size(); i++) { xs[i] = w; w += 20 + Draw.width("" + count(p, l.get(i)), 8.5f, Draw.BOLD) + 5; } w += 3; box();
            for (int i = 0; i < l.size(); i++) { int n = p == null ? 3 : count(p, l.get(i)); c.drawItem(l.get(i), (int) xs[i] + 3, 2); Draw.text("" + n, xs[i] + 21, 6, 8.5f, n == 0 ? Theme.BAD : color.v, Draw.BOLD); }
        }
    }
    public static final Counter counter = reg(new Counter());

    public static final class Watch extends HudModule {
        private long from, sum; private boolean run; final Setting.Mode kind = mode("kind", "Tryb", "Mode", 0, "Stoper|Odliczanie", "Stopwatch|Countdown"); final Setting.Num mins = num("mins", "Czas odliczania", "Countdown time", 5, 1, 120, 1, " min"); private boolean rang;
        Watch() { super(Cat.GAME, "stopwatch", "hourglass", "Stoper", "Stopwatch", "Stoper i odliczanie. Klawisz modułu uruchamia i zatrzymuje.", "Stopwatch and countdown. The module key starts and stops it.", 1, 0, 0, 34); mins.when(() -> kind.v == 1); add(new Setting.Key("resetkey", "Klawisz zerowania", "Reset key", 0, this::zero)); action("go", "Start / stop", "Start / stop", this::flip); action("zero", "Wyzeruj", "Reset", this::zero); }
        private void flip() { long n = System.currentTimeMillis(); if (run) sum += n - from; else from = n; run = !run; } private void zero() { sum = 0; from = System.currentTimeMillis(); rang = false; run = false; }
        protected void pressed(boolean d) { if (d && active()) flip(); else if (d) super.pressed(true); }
        private long ms() { return sum + (run ? System.currentTimeMillis() - from : 0); }
        protected void tick() { if (kind.v == 1 && run && !rang && ms() >= mins.v * 60000) { rang = true; flip(); Toast.show(name(), L.t("Czas minął", "Time is up")); Bush.ping("block.note_block.pling", 1.2f); } }
        protected void draw(DrawContext c, boolean e) { long t = ms(); if (kind.v == 1) t = Math.max(0, (long) (mins.v * 60000) - t); long s = t / 1000; String x = s >= 3600 ? f("%d:%02d:%02d", s / 3600, s / 60 % 60, s % 60) : f("%02d:%02d.%d", s / 60, s % 60, t / 100 % 10); w = Draw.width("00:00.0", 12, Draw.BOLD) + 28; h = 20; box(); Draw.icon(run ? "timer" : "hourglass", 5, 4.5f, 11, run ? Theme.accent2() : Theme.fade(color.v, .6f)); Draw.text(x, 20, 3.5f, 12, color.v, Draw.BOLD); }
    }
    public static final Watch watch = reg(new Watch());

    public static final class Ways extends Module {
        final Setting.Bool dist = bool("dist", "Odległość", "Distance", true), death = bool("death", "Znacznik w miejscu śmierci", "Death marker", true); final Setting.Num far = num("far", "Zasięg", "Range", 5000, 100, 20000, 100, " m"), size = num("size", "Rozmiar", "Size", 100, 50, 200, 5, "%"); private boolean dead;
        Ways() { super(Cat.GAME, "waypoints", "flag", "Znaczniki", "Waypoints", "Zapisane miejsca widoczne na ekranie. Klawisz dodaje znacznik.", "Saved places shown on screen. The key adds a waypoint."); on(); bind(66); action("open", "Lista znaczników", "Waypoint list", () -> mc().setScreen(new WayScreen(mc().currentScreen))); add(new Setting.Key("listkey", "Klawisz listy", "List key", 78, () -> mc().setScreen(new WayScreen(null)))); }
        protected void pressed(boolean d) { if (d && active() && mc().player != null) { var w = Waypoints.add(L.t("Miejsce ", "Place ") + (Waypoints.here().size() + 1)); Toast.show(L.t("Dodano znacznik", "Waypoint added"), w.name + "  " + w.x + " " + w.y + " " + w.z); } }
        protected void tick() { var p = mc().player; if (p == null) return; boolean n = p.isDead(); if (n && !dead && death.v) { Waypoints.here().removeIf(w -> w.name.equals(L.t("Śmierć", "Death"))); Waypoints.add(L.t("Śmierć", "Death")).color = Theme.BAD; } dead = n; }
        void world(DrawContext c, int W, int H, float d) {
            if (!active()) return;
            guard(() -> { Draw.begin(c); String dim = Waypoints.dim(); for (var w : Waypoints.here()) { if (!w.on || !w.dim.equals(dim)) continue; float[] p = Proj.point(w.x + .5, w.y + 1.6, w.z + .5, W, H); if (p == null || p[2] > far.v || p[2] < 2) continue; float s = size.f() / 100, a = p[2] < 6 ? (p[2] - 2) / 4 : 1, x = p[0], y = p[1]; Draw.alpha = a; Draw.round(x - 6 * s, y - 6 * s, 12 * s, 12 * s, 4 * s, w.color); Draw.center(w.name.substring(0, 1).toUpperCase(Locale.ROOT), x, y - 4.3f * s, 8.5f * s, 0xFF120B1F, Draw.BOLD); if (Math.abs(x - W / 2f) < 60 && Math.abs(y - H / 2f) < 60 || p[2] < 40) { String t = w.name + (dist.v ? "  " + Math.round(p[2]) + " m" : ""); float q = Draw.width(t, 8 * s, Draw.BODY); Draw.round(x - q / 2 - 4, y + 8 * s, q + 8, 11 * s, 4, 0xA0120B1F); Draw.center(t, x, y + 9.5f * s, 8 * s, Theme.TEXT, Draw.BODY); } } Draw.alpha = 1; });
        }
    }
    public static final Ways waypoints = reg(new Ways());

    public static final class Sprint extends HudModule {
        private boolean sprint = true; final Setting.Bool label = bool("label", "Pokazuj napis", "Show label", true);
        Sprint() { super(Cat.GAME, "sprint", "footprints", "Stały sprint", "Toggle Sprint", "Sprint bez trzymania klawisza. Klawisz modułu wstrzymuje i wznawia.", "Sprint without holding the key. The module key pauses it.", 0, 2, 6, 6); }
        protected void pressed(boolean d) { if (!d) return; if (!active()) { super.pressed(true); return; } sprint = !sprint; if (!sprint) release(); Toast.show(name(), sprint ? L.t("Włączony", "On") : L.t("Wstrzymany", "Paused")); }
        private void release() { mc().options.sprintKey.setPressed(false); } protected void disabled() { release(); }
        protected void tick() { if (sprint && mc().player != null && mc().currentScreen == null) mc().options.sprintKey.setPressed(true); }
        protected void draw(DrawContext c, boolean e) { if (!label.v && !e) return; var p = mc().player; lines(p != null && p.isSneaking() ? L.t("Skradanie", "Sneaking") : !sprint ? L.t("Sprint wstrzymany", "Sprint paused") : p != null && p.isSprinting() ? L.t("Sprint", "Sprinting") : L.t("Sprint gotowy", "Sprint ready")); }
    }
    public static final Sprint sprint = reg(new Sprint());

    // ============ PERSONALIZACJA ============
    public static final class Hand extends Module {
        public final Setting.Num speed = num("speed", "Czas zamachu", "Swing duration", 100, 50, 300, 10, "%"), size = num("size", "Rozmiar przedmiotu", "Item size", 100, 30, 160, 5, "%"), x = num("x", "Przesunięcie w bok", "Horizontal offset", 0, -100, 100, 5, ""), y = num("y", "Przesunięcie w pionie", "Vertical offset", 0, -100, 100, 5, ""), z = num("z", "Przesunięcie w głąb", "Depth offset", 0, -100, 100, 5, "");
        Hand() { super(Cat.CUSTOM, "handanimations", "hand", "Własne animacje", "Custom Animations", "Tempo zamachu oraz rozmiar i położenie przedmiotu w dłoni.", "Swing speed, held item size and position."); }
    }
    public static final Hand hand = reg(new Hand());

    public static final class Cosmetics extends Module {
        public final Setting.Mode aura = mode("aura", "Aura", "Aura", 0, "Brak|Iskry|Serca|Płomienie dusz|Śnieg|Portal|Nuty", "None|Sparks|Hearts|Soul flames|Snow|Portal|Notes"); final Setting.Num rate = num("rate", "Gęstość aury", "Aura density", 2, 1, 6, 1, ""); final Setting.Bool first = bool("first", "Pokazuj w widoku z oczu", "Show in first person", false); private int t;
        private static final String[] P = {"", "end_rod", "heart", "soul_fire_flame", "snowflake", "portal", "note"};
        Cosmetics() { super(Cat.CUSTOM, "cosmetics", "shirt", "Kosmetyki", "Cosmetics Menu", "Aura wokół Twojej postaci. Kosmetyki widzisz tylko Ty.", "An aura around your character. Only you can see cosmetics."); on(); action("open", "Otwórz kosmetyki", "Open cosmetics", () -> mc().setScreen(new BushScreen(mc().currentScreen).tab(2))); }
        protected void pressed(boolean d) { if (d && active()) mc().setScreen(new BushScreen(null).tab(2)); }
        protected void tick() {
            var p = mc().player; if (aura.v == 0 || p == null || mc().world == null || p.isInvisible() || !first.v && mc().options.getPerspective().isFirstPerson()) return; if (++t % (7 - rate.i()) != 0) return;
            Object k = Registries.PARTICLE_TYPE.get(Identifier.of("minecraft", P[aura.v])); if (!(k instanceof net.minecraft.particle.ParticleEffect e)) return; double a = Math.random() * 2 * Math.PI, r = .6 + Math.random() * .3;
            mc().particleManager.addParticle(e, p.getX() + Math.cos(a) * r, p.getY() + .2 + Math.random() * 1.7, p.getZ() + Math.sin(a) * r, 0, .01, 0);
        }
    }
    public static final Cosmetics cosmetics = reg(new Cosmetics());
    public static final Capes.Cape cape = reg(new Capes.Cape());

    public static final class Switcher extends Module {
        final Setting.Key next = add(new Setting.Key("next", "Następny profil", "Next profile", 0, () -> step(1))), prev = add(new Setting.Key("prev", "Poprzedni profil", "Previous profile", 0, () -> step(-1)));
        Switcher() { super(Cat.CUSTOM, "profiles", "user-round-cog", "Przełączanie profili", "Profile Switcher", "Zmienia profil klawiszem, bez wychodzenia z gry.", "Switches profiles with a key while playing."); on(); action("open", "Otwórz profile", "Open profiles", () -> mc().setScreen(new BushScreen(mc().currentScreen).tab(4))); }
        private static void step(int d) { List<String> l = Config.profiles(); if (l.size() < 2) { Toast.show(L.t("Profile", "Profiles"), L.t("Masz tylko jeden profil", "You only have one profile")); return; } Config.use(l.get(((l.indexOf(Config.profile) + d) % l.size() + l.size()) % l.size())); }
        protected void pressed(boolean d) { if (d && active()) step(1); }
    }
    public static final Switcher switcher = reg(new Switcher());

    public static final class Presets extends Module {
        public static final String[][] SETS = {
            {"PvP", "PvP", "swords", "Klawisze, CPS, zbroja, mikstury i celownik", "Keystrokes, CPS, armor, potions and crosshair", "fps cps keystrokes armor potions ping crosshair zoom sprint hitcolor"},
            {"Przetrwanie", "Survival", "pickaxe", "Współrzędne, znaczniki, zbroja i zegar", "Coordinates, waypoints, armor and clock", "fps coords direction armor clock waypoints itemcounter zoom inventory potions"},
            {"Wydajność", "Performance", "zap", "Optymalizator i panel wydajności", "Optimizer and performance panel", "perfhud optimizer dynamicfps particles animations memory zoom"},
            {"Nagrywanie", "Recording", "video", "Czysty ekran i rozmycie ruchu", "Clean screen and motion blur", "motionblur zoom itemphysics"}};
        private static final Set<String> KEEP = Set.of("hudeditor", "mainmenu", "quickplay", "shortcuts", "cosmetics", "cape", "profiles", "presets", "theme", "freelook", "dynamicfps");
        Presets() { super(Cat.CUSTOM, "presets", "sliders-horizontal", "Zestawy modułów", "Module Presets", "Gotowe zestawy: PvP, Przetrwanie, Wydajność i Nagrywanie.", "Ready sets: PvP, Survival, Performance and Recording."); on(); for (String[] s : SETS) action(s[1], "Włącz: " + s[0], "Apply: " + s[1], () -> use(s)); }
        public static void use(String[] s) { Set<String> want = new HashSet<>(Arrays.asList(s[5].split(" "))); for (Module m : ALL) if (!KEEP.contains(m.id) || want.contains(m.id)) m.set(want.contains(m.id)); Config.save(); Toast.show(L.t("Zestaw", "Preset"), L.t(s[0], s[1])); }
    }
    public static final Presets presets = reg(new Presets());

    public static final class ThemeMod extends Module {
        public final Setting.Mode set = mode("set", "Zestaw kolorów", "Color set", 0, "Bush Violet|Noc|Zachód słońca|Las|Lawa|Popiół|Własny", "Bush Violet|Night|Sunset|Forest|Lava|Ash|Custom"), font = mode("font", "Czcionka", "Font", 0, "Nowoczesna|Minecraft", "Modern|Minecraft"); public final Setting.Col a = col("a", "Kolor główny", "Main color", 0xFF9B4DFF), b = col("b", "Kolor dodatkowy", "Second color", 0xFFD65CFF);
        public final Setting.Num glass = num("glass", "Krycie okna menu", "Menu opacity", 94, 60, 100, 2, "%"), round = num("round", "Zaokrąglenie HUD", "HUD rounding", 4, 0, 10, 1, ""), size = num("size", "Rozmiar menu", "Menu size", 100, 70, 125, 5, "%"); public final Setting.Bool anim = bool("anim", "Animacje menu", "Menu animations", true);
        ThemeMod() { super(Cat.CUSTOM, "theme", "palette", "Motyw klienta", "Client Theme", "Kolory, czcionka i animacje całego klienta.", "Colors, font and animations of the whole client."); on(); a.when(() -> set.v == 6); b.when(() -> set.v == 6); }
        protected void disabled() { for (Setting s : settings) s.reset(); on = true; Toast.show(name(), L.t("Przywrócono wygląd domyślny", "Default look restored")); }
    }
    public static final ThemeMod theme = reg(new ThemeMod());
}
