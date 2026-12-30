package pl.bushstar.any;

import com.google.gson.*;
import java.io.*;
import java.nio.*;
import java.util.*;
import java.util.zip.*;
import pl.bushstar.any.mc.Identifier;

/** Jedna tekstura ze wszystkimi grafikami klienta. */
public final class Atlas {
    private Atlas() {}
    public static int W = 1, H = 1; private static final Map<String, Identifier> at = new HashMap<>();
    static Identifier get(String n) { Identifier i = at.get(n); if (i == null) throw new IllegalStateException("Brak grafiki " + n); return i; }
    static ByteBuffer load() throws IOException {
        JsonObject j = Draw.json("atlas.json"); W = j.get("w").getAsInt(); H = j.get("h").getAsInt(); for (Map.Entry<String, JsonElement> e : j.getAsJsonObject("at").entrySet()) { JsonArray a = e.getValue().getAsJsonArray(); at.put(e.getKey(), new Identifier(a.get(0).getAsInt(), a.get(1).getAsInt(), a.get(2).getAsInt(), a.get(3).getAsInt())); }
        ByteBuffer b = ByteBuffer.allocateDirect(W * H * 4).order(ByteOrder.nativeOrder()); byte[] t = new byte[65536]; try (InputStream in = new InflaterInputStream(Draw.open("atlas.bin"))) { for (int n; (n = in.read(t)) > 0; ) b.put(t, 0, n); } ((Buffer) b).flip(); if (b.limit() != W * H * 4) throw new IOException("uszkodzona tekstura"); return b;
    }
}
