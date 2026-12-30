package pl.bushstar.client;

import com.google.gson.*;
import java.util.*;
import net.minecraft.client.option.*;

/** Zmienia opcje grafiki Minecrafta i potrafi oddać dokładnie te, które gracz miał wcześniej. */
@SuppressWarnings({"rawtypes", "unchecked"})
final class Opts {
    private Opts() {}
    private static SimpleOption get(String id) {
        GameOptions o = Bush.mc().options;
        return switch (id) {
            case "view" -> o.getViewDistance(); case "sim" -> o.getSimulationDistance(); case "gfx" -> o.getGraphicsMode(); case "ao" -> o.getAo(); case "clouds" -> o.getCloudRenderMode();
            case "particles" -> o.getParticles(); case "entity" -> o.getEntityDistanceScaling(); case "vsync" -> o.getEnableVsync(); case "mip" -> o.getMipmapLevels(); case "blend" -> o.getBiomeBlendRadius(); case "shadows" -> o.getEntityShadows();
            case "bob" -> o.getBobView(); case "tilt" -> o.getDamageTiltStrength(); case "distort" -> o.getDistortionEffectScale(); case "fov" -> o.getFovEffectScale();
            default -> throw new IllegalArgumentException(id);
        };
    }
    private static JsonPrimitive pack(Object v) { return v instanceof Boolean b ? new JsonPrimitive(b) : v instanceof Enum e ? new JsonPrimitive(e.ordinal()) : new JsonPrimitive((Number) v); }
    private static Object unpack(SimpleOption o, JsonElement e) {
        Object now = o.getValue();
        if (now instanceof Boolean) return e.getAsBoolean(); if (now instanceof Integer) return e.getAsInt(); if (now instanceof Double) return e.getAsDouble();
        Object[] all = ((Enum) now).getDeclaringClass().getEnumConstants(); return all[Math.max(0, Math.min(all.length - 1, e.getAsInt()))];
    }
    /** owner – moduł, dla którego zapamiętujemy poprzednie wartości. */
    static void apply(String owner, Map<String, Object> want) {
        JsonObject all = Config.state.has("saved") ? Config.state.getAsJsonObject("saved") : new JsonObject(); Config.state.add("saved", all);
        JsonObject mine = all.has(owner) ? all.getAsJsonObject(owner) : new JsonObject(); boolean gfx = false;
        for (String id : new ArrayList<>(mine.keySet())) if (!want.containsKey(id)) { put(id, mine.get(id)); mine.remove(id); gfx |= heavy(id); }
        for (Map.Entry<String, Object> e : want.entrySet()) {
            if (!mine.has(e.getKey())) mine.add(e.getKey(), pack(get(e.getKey()).getValue()));
            put(e.getKey(), pack(e.getValue())); gfx |= heavy(e.getKey());
        }
        if (mine.size() == 0) all.remove(owner); else all.add(owner, mine);
        Bush.mc().options.write(); if (gfx && Bush.mc().world != null) Bush.mc().worldRenderer.reload(); Config.dirty();
    }
    static void restore(String owner) { apply(owner, Map.of()); }
    private static boolean heavy(String id) { return id.equals("gfx") || id.equals("ao") || id.equals("blend"); }
    private static void put(String id, JsonElement v) { SimpleOption o = get(id); Object n = unpack(o, v); if (!n.equals(o.getValue())) o.setValue(n); }
}
