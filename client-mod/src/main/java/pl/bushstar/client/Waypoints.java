package pl.bushstar.client;

import com.google.gson.*;
import java.util.*;

/** Znaczniki zapisane osobno dla każdego świata i serwera. */
public final class Waypoints {
    private Waypoints() {}
    public static final class P { public String name, dim; public int x, y, z, color; public boolean on = true; }
    private static final Map<String, List<P>> all = new LinkedHashMap<>(); private static boolean read;

    private static void init() {
        if (read) return; read = true;
        if (!Config.state.has("waypoints")) return;
        for (Map.Entry<String, JsonElement> e : Config.state.getAsJsonObject("waypoints").entrySet()) {
            List<P> l = new ArrayList<>();
            for (JsonElement q : e.getValue().getAsJsonArray()) try {
                JsonObject o = q.getAsJsonObject(); P p = new P(); p.name = o.get("name").getAsString(); p.dim = o.get("dim").getAsString(); p.x = o.get("x").getAsInt(); p.y = o.get("y").getAsInt(); p.z = o.get("z").getAsInt(); p.color = o.get("color").getAsInt(); p.on = o.get("on").getAsBoolean(); l.add(p);
            } catch (RuntimeException x) { Bush.log("Pominieto uszkodzony znacznik", x); }
            all.put(e.getKey(), l);
        }
    }
    static JsonObject save() {
        init(); JsonObject r = new JsonObject();
        all.forEach((k, l) -> { if (l.isEmpty()) return; JsonArray a = new JsonArray(); for (P p : l) { JsonObject o = new JsonObject(); o.addProperty("name", p.name); o.addProperty("dim", p.dim); o.addProperty("x", p.x); o.addProperty("y", p.y); o.addProperty("z", p.z); o.addProperty("color", p.color); o.addProperty("on", p.on); a.add(o); } r.add(k, a); });
        return r;
    }
    static String place() {
        var mc = Bush.mc(); if (mc.world == null) return null;
        if (mc.getServer() != null) return "sp:" + mc.getServer().getSaveProperties().getLevelName();
        var s = mc.getCurrentServerEntry(); return "mp:" + (s == null ? "?" : s.address.toLowerCase(Locale.ROOT));
    }
    public static String dim() { return Bush.mc().world.getRegistryKey().getValue().toString(); }
    public static List<P> here() { init(); String k = place(); return k == null ? new ArrayList<>() : all.computeIfAbsent(k, x -> new ArrayList<>()); }
    public static P add(String name) {
        var p = Bush.mc().player; P w = new P(); w.name = name; w.dim = dim(); w.x = (int) Math.floor(p.getX()); w.y = (int) Math.floor(p.getY()); w.z = (int) Math.floor(p.getZ());
        w.color = Theme.SETS[here().size() % Theme.SETS.length][here().size() / Theme.SETS.length % 2]; here().add(w); Config.dirty(); return w;
    }
}
