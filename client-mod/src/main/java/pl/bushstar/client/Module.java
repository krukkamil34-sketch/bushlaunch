package pl.bushstar.client;

import java.util.*;

/** Jeden moduł klienta: włącznik, klawisz i ustawienia. Błąd modułu wyłącza tylko ten moduł, nie grę. */
public class Module {
    public enum Cat {
        HUD("HUD", "HUD", "gauge"), PERF("Wydajność", "Performance", "zap"), VISUAL("Wygląd", "Visuals", "eye"),
        UI("Interfejs", "Interface", "layout-dashboard"), GAME("Rozgrywka", "Gameplay", "swords"), CUSTOM("Personalizacja", "Customization", "palette");
        final String pl, en; public final String icon;
        Cat(String p, String e, String i) { pl = p; en = e; icon = i; }
        public String label() { return L.t(pl, en); }
    }
    public final String id, icon; final String pl, en, dpl, den; public final Cat cat;
    public final List<Setting> settings = new ArrayList<>();
    public boolean on, def; public int key, defKey; public String error;

    protected Module(Cat cat, String id, String icon, String pl, String en, String dpl, String den) { this.cat = cat; this.id = id; this.icon = icon; this.pl = pl; this.en = en; this.dpl = dpl; this.den = den; }
    public String name() { return L.t(pl, en); }
    public String desc() { return L.t(dpl, den); }
    public boolean active() { return on && error == null; }

    protected Module on() { on = def = true; return this; }
    protected Module bind(int k) { key = defKey = k; return this; }
    protected <T extends Setting> T add(T s) { settings.add(s); s.changed = () -> guard(this::changed); return s; }
    protected Setting.Bool bool(String i, String p, String e, boolean d) { return add(new Setting.Bool(i, p, e, d)); }
    protected Setting.Num num(String i, String p, String e, double d, double a, double b, double s, String u) { return add(new Setting.Num(i, p, e, d, a, b, s, u)); }
    protected Setting.Col col(String i, String p, String e, int d) { return add(new Setting.Col(i, p, e, d)); }
    protected Setting.Mode mode(String i, String p, String e, int d, String o, String oe) { return add(new Setting.Mode(i, p, e, d, o, oe)); }
    protected Setting.Str str(String i, String p, String e, String d, int max) { return add(new Setting.Str(i, p, e, d, max)); }
    protected Setting.Action action(String i, String p, String e, Runnable r) { return add(new Setting.Action(i, p, e, r)); }

    protected void enabled() {}
    protected void disabled() {}
    /** Po zmianie dowolnego ustawienia. */
    protected void changed() {}
    protected void tick() {}
    /** Po wczytaniu profilu, gdy moduł był włączony lub wyłączony plikiem. */
    protected void loaded() {}
    /** Naciśnięcie przypisanego klawisza w grze. Domyślnie przełącza moduł. */
    protected void pressed(boolean down) { if (down) { set(!on); Toast.show(name(), on ? L.t("Włączono", "Enabled") : L.t("Wyłączono", "Disabled")); } }

    public final void set(boolean v) {
        if (v == on && error == null) return;
        error = null; on = v;
        guard(v ? this::enabled : this::disabled);
        Config.dirty();
    }
    public final void guard(Runnable r) {
        try { r.run(); }
        catch (Throwable t) {
            Bush.log("Modul " + id + " wylaczony po bledzie", t);
            boolean first = error == null; error = t.getClass().getSimpleName() + (t.getMessage() == null ? "" : ": " + t.getMessage());
            if (first) Toast.show(name(), L.t("Moduł zatrzymany po błędzie", "Module stopped after an error"));
        }
    }
    public void reset() { for (Setting s : settings) s.reset(); key = defKey; guard(this::changed); Config.dirty(); }
}
