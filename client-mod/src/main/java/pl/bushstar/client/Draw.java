package pl.bushstar.client;

import com.google.gson.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.function.Function;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.render.RenderLayer;
import net.minecraft.client.texture.*;
import net.minecraft.client.util.math.MatrixStack;
import net.minecraft.text.Text;
import net.minecraft.util.Identifier;

/** Rysowanie: zaokrąglone prostokąty, ikony, własna czcionka i przycinanie. Wszystko przez zwykły DrawContext gry. */
@SuppressWarnings({"rawtypes", "unchecked"})
public final class Draw {
    private Draw() {}
    public static final int BODY = 0, BOLD = 1, TITLE = 2;
    private static final int S = 8;
    public static DrawContext c; public static float alpha = 1;
    /** Skala bieżącego ekranu klienta (układ własny → układ gry) – potrzebna do przycinania. */
    public static float k = 1;
    private static final Function LAYER = id -> RenderLayer.getGuiTextured((Identifier) id);
    private static final Map<String, Identifier> TEX = new HashMap<>();
    private static final Font[] FONTS = new Font[3];
    private static final Map<String, Integer> ICONS = new HashMap<>(); private static int iconCols = 10, iconW, iconH;

    private static final class Font { String tex; float size; int w, h; final Map<Character, float[]> g = new HashMap<>(); }

    public static void begin(DrawContext ctx) { c = ctx; alpha = 1; k = 1; }
    private static int a(int col) { return Math.round((col >>> 24) * alpha) << 24 | col & 0xFFFFFF; }

    static InputStream open(String name) {
        InputStream in = Draw.class.getResourceAsStream("/assets/bushclient/" + name);
        if (in == null) throw new IllegalStateException("Brak pliku " + name);
        return in;
    }
    static JsonObject json(String name) { return JsonParser.parseReader(new InputStreamReader(open(name), StandardCharsets.UTF_8)).getAsJsonObject(); }

    /** Tekstura z pliku klienta – wczytywana raz, przy pierwszym użyciu. */
    public static Identifier tex(String name) {
        Identifier id = TEX.get(name);
        if (id == null) {
            try (InputStream in = open(name + ".png")) { id = register(name, NativeImage.read(in)); }
            catch (IOException e) { throw new UncheckedIOException(e); }
        }
        return id;
    }
    public static Identifier register(String name, NativeImage img) {
        NativeImageBackedTexture t = new NativeImageBackedTexture(img); t.setFilter(true, false);
        Identifier id = Identifier.of("bushclient", "dyn/" + name); Bush.mc().getTextureManager().registerTexture(id, t); TEX.put(name, id); return id;
    }

    private static int q(float v) { return Math.round(v * S); }
    public static void image(Identifier id, float x, float y, float w, float h, float u, float v, int rw, int rh, int tw, int th, int col) {
        col = a(col); if (col >>> 24 == 0) return;
        MatrixStack m = c.getMatrices(); m.push(); m.scale(1f / S, 1f / S, 1f);
        int X = q(x), Y = q(y); c.drawTexture(LAYER, id, X, Y, u, v, q(x + w) - X, q(y + h) - Y, rw, rh, tw, th, col); m.pop();
    }
    public static void image(String name, float x, float y, float w, float h, int col) { image(tex(name), x, y, w, h, 0, 0, 1, 1, 1, 1, col); }

    public static void rect(float x, float y, float w, float h, int col) { if (w > 0 && h > 0) image(tex("ui"), x, y, w, h, 31, 31, 2, 2, 128, 64, col); }
    public static void round(float x, float y, float w, float h, float r, int col) {
        if (w <= 0 || h <= 0) return;
        r = Math.min(r, Math.min(w, h) / 2);
        if (r < .5f) { rect(x, y, w, h, col); return; }
        Identifier t = tex("ui");
        image(t, x, y, r, r, 1, 1, 31, 31, 128, 64, col); image(t, x + w - r, y, r, r, 32, 1, 31, 31, 128, 64, col);
        image(t, x, y + h - r, r, r, 1, 32, 31, 31, 128, 64, col); image(t, x + w - r, y + h - r, r, r, 32, 32, 31, 31, 128, 64, col);
        rect(x + r, y, w - 2 * r, r, col); rect(x + r, y + h - r, w - 2 * r, r, col); rect(x, y + r, w, h - 2 * r, col);
    }
    /** Ramka: kolor obrysu pod spodem, wypełnienie na wierzchu. */
    public static void framed(float x, float y, float w, float h, float r, int line, int fill) { round(x, y, w, h, r, line); round(x + .75f, y + .75f, w - 1.5f, h - 1.5f, Math.max(0, r - .75f), fill); }
    public static void glow(float x, float y, float r, int col) { image(tex("ui"), x - r, y - r, 2 * r, 2 * r, 65, 1, 62, 62, 128, 64, col); }
    public static void grad(float x, float y, float w, float h, int top, int bottom) {
        MatrixStack m = c.getMatrices(); m.push(); m.scale(1f / S, 1f / S, 1f); c.fillGradient(q(x), q(y), q(x + w), q(y + h), a(top), a(bottom)); m.pop();
    }
    public static void icon(String name, float x, float y, float size, int col) {
        if (ICONS.isEmpty()) { JsonObject j = json("icons.json"); iconCols = j.get("cols").getAsInt(); iconW = j.get("w").getAsInt(); iconH = j.get("h").getAsInt(); int i = 0; for (JsonElement e : j.getAsJsonArray("names")) ICONS.put(e.getAsString(), i++); }
        Integer n = ICONS.get(name); if (n == null) return;
        image(tex("icons"), x, y, size, size, n % iconCols * 64, n / iconCols * 64, 64, 64, iconW, iconH, col);
    }

    private static Font font(int f) {
        if (FONTS[f] == null) {
            JsonObject all = json("fonts.json"); String[] n = {"body", "bold", "title"};
            for (int i = 0; i < 3; i++) {
                JsonObject j = all.getAsJsonObject(n[i]); Font o = new Font(); o.tex = "font_" + n[i]; o.size = j.get("size").getAsFloat(); o.w = j.get("w").getAsInt(); o.h = j.get("h").getAsInt();
                for (Map.Entry<String, JsonElement> e : j.getAsJsonObject("g").entrySet()) { float[] v = new float[7]; for (int q = 0; q < 7; q++) v[q] = e.getValue().getAsJsonArray().get(q).getAsFloat(); o.g.put(e.getKey().charAt(0), v); }
                FONTS[i] = o;
            }
        }
        return FONTS[f];
    }
    /** Czy tekst da się narysować naszą czcionką (inaczej rysuje go czcionka gry). */
    private static boolean own(String s, int f) {
        if (Theme.pixel() && f != TITLE) return false;
        Map<Character, float[]> g = font(f).g; for (int i = 0; i < s.length(); i++) if (!g.containsKey(s.charAt(i))) return false;
        return true;
    }
    public static float width(String s, float size, int f) {
        if (!own(s, f)) return Bush.mc().textRenderer.getWidth(s) * size / 9.5f;
        Font o = font(f); float w = 0; for (int i = 0; i < s.length(); i++) w += o.g.get(s.charAt(i))[6]; return w * size / o.size;
    }
    /** y – górna krawędź wiersza o wysokości równej rozmiarowi. */
    public static void text(String s, float x, float y, float size, int col, int f) {
        if (s.isEmpty() || Math.round((col >>> 24) * alpha) < 5) return;
        MatrixStack m = c.getMatrices(); m.push();
        if (!own(s, f)) { float q = size / 9.5f; m.translate(x, y + size * .08f, 0f); m.scale(q, q, 1f); c.drawText(Bush.mc().textRenderer, s, 0, 0, a(col), true); m.pop(); return; }
        Font o = font(f); float q = size / o.size, pen = 0; Identifier t = tex(o.tex); col = a(col); m.translate(x, y + size * .86f, 0f); m.scale(q, q, 1f);
        for (int i = 0; i < s.length(); i++) {
            float[] g = o.g.get(s.charAt(i));
            if (g[2] > 0) c.drawTexture(LAYER, t, Math.round(pen + g[4]) - 1, (int) g[5] - 1, g[0] - 1, g[1] - 1, (int) g[2] + 2, (int) g[3] + 2, (int) g[2] + 2, (int) g[3] + 2, o.w, o.h, col);
            pen += g[6];
        }
        m.pop();
    }
    public static void center(String s, float x, float y, float size, int col, int f) { text(s, x - width(s, size, f) / 2, y, size, col, f); }
    public static void right(String s, float x, float y, float size, int col, int f) { text(s, x - width(s, size, f), y, size, col, f); }
    /** Skraca tekst z wielokropkiem. */
    public static String cut(String s, float max, float size, int f) {
        if (width(s, size, f) <= max) return s;
        while (!s.isEmpty() && width(s + "…", size, f) > max) s = s.substring(0, s.length() - 1);
        return s.stripTrailing() + "…";
    }
    public static List<String> wrap(String s, float max, float size, int f) {
        List<String> r = new ArrayList<>(); String l = "";
        for (String p : s.split(" ")) { String n = l.isEmpty() ? p : l + " " + p; if (!l.isEmpty() && width(n, size, f) > max) { r.add(l); l = p; } else l = n; }
        r.add(l); return r;
    }
    /** Tekst gry z zachowaniem kolorów (nazwy graczy, tablica wyników). */
    public static void game(Text t, float x, float y, float scale, int col) {
        if (Math.round((col >>> 24) * alpha) < 5) return;
        MatrixStack m = c.getMatrices(); m.push(); m.translate(x, y, 0f); m.scale(scale, scale, 1f); c.drawText(Bush.mc().textRenderer, t, 0, 0, a(col), true); m.pop();
    }
    public static float gameWidth(Text t) { return Bush.mc().textRenderer.getWidth(t); }

    public static void clip(float x, float y, float w, float h) {
        c.draw(); MatrixStack m = c.getMatrices(); m.push(); m.loadIdentity();
        c.enableScissor((int) Math.floor(x * k), (int) Math.floor(y * k), (int) Math.ceil((x + w) * k), (int) Math.ceil((y + h) * k)); m.pop();
    }
    public static void unclip() { c.draw(); c.disableScissor(); }
}
