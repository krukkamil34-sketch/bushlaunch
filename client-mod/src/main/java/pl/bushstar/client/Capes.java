package pl.bushstar.client;

import java.io.*;
import java.nio.file.*;
import java.util.*;
import net.minecraft.client.texture.NativeImage;
import net.minecraft.util.Identifier;

/** Peleryny: gotowe wzory rysowane przez klienta i własne pliki PNG. Widzi je tylko właściciel klienta. */
public final class Capes {
    private Capes() {}
    public static final String[][] SETS = {{"Bush", "Bush"}, {"Zmierzch", "Dusk"}, {"Gwiazdy", "Stars"}, {"Paski", "Stripes"}, {"Szachownica", "Checker"}, {"Karmazyn", "Crimson"}, {"Szmaragd", "Emerald"}, {"Obsydian", "Obsidian"}};
    private static final Map<String, Identifier> done = new HashMap<>(); private static final Set<String> bad = new HashSet<>();

    public static final class Cape extends Module {
        public final Setting.Str pick = str("pick", "Wzór", "Design", "0", 80);
        Cape() { super(Cat.CUSTOM, "cape", "flag-triangle-right", "Peleryna", "Custom Cape", "Gotowy wzór albo własny plik PNG z folderu capes. Widzisz ją tylko Ty.", "A ready design or your own PNG from the capes folder. Only you can see it."); pick.when(() -> false); action("open", "Wybierz pelerynę", "Choose a cape", () -> Bush.mc().setScreen(new pl.bushstar.client.ui.BushScreen(Bush.mc().currentScreen).tab(2))); }
        public Identifier texture() { return get(pick.v); }
    }
    private static Object last, made; private static Identifier lastId;
    /** Skórka gracza z podmienioną peleryną (trzecie pole rekordu). Reszta skórki zostaje bez zmian. */
    public static net.minecraft.client.util.SkinTextures wear(net.minecraft.client.util.SkinTextures s) {
        Identifier id = Mods.cape.texture(); if (id == null || s == null) return s;
        if (last != s || lastId != id) { made = Rec.with(s, 2, id); last = s; lastId = id; }
        return (net.minecraft.client.util.SkinTextures) made;
    }
    public static List<String> files() {
        List<String> r = new ArrayList<>(); try (DirectoryStream<Path> d = Files.newDirectoryStream(Config.dir.resolve("capes"), "*.png")) { for (Path f : d) if (r.size() < 24) r.add(f.getFileName().toString()); } catch (IOException e) { Bush.log("Nie mozna odczytac folderu peleryn", e); } Collections.sort(r); return r;
    }
    public static void refresh() { bad.clear(); done.keySet().removeIf(k -> k.endsWith(".png")); }
    public static Identifier get(String k) {
        Identifier id = done.get(k); if (id != null || bad.contains(k)) return id;
        try {
            NativeImage m; if (k.endsWith(".png")) { Path f = Config.dir.resolve("capes").resolve(Path.of(k).getFileName().toString()); if (Files.size(f) > 4_000_000) throw new IOException("za duzy plik"); try (InputStream in = Files.newInputStream(f)) { m = NativeImage.read(in); } if (m.getWidth() != m.getHeight() * 2) throw new IOException("peleryna musi miec proporcje 2:1, np. 64x32"); }
            else m = paint(Integer.parseInt(k));
            id = Draw.register("cape_" + Integer.toHexString(k.hashCode()), m); done.put(k, id); return id;
        } catch (Exception e) { bad.add(k); Bush.log("Peleryna " + k + " pominieta", e); return null; }
    }
    /** Kolor wzoru n w punkcie tyłu peleryny (0..1). */
    static int color(int n, float u, float v) {
        return switch (n) {
            case 0 -> Theme.mix(0xFF4A1F8C, 0xFF150A2B, v); case 1 -> v < .55f ? Theme.mix(0xFF2A1458, 0xFFB04CD9, v / .55f) : Theme.mix(0xFFB04CD9, 0xFFFF9E7A, (v - .55f) / .45f); case 2 -> Theme.mix(0xFF0B0718, 0xFF2A1A52, v);
            case 3 -> ((int) (u * 5) & 1) == 0 ? Theme.mix(0xFF7A3BE0, 0xFF4F1FA8, v) : Theme.mix(0xFF1A1030, 0xFF120B1F, v); case 4 -> ((int) (u * 5) + (int) (v * 8) & 1) == 0 ? 0xFF8A4BEA : 0xFF1B1130; case 5 -> Theme.mix(0xFFB3203C, 0xFF3A0714, v); case 6 -> Theme.mix(0xFF25B07A, 0xFF063326, v); default -> Theme.mix(0xFF1E1A2B, 0xFF07050D, v);
        };
    }
    private static NativeImage paint(int n) throws IOException {
        int K = 8; NativeImage m = new NativeImage(64 * K, 32 * K, true); Random r = new Random(7 + n); for (int y = 0; y < 17 * K; y++) for (int x = 0; x < 22 * K; x++) m.setColorArgb(x, y, color(n, ((x + 9 * K) % (10 * K)) / (10f * K), Math.max(0, y - K) / (16f * K)));
        for (int y = 0; y < 22 * K; y++) for (int x = 22 * K; x < 46 * K; x++) m.setColorArgb(x, y, color(n, (x - 22 * K) / (24f * K), y / (22f * K)));
        if (n == 2) for (int i = 0; i < 46; i++) { int x = K + r.nextInt(10 * K - 3), y = K + r.nextInt(16 * K - 3), s = r.nextInt(5) == 0 ? 3 : r.nextInt(2) + 1; for (int a = 0; a < s; a++) for (int b = 0; b < s; b++) m.setColorArgb(x + a, y + b, r.nextInt(3) == 0 ? 0xFFD65CFF : 0xFFF3EFFC); }
        if (n == 0 || n == 7) try (InputStream in = Draw.open("logo.png"); NativeImage l = NativeImage.read(in)) { int S = 7 * K, ox = K + (10 * K - S) / 2, oy = K + 3 * K; for (int y = 0; y < S; y++) for (int x = 0; x < S; x++) { int c = l.getColorArgb(x * l.getWidth() / S, y * l.getHeight() / S); if (c >>> 24 > 20) m.setColorArgb(ox + x, oy + y, Theme.mix(m.getColorArgb(ox + x, oy + y), c | 0xFF000000, (c >>> 24) / 255f)); } }
        return m;
    }
}
