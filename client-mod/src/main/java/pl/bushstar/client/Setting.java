package pl.bushstar.client;

import com.google.gson.*;
import java.util.*;
import java.util.function.BooleanSupplier;

/** Ustawienia modułów. Każde potrafi się zapisać, wczytać i przywrócić wartość domyślną. */
public abstract class Setting {
    public final String id; final String pl, en;
    public BooleanSupplier visible = () -> true;
    public Runnable changed = () -> {};
    Setting(String id, String pl, String en) { this.id = id; this.pl = pl; this.en = en; }
    public String name() { return L.t(pl, en); }
    abstract JsonElement save();
    abstract void read(JsonElement e);
    public abstract void reset();
    @SuppressWarnings("unchecked") public <T extends Setting> T when(BooleanSupplier v) { visible = v; return (T) this; }
    public void touch() { changed.run(); Config.dirty(); }

    public static final class Bool extends Setting {
        public boolean v; final boolean d;
        Bool(String i, String p, String e, boolean d) { super(i, p, e); v = this.d = d; }
        JsonElement save() { return new JsonPrimitive(v); }
        void read(JsonElement e) { v = e.getAsBoolean(); }
        public void reset() { v = d; }
    }
    public static final class Num extends Setting {
        public double v; final double d; public final double min, max, step; public final String unit;
        Num(String i, String p, String e, double d, double min, double max, double step, String unit) { super(i, p, e); v = this.d = d; this.min = min; this.max = max; this.step = step; this.unit = unit; }
        public void set(double x) { v = Math.max(min, Math.min(max, Math.round(x / step) * step)); }
        public float f() { return (float) v; }
        public int i() { return (int) Math.round(v); }
        public String show() { return (step >= 1 ? String.valueOf(Math.round(v)) : String.format(Locale.ROOT, step < .1 ? "%.2f" : "%.1f", v)) + unit; }
        JsonElement save() { return new JsonPrimitive(Math.round(v * 1000) / 1000.0); }
        void read(JsonElement e) { double x = e.getAsDouble(); if (Double.isFinite(x)) v = Math.max(min, Math.min(max, x)); }
        public void reset() { v = d; }
    }
    public static final class Col extends Setting {
        public int v; final int d;
        Col(String i, String p, String e, int d) { super(i, p, e); v = this.d = d; }
        JsonElement save() { return new JsonPrimitive(String.format("#%08X", v)); }
        void read(JsonElement e) { v = (int) Long.parseLong(e.getAsString().substring(1), 16); }
        public void reset() { v = d; }
    }
    public static final class Mode extends Setting {
        public int v; final int d; final String[] pls, ens;
        Mode(String i, String p, String e, int d, String pls, String ens) { super(i, p, e); v = this.d = d; this.pls = pls.split("\\|"); this.ens = ens.split("\\|"); }
        public String[] options() { return L.polish() ? pls : ens; }
        JsonElement save() { return new JsonPrimitive(v); }
        void read(JsonElement e) { int x = e.getAsInt(); if (x >= 0 && x < pls.length) v = x; }
        public void reset() { v = d; }
    }
    public static final class Str extends Setting {
        public String v; final String d; public final int max;
        Str(String i, String p, String e, String d, int max) { super(i, p, e); v = this.d = d; this.max = max; }
        JsonElement save() { return new JsonPrimitive(v); }
        void read(JsonElement e) { String s = e.getAsString(); v = s.length() > max ? s.substring(0, max) : s; }
        public void reset() { v = d; }
    }
    public static final class Key extends Setting {
        public int v; final int d; public final Runnable action;
        Key(String i, String p, String e, int d, Runnable action) { super(i, p, e); v = this.d = d; this.action = action; }
        JsonElement save() { return new JsonPrimitive(v); }
        void read(JsonElement e) { v = e.getAsInt(); }
        public void reset() { v = d; }
    }
    /** Lista par: klawisz → tekst albo tekst → tekst. */
    public static final class Pairs extends Setting {
        public final List<String[]> v = new ArrayList<>(); public final boolean keyed; final String aPl, aEn, bPl, bEn; final String[][] d;
        Pairs(String i, String p, String e, boolean keyed, String a, String b, String[]... d) { super(i, p, e); this.keyed = keyed; String[] x = a.split("\\|"), y = b.split("\\|"); aPl = x[0]; aEn = x[1]; bPl = y[0]; bEn = y[1]; this.d = d; reset(); }
        public String a() { return L.t(aPl, aEn); }
        public String b() { return L.t(bPl, bEn); }
        JsonElement save() { JsonArray r = new JsonArray(); for (String[] s : v) { JsonArray q = new JsonArray(); q.add(s[0]); q.add(s[1]); r.add(q); } return r; }
        void read(JsonElement e) { v.clear(); for (JsonElement q : e.getAsJsonArray()) if (v.size() < 24) v.add(new String[]{q.getAsJsonArray().get(0).getAsString(), q.getAsJsonArray().get(1).getAsString()}); }
        public void reset() { v.clear(); for (String[] s : d) v.add(s.clone()); }
    }
    /** Przycisk w ustawieniach – niczego nie zapisuje. */
    public static final class Action extends Setting {
        public final Runnable run;
        Action(String i, String p, String e, Runnable r) { super(i, p, e); run = r; }
        JsonElement save() { return null; }
        void read(JsonElement e) {}
        public void reset() {}
    }
}
