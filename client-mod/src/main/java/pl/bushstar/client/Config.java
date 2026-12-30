package pl.bushstar.client;

import com.google.gson.*;
import java.io.*;
import java.nio.file.*;
import java.util.*;
import net.fabricmc.loader.api.FabricLoader;

/** Zapis ustawień na dysku: config/bushclient. Pliki podmieniane są w całości, a uszkodzone odkładane na bok. */
public final class Config {
    private Config() {}
    private static final Gson G = new GsonBuilder().setPrettyPrinting().disableHtmlEscaping().create();
    static Path dir; public static String profile = "Domyślny"; public static JsonObject state = new JsonObject();
    private static long dirtyAt; private static boolean loading;

    public static final int MENU_KEY = 344; // prawy Shift
    public static int menuKey = MENU_KEY;

    static void load() {
        dir = FabricLoader.getInstance().getConfigDir().resolve("bushclient");
        try { Files.createDirectories(dir.resolve("profiles")); Files.createDirectories(dir.resolve("capes")); } catch (IOException e) { Bush.log("Brak dostepu do katalogu ustawien", e); }
        JsonObject s = read(dir.resolve("state.json")); if (s != null) state = s;
        if (state.has("profile")) profile = state.get("profile").getAsString();
        if (state.has("menuKey")) menuKey = state.get("menuKey").getAsInt();
        if (state.has("language")) L.mode = state.get("language").getAsInt();
        JsonObject p = read(file(profile)); if (p != null) apply(p, false); else dirty();
    }
    private static JsonObject read(Path f) {
        if (!Files.isRegularFile(f)) return null;
        try { return JsonParser.parseString(Files.readString(f)).getAsJsonObject(); }
        catch (Exception e) {
            Bush.log("Uszkodzony plik " + f.getFileName() + " - odlozony na bok", e);
            try { Files.move(f, f.resolveSibling(f.getFileName() + ".uszkodzony-" + System.currentTimeMillis())); } catch (IOException x) { Bush.log("Nie mozna odlozyc pliku", x); }
            return null;
        }
    }
    private static void write(Path f, JsonObject o) throws IOException {
        Path t = f.resolveSibling(f.getFileName() + ".tmp"); Files.writeString(t, G.toJson(o));
        try { Files.move(t, f, StandardCopyOption.ATOMIC_MOVE, StandardCopyOption.REPLACE_EXISTING); } catch (AtomicMoveNotSupportedException e) { Files.move(t, f, StandardCopyOption.REPLACE_EXISTING); }
    }
    static Path file(String name) { return dir.resolve("profiles").resolve(slug(name) + ".json"); }
    /** Nazwa pliku tylko ze znaków ASCII; gdy coś trzeba było zamienić, dopisuje skrót nazwy, żeby pliki się nie pomyliły. */
    static String slug(String s) {
        s = s.trim(); StringBuilder b = new StringBuilder(); for (char ch : s.toCharArray()) b.append(ch >= '0' && ch <= '9' || ch >= 'a' && ch <= 'z' || ch >= 'A' && ch <= 'Z' || ch == '-' ? ch : '_');
        String r = b.length() > 40 ? b.substring(0, 40) : b.toString(); return r.contentEquals(s) && !r.isEmpty() ? r : r + "_" + Integer.toHexString(s.hashCode());
    }

    public static void dirty() { if (!loading) dirtyAt = System.currentTimeMillis(); }
    static void autosave() { if (dirtyAt != 0 && System.currentTimeMillis() - dirtyAt > 1500) save(); }
    public static void save() {
        dirtyAt = 0; if (dir == null) return;
        try {
            state.addProperty("profile", profile); state.addProperty("menuKey", menuKey); state.addProperty("language", L.mode); state.add("waypoints", Waypoints.save());
            write(dir.resolve("state.json"), state); write(file(profile), dump(profile));
        } catch (Exception e) { Bush.log("Nie udalo sie zapisac ustawien", e); }
    }

    static JsonObject dump(String name) {
        JsonObject r = new JsonObject(), ms = new JsonObject(); r.addProperty("name", name); r.addProperty("version", 1);
        for (Module m : Mods.ALL) {
            JsonObject o = new JsonObject(), s = new JsonObject(); o.addProperty("on", m.on); o.addProperty("key", m.key);
            for (Setting t : m.settings) { JsonElement e = t.save(); if (e != null) s.add(t.id, e); }
            o.add("set", s);
            if (m instanceof HudModule h) { JsonArray a = new JsonArray(); a.add(h.ax); a.add(h.ay); a.add(h.dx); a.add(h.dy); o.add("pos", a); }
            ms.add(m.id, o);
        }
        r.add("modules", ms); return r;
    }
    /** live – zmiana w trakcie gry: moduły dostają sygnał o włączeniu i wyłączeniu. */
    static void apply(JsonObject p, boolean live) {
        loading = true;
        try {
            JsonObject ms = p.has("modules") ? p.getAsJsonObject("modules") : new JsonObject();
            for (Module m : Mods.ALL) {
                boolean was = m.on; for (Setting s : m.settings) s.reset(); m.key = m.defKey; boolean on = m.def; if (m instanceof HudModule h) h.home();
                if (ms.has(m.id)) try {
                    JsonObject o = ms.getAsJsonObject(m.id); if (o.has("on")) on = o.get("on").getAsBoolean(); if (o.has("key")) m.key = o.get("key").getAsInt();
                    JsonObject s = o.has("set") ? o.getAsJsonObject("set") : new JsonObject();
                    for (Setting t : m.settings) if (s.has(t.id)) try { t.read(s.get(t.id)); } catch (RuntimeException e) { t.reset(); }
                    if (m instanceof HudModule h && o.has("pos")) { JsonArray a = o.getAsJsonArray("pos"); h.ax = clamp(a.get(0).getAsInt()); h.ay = clamp(a.get(1).getAsInt()); h.dx = fin(a.get(2).getAsFloat()); h.dy = fin(a.get(3).getAsFloat()); }
                } catch (RuntimeException e) { Bush.log("Pominieto ustawienia modulu " + m.id, e); }
                if (!live) m.on = on; else if (on != was) m.set(on); else if (on) m.guard(m::changed);
            }
        } finally { loading = false; }
    }
    private static int clamp(int v) { return Math.max(0, Math.min(2, v)); }
    private static float fin(float v) { return Float.isFinite(v) ? v : 0; }

    // ---- profile ----
    public static List<String> profiles() {
        TreeSet<String> r = new TreeSet<>(String.CASE_INSENSITIVE_ORDER); r.add(profile);
        try (DirectoryStream<Path> d = Files.newDirectoryStream(dir.resolve("profiles"), "*.json")) {
            for (Path f : d) try { JsonObject o = JsonParser.parseString(Files.readString(f)).getAsJsonObject(); r.add(o.has("name") ? o.get("name").getAsString() : f.getFileName().toString().replace(".json", "")); } catch (Exception e) { /* uszkodzony profil pomijamy na liscie */ }
        } catch (IOException e) { Bush.log("Nie mozna odczytac profili", e); }
        return new ArrayList<>(r);
    }
    public static void use(String name) {
        if (name.equals(profile)) return;
        save(); JsonObject p = read(file(name)); profile = name; if (p != null) apply(p, true);
        save(); Toast.show(L.t("Profil", "Profile"), name);
    }
    /** Tworzy profil jako kopię bieżącego. Zwraca nazwę albo null, gdy taki już jest. */
    public static String create(String name) {
        name = name.trim(); if (name.isEmpty() || Files.exists(file(name))) return null;
        save(); profile = name; save(); return name;
    }
    public static boolean rename(String to) {
        to = to.trim(); if (to.isEmpty() || Files.exists(file(to))) return false;
        Path old = file(profile); profile = to; save(); try { Files.deleteIfExists(old); } catch (IOException e) { Bush.log("Stary plik profilu zostal", e); } return true;
    }
    public static boolean delete(String name) { if (name.equals(profile)) return false; try { return Files.deleteIfExists(file(name)); } catch (IOException e) { return false; } }
    public static String export() { return new Gson().toJson(dump(profile)); }
    public static boolean paste(String json) {
        try {
            JsonObject p = JsonParser.parseString(json).getAsJsonObject(); if (!p.has("modules")) return false;
            String base = p.has("name") ? p.get("name").getAsString() : "Import", n = base; if (n.length() > 24) n = base = base.substring(0, 24);
            for (int i = 2; Files.exists(file(n)); i++) n = base + " " + i;
            save(); profile = n; apply(p, true); save(); return true;
        } catch (RuntimeException e) { return false; }
    }
    public static Path folder() { return dir; }
}
