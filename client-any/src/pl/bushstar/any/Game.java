package pl.bushstar.any;

import java.io.*;
import java.lang.reflect.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.util.*;
import pl.bushstar.any.boot.Boot;

/**
 * Odczyt danych z gry po oficjalnych nazwach Mojang (plik mapowań pobiera launcher). Gdy czegoś w danej wersji nie ma,
 * zwraca null, a zależne od tego moduły są pokazane jako niedostępne.
 */
public final class Game {
    private Game() {}
    private static final class C { String obf; final Map<String, List<String[]>> f = new HashMap<>(), m = new HashMap<>(); Class<?> k; boolean tried; }
    private static final Map<String, C> map = new HashMap<>(); private static final Map<String, Object> cache = new HashMap<>(); private static final Object NONE = new Object(); private static volatile boolean ready; private static ClassLoader cl; private static boolean plain; private static Object fabric;
    private static final String MC = "net.minecraft.client.Minecraft", E = "net.minecraft.world.entity.Entity", L = "net.minecraft.world.entity.LivingEntity", O = "net.minecraft.client.Options", W = "net.minecraft.world.level.Level", I = "net.minecraft.world.item.ItemStack", FX = "net.minecraft.world.effect.MobEffectInstance", KM = "net.minecraft.client.KeyMapping", OI = "net.minecraft.client.OptionInstance", CP = "net.minecraft.client.multiplayer.ClientPacketListener", PI = "net.minecraft.client.multiplayer.PlayerInfo", RK = "net.minecraft.resources.ResourceKey", CO = "net.minecraft.network.chat.Component", LP = "net.minecraft.client.player.LocalPlayer", ES = "net.minecraft.world.entity.EquipmentSlot", I18 = "net.minecraft.client.resources.language.I18n", GU = "net.minecraft.client.gui.Gui", TS = "net.minecraft.client.gui.screens.TitleScreen", LO = "net.minecraft.client.gui.screens.LoadingOverlay", AW = "net.minecraft.client.gui.components.AbstractWidget";
    private static final Set<String> WANT = new HashSet<>(Arrays.asList(MC, E, L, O, W, I, FX, KM, OI, CP, PI, RK, CO, LP, ES, I18, GU, LO, AW));

    static void start(String file) {
        cl = Thread.currentThread().getContextClassLoader(); if (cl == null) cl = Game.class.getClassLoader();
        Thread t = new Thread(() -> { try { if (file != null && !file.isEmpty() && Files.isRegularFile(Paths.get(file))) read(file); } catch (Throwable x) { Bush.log("Mapowania", x); } ready = true; }, "Bush Client"); t.setDaemon(true); t.start();
    }
    private static void read(String file) throws IOException {
        Map<String, C> all = new HashMap<>(); C cur = null; try (BufferedReader r = Files.newBufferedReader(Paths.get(file), StandardCharsets.UTF_8)) {
            for (String l; (l = r.readLine()) != null; ) {
                if (l.isEmpty() || l.charAt(0) == '#') continue; int a = l.indexOf(" -> "); if (a < 0) continue;
                if (l.charAt(0) != ' ') { C c = new C(); c.obf = l.substring(a + 4, l.length() - 1); String n = l.substring(0, a); all.put(n, c); cur = WANT.contains(n) ? c : null; continue; }
                if (cur == null) continue; String to = l.substring(a + 4), s = l.substring(0, a).trim(); int k = s.lastIndexOf(':'); if (k >= 0) s = s.substring(k + 1); int sp = s.indexOf(' '), p = s.indexOf('('); String type = s.substring(0, sp);
                if (p < 0) cur.f.computeIfAbsent(s.substring(sp + 1), x -> new ArrayList<>()).add(new String[]{to, type}); else cur.m.computeIfAbsent(s.substring(sp + 1, p), x -> new ArrayList<>()).add(new String[]{to, type, s.substring(p + 1, s.length() - 1)});
            }
        } synchronized (map) { map.putAll(all); }
    }
    private static Class<?> load(String n) { try { return Class.forName(n, false, cl); } catch (Throwable t) { ClassLoader g = Boot.game; if (g != null && g != cl) try { return Class.forName(n, false, g); } catch (Throwable x) { /* nie ma jej */ } return null; } }
    private static Class<?> cls(String n) {
        C c = map.get(n); if (c == null) { c = new C(); c.obf = n; map.put(n, c); } if (c.tried) return c.k; c.tried = true;
        c.k = load(n); if (c.k == null && !c.obf.equals(n)) { c.k = load(c.obf); if (c.k == null) { Object f = resolver(); if (f != null) try { c.k = load((String) f.getClass().getMethod("mapClassName", String.class, String.class).invoke(f, "official", c.obf)); } catch (Throwable t) { try { c.k = load((String) iface(f).getMethod("mapClassName", String.class, String.class).invoke(f, "official", c.obf)); } catch (Throwable x) { Bush.log("Fabric", x); } } } } return c.k;
    }
    private static Class<?> iface(Object f) { return load("net.fabricmc.loader.api.MappingResolver"); }
    private static Object resolver() { if (fabric == null) { fabric = NONE; try { Class<?> l = load("net.fabricmc.loader.api.FabricLoader"); if (l != null) fabric = l.getMethod("getMappingResolver").invoke(l.getMethod("getInstance").invoke(null)); } catch (Throwable t) { Bush.log("Fabric", t); } } return fabric == NONE ? null : fabric; }
    private static String desc(String t) { int d = 0; while (t.endsWith("[]")) { t = t.substring(0, t.length() - 2); d++; } String r; switch (t) { case "int": r = "I"; break; case "long": r = "J"; break; case "float": r = "F"; break; case "double": r = "D"; break; case "boolean": r = "Z"; break; case "void": r = "V"; break; case "byte": r = "B"; break; case "short": r = "S"; break; case "char": r = "C"; break; default: C c = map.get(t); r = "L" + (c == null ? t : c.obf).replace('.', '/') + ";"; } while (d-- > 0) r = "[" + r; return r; }
    private static String args(String a) { StringBuilder b = new StringBuilder("("); if (!a.isEmpty()) for (String s : a.split(",")) b.append(desc(s)); return b.append(')').toString(); }
    private static String name(boolean field, String owner, String[] e) { Object f = resolver(); if (f == null || cls(owner) == load(map.get(owner).obf)) return e[0]; try { return (String) iface(f).getMethod(field ? "mapFieldName" : "mapMethodName", String.class, String.class, String.class, String.class).invoke(f, "official", map.get(owner).obf, e[0], field ? desc(e[1]) : args(e[2]) + desc(e[1])); } catch (Throwable t) { return e[0]; } }

    private static Member find(String owner, String n, boolean field, int count) {
        String key = owner + (field ? "." : "#") + n + count; Object o = cache.get(key); if (o == null) { o = look(owner, n, field, count); cache.put(key, o == null ? NONE : o); } return o == NONE ? null : (Member) o;
    }
    private static Member look(String owner, String n, boolean field, int count) {
        Class<?> k = cls(owner); if (k == null) return null; C c = map.get(owner); List<String[]> l = (field ? c.f : c.m).get(n); boolean direct = k.getName().equals(owner) && !owner.equals(c.obf) || c.obf.equals(owner); List<Member> all = new ArrayList<>();
        for (Class<?> q = k; q != null; q = q.getSuperclass()) { try { all.addAll(Arrays.asList(field ? q.getDeclaredFields() : (Member[]) q.getDeclaredMethods())); } catch (Throwable t) { /* część klas bywa niedostępna */ } if (field) break; } for (Class<?> q : k.getInterfaces()) if (!field) all.addAll(Arrays.asList(q.getMethods()));
        if (!direct && l != null) for (String[] e : l) { int ac = field ? 0 : e[2].isEmpty() ? 0 : e[2].split(",").length; if (!field && ac != count) continue; String rn = name(field, owner, e); for (Member m : all) if (m.getName().equals(rn) && (field ? ((Field) m).getType() == type(e[1]) || type(e[1]) == null : same((Method) m, e[2]))) return open(m); }
        if (direct) for (Member m : all) if (m.getName().equals(n) && (field || ((Method) m).getParameterCount() == count)) return open(m); return null;
    }
    private static Class<?> type(String t) { switch (t) { case "int": return int.class; case "long": return long.class; case "float": return float.class; case "double": return double.class; case "boolean": return boolean.class; case "void": return void.class; default: if (t.endsWith("[]")) return null; return t.startsWith("java.") ? load(t) : cls(t); } }
    private static boolean same(Method m, String a) { String[] p = a.isEmpty() ? new String[0] : a.split(","); if (m.getParameterCount() != p.length) return false; for (int i = 0; i < p.length; i++) { Class<?> t = type(p[i]); if (t != null && t != m.getParameterTypes()[i]) return false; } return true; }
    private static Member open(Member m) { try { ((AccessibleObject) m).setAccessible(true); } catch (Throwable t) { if (!Modifier.isPublic(m.getModifiers())) return null; } return m; }

    /** Pierwsza istniejąca metoda bez argumentów lub pole z podanych nazw. */
    private static Object val(Object o, String owner, String... names) {
        for (String n : names) try { Member m = find(owner, n, false, 0); if (m != null && (o != null || Modifier.isStatic(m.getModifiers()))) return ((Method) m).invoke(o); m = find(owner, n, true, 0); if (m != null && (o != null || Modifier.isStatic(m.getModifiers()))) return ((Field) m).get(o); } catch (Throwable t) { Bush.log("Odczyt " + owner + "." + n, t); } return null;
    }
    private static Object call(Object o, String owner, String n, Object... a) { try { Member m = find(owner, n, false, a.length); return m == null ? null : ((Method) m).invoke(o, a); } catch (Throwable t) { Bush.log("Wywolanie " + owner + "." + n, t); return null; } }
    private static double num(Object v) { return v instanceof Number ? ((Number) v).doubleValue() : Double.NaN; }

    private static boolean done; private static Object mc, pl; static boolean known;
    /** Raz na klatkę. */
    private static int again; private static long next;
    /** Forge i NeoForge pokazują okno, zanim wczytają grę, więc przez chwilę próbujemy ponownie. */
    private static void retry() { long n = System.currentTimeMillis(); if (again > 90 || n < next || In.api instanceof In2) return; next = n + 1000; again++; cache.clear(); ms.clear(); for (C c : map.values()) { c.tried = false; c.k = null; } fabric = null; Object o = val(null, MC, "getInstance"); if (o == null) return; mc = o; known = find(MC, "player", true, 0) != null; ready = true; Bush.info("dane z gry dostepne"); }
    static void refresh() { if (mc == null && done) retry(); if (mc == null && done) { Old.step(); if (Old.body) { known = true; pl = Old.player(); } } if (!ready) return; if (mc == null) { mc = val(null, MC, "getInstance"); known = mc != null && find(MC, "player", true, 0) != null; if (mc == null) { ready = false; done = true; Bush.info(cls(MC) == null ? "bez danych z gry" : "bez dostepu do gry"); return; } Bush.info("dane z gry dostepne"); } pl = val(mc, MC, "player"); }
    static Object player() { return pl; }
    static Object level() { return mc == null ? null : val(mc, MC, "level"); }
    /** null – nie wiadomo; inaczej: czy gra ma otwarte własne okno. */
    static Boolean gui() { if (mc == null) return Old.seesScreen() ? (Boolean) (Old.screen() != null) : null; if (find(MC, "screen", true, 0) != null) return val(mc, MC, "screen") != null; Object g = find(GU, "screen", false, 0) == null ? null : val(mc, MC, "gui"); return g == null ? null : (Boolean) (val(g, GU, "screen") != null); } // od 26.3 okno trzyma klasa Gui
    /** Otwarty ekran gry albo null. */
    static Object screen() { if (mc == null) return Old.screen(); if (find(MC, "screen", true, 0) != null) return val(mc, MC, "screen"); Object g = val(mc, MC, "gui"); return g == null ? null : val(g, GU, "screen"); }
    static boolean isTitle(Object s) { Class<?> k = cls(TS); return k != null ? s.getClass() == k : Boot.titles.contains(s.getClass().getName()); }
    static boolean isText(Class<?> t) { Class<?> k = cls(CO); return k != null && k.isAssignableFrom(t); }
    static String lang(String k) { try { Method m = (Method) find(I18, "get", false, 2); return m == null ? null : String.valueOf(m.invoke(null, k, new Object[0])); } catch (Throwable t) { return null; } }
    static boolean enabled(Object b) { try { if (In.api instanceof In2) { for (Class<?> c = b.getClass(); c != Object.class; c = c.getSuperclass()) if (c.getSuperclass().getSuperclass() == null || c.getSuperclass().getSuperclass() == Object.class) { for (Field f : c.getDeclaredFields()) if (f.getType() == boolean.class && !Modifier.isStatic(f.getModifiers())) { f.setAccessible(true); return f.getBoolean(b); } } return true; } return !Boolean.FALSE.equals(val(b, AW, "active")); } catch (Throwable t) { return true; } }
    /** Ekran ładowania gry (od 1.14). */
    static Object overlay() { if (mc == null) return null; Object o = val(mc, MC, "overlay", "getOverlay"); if (o == null && find(GU, "overlay", true, 0) != null) { Object g = val(mc, MC, "gui"); o = g == null ? null : val(g, GU, "overlay"); } return o; }
    static float progress(Object o) { double v = cls(LO) != null && cls(LO).isInstance(o) ? num(val(o, LO, "currentProgress")) : Double.NaN; return Double.isNaN(v) ? -1 : (float) v; } static boolean fading(Object o) { double v = num(val(o, LO, "fadeOutStart")); return v > -1; }
    /** Widok z oczu lub zza pleców: wartość opcji gry i jej zmiana (null – zza pleców). */
    static Object view() { if (Old.body) return Old.getOpt("view"); Object o = opt(""); if (o == null) return null; Object v = find(O, "cameraType", true, 0) != null ? val(o, O, "cameraType") : null; return v != null ? v : find(O, "thirdPersonView", true, 0) != null ? val(o, O, "thirdPersonView") : null; }
    static boolean view(Object v) { if (Old.body) return Old.setOpt("view", v == null ? 1 : v); Object o = opt(""); if (o == null) return false; try { Field f = (Field) find(O, "cameraType", true, 0); if (f != null) { f.set(o, v == null ? f.getType().getEnumConstants()[1] : v); return true; } f = (Field) find(O, "thirdPersonView", true, 0); if (f == null) return false; f.setInt(o, v == null ? 1 : ((Number) v).intValue()); return true; } catch (Throwable t) { Bush.log("Widok", t); return false; } }
    static double[] pos() { if (Old.body) return Old.pos(); if (pl == null) return null; double x = num(val(pl, E, "getX", "x")), y = num(val(pl, E, "getY", "y")), z = num(val(pl, E, "getZ", "z")); return Double.isNaN(x + y + z) ? null : new double[]{x, y, z}; }
    static float yaw() { return Old.body ? Old.yaw() : pl == null ? Float.NaN : (float) num(val(pl, E, "getYRot", "yRot")); } static float pitch() { return Old.body ? Old.pitch() : pl == null ? Float.NaN : (float) num(val(pl, E, "getXRot", "xRot")); }
    static boolean sprinting() { return pl != null && Boolean.TRUE.equals(val(pl, E, "isSprinting")); }
    static String dim() { Object w = level(), k = w == null ? null : val(w, W, "dimension"), id = k == null ? null : val(k, RK, "location", "identifier"); return id == null ? "" : id.toString(); }
    static long time() { Object w = level(); double v = w == null ? Double.NaN : num(val(w, W, "getDayTime")); return Double.isNaN(v) ? -1 : (long) v; }
    static int ping() { if (pl == null) return -1; Object u = val(pl, E, "getUUID"), c = val(mc, MC, "getConnection"); if (u == null || c == null) return -1; Object i = null; for (Class<?> q : new Class<?>[]{UUID.class}) try { for (Method m : methods(CP, "getPlayerInfo")) if (m.getParameterTypes()[0] == q) i = m.invoke(c, u); } catch (Throwable t) { Bush.log("Ping", t); } double v = i == null ? Double.NaN : num(val(i, PI, "getLatency")); return Double.isNaN(v) ? -1 : (int) v; }
    private static final Map<String, List<Method>> ms = new HashMap<>();
    private static List<Method> methods(String owner, String n) { return ms.computeIfAbsent(owner + n, k -> { List<Method> r = new ArrayList<>(); Class<?> c = cls(owner); if (c == null) return r; List<String[]> l = map.get(owner).m.get(n); for (Method m : c.getDeclaredMethods()) { if (l == null) { if (m.getName().equals(n) && m.getParameterCount() == 1 && open(m) != null) r.add(m); } else for (String[] e : l) if (m.getParameterCount() == 1 && (m.getName().equals(name(false, owner, e)) || m.getName().equals(n)) && same(m, e[2]) && open(m) != null) { r.add(m); break; } } return r; }); }
    static boolean local() { return mc != null && Boolean.TRUE.equals(val(mc, MC, "hasSingleplayerServer")); }
    /** {nazwa, sekundy, poziom} */
    static List<String[]> effects() { List<String[]> r = new ArrayList<>(); Object c = pl == null ? null : val(pl, L, "getActiveEffects"); if (c instanceof Collection) for (Object e : (Collection<?>) c) { Object id = val(e, FX, "getDescriptionId"); String n = id == null ? "?" : String.valueOf(id); try { Method m = (Method) find(I18, "get", false, 2); if (m != null && id != null) n = String.valueOf(m.invoke(null, id, new Object[0])); } catch (Throwable t) { Bush.log("Nazwa efektu", t); } double d = num(val(e, FX, "getDuration", "duration")), a = num(val(e, FX, "getAmplifier", "amplifier")); r.add(new String[]{n, d < 0 || d > 32000 * 20 ? "-1" : "" + (int) (d / 20), "" + (Double.isNaN(a) ? 0 : (int) a)}); } return r; }
    private static Object slot(String n) { Class<?> c = cls(ES); if (c != null && c.getEnumConstants() != null) for (Object o : c.getEnumConstants()) if (((Enum<?>) o).name().equals(n)) return o; return null; }
    /** {nazwa, zostało, maksimum, liczba} albo null. */
    static String[] stack(String slot) { Object s = slot(slot); if (pl == null || s == null) return null; Object i = call(pl, L, "getItemBySlot", s); if (i == null || Boolean.TRUE.equals(val(i, I, "isEmpty"))) return null; double m = num(val(i, I, "getMaxDamage")), d = num(val(i, I, "getDamageValue")), n = num(val(i, I, "getCount")); Object h = val(i, I, "getHoverName"), t = h == null ? null : val(h, CO, "getString"); return new String[]{t == null ? "" : t.toString(), "" + (int) (m - d), "" + (int) m, "" + (int) n}; }

    // ---- opcje gry: jasność i pole widzenia ----
    private static Object opt(String n) { Object o = mc == null ? null : val(mc, MC, "options"); return o; }
    static Object getOpt(String n) { if (Old.body) return Old.getOpt(n); Object o = opt(n); if (o == null) return null; Object v = val(o, O, n); Class<?> oi = cls(OI); return v != null && oi != null && oi.isInstance(v) ? val2(v) : v; }
    private static Object val2(Object v) { try { Field f = (Field) find(OI, "value", true, 0); return f == null ? null : f.get(v); } catch (Throwable t) { Bush.log("Opcja", t); return null; } }
    static boolean setOpt(String n, Object v) { if (Old.body) return Old.setOpt(n, v); Object o = opt(n); if (o == null) return false; try { Object q = val(o, O, n); Class<?> oi = cls(OI); if (q != null && oi != null && oi.isInstance(q)) { Field f = (Field) find(OI, "value", true, 0); if (f == null) return false; f.set(q, v); return true; } Field f = (Field) find(O, n, true, 0); if (f == null) return false; if (f.getType() == double.class) f.setDouble(o, ((Number) v).doubleValue()); else if (f.getType() == float.class) f.setFloat(o, ((Number) v).floatValue()); else return false; return true; } catch (Throwable t) { Bush.log("Opcja " + n, t); return false; } }
    static boolean sprintKey(boolean d) { if (Old.body) return Old.sprint(d); Object o = opt(""), k = o == null ? null : val(o, O, "keySprint"); if (k == null) return false; try { Member m = find(KM, "setDown", false, 1); if (m != null) { ((Method) m).invoke(k, d); return true; } m = find(KM, "isDown", true, 0); if (m != null) { ((Field) m).setBoolean(k, d); return true; } } catch (Throwable t) { Bush.log("Sprint", t); } return false; }
    static boolean hideGui() { if (Old.body) return Old.hidden(); Object o = opt(""); Object h = o == null ? null : val(o, O, "hideGui"); return h == null ? In.noHud : Boolean.TRUE.equals(h); }

    static boolean canSay() { return !methods(CP, "sendChat").isEmpty() && !methods(CP, "sendCommand").isEmpty() || !methods(LP, "chat").isEmpty(); }
    static boolean say(String s) { try { Object c = mc == null ? null : val(mc, MC, "getConnection"); List<Method> a = methods(CP, "sendChat"), b = methods(CP, "sendCommand"); if (c != null && !a.isEmpty() && !b.isEmpty()) { if (s.startsWith("/")) b.get(0).invoke(c, s.substring(1)); else a.get(0).invoke(c, s); return true; } List<Method> o = methods(LP, "chat"); if (pl != null && !o.isEmpty()) { o.get(0).invoke(pl, s); return true; } } catch (Throwable t) { Bush.log("Czat", t); } return false; }
    static boolean can(String what) {
        if (!known) return false; if (what.equals("look")) return Look.can(); if (Old.body) return what.equals("pos") || what.equals("yaw") || what.equals("sprint") && Old.canSprint() || Old.has(what); switch (what) { case "pos": return find(E, "getX", false, 0) != null || find(E, "x", true, 0) != null; case "yaw": return find(E, "getYRot", false, 0) != null || find(E, "yRot", true, 0) != null; case "ping": return !methods(CP, "getPlayerInfo").isEmpty(); case "armor": return find(L, "getItemBySlot", false, 1) != null; case "fx": return find(L, "getActiveEffects", false, 0) != null; case "gamma": return find(O, "gamma", false, 0) != null || find(O, "gamma", true, 0) != null; case "fov": return find(O, "fov", false, 0) != null || find(O, "fov", true, 0) != null; case "sprint": return find(O, "keySprint", true, 0) != null; case "chat": return canSay(); default: return true; }
    }
}
