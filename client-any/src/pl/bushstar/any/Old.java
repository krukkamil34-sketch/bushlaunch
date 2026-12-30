package pl.bushstar.any;

import java.io.File;
import java.lang.reflect.*;
import java.util.*;
import pl.bushstar.any.boot.Boot;

/**
 * Wersje bez oficjalnych nazw (do 1.14.3) i loadery, które nazwy zmieniają. Klasy rozpoznajemy po budowie: ekran tytułowy zna tekst menu.singleplayer,
 * jego klasa nadrzędna to ekran, a ekran trzyma obiekt gry. Gdy coś się nie zgadza, moduł jest niedostępny.
 */
final class Old {
    private Old() {}
    static Object mc; static boolean body; private static Class<?> scr; private static Field fScreen, fPlayer, fOpts, yaw, pitch, yaw0, pitch0, sens, inv, third, hide, fov, gamma; private static final Field[] pos = new Field[3]; private static Object sprint; private static Field press; private static int tries; private static long at;

    private static List<Field> own(Class<?> c) { List<Field> r = new ArrayList<>(); try { for (Field f : c.getDeclaredFields()) if (!Modifier.isStatic(f.getModifiers()) && !f.isSynthetic()) r.add(f); } catch (Throwable t) { /* brakuje klasy pola */ } return r; }
    private static Field open(Field f) { if (f != null) try { f.setAccessible(true); } catch (Throwable t) { return null; } return f; }
    static Object get(Field f, Object o) { if (f == null || o == null) return null; try { return f.get(o); } catch (Throwable t) { Bush.log("Pole " + f.getName(), t); return null; } }
    static void step() {
        long n = System.currentTimeMillis(); if (mc != null || tries > 90 || n - at < 1000) return; at = n; tries++;
        for (String s : new ArrayList<>(Boot.titles)) try { if (find(Class.forName(s, false, Boot.game))) return; } catch (Throwable t) { Bush.log("Klasa " + s, t); }
    }
    private static boolean find(Class<?> title) throws Exception {
        Class<?> s = title.getSuperclass(); if (s == null || s == Object.class) return false;
        for (Field f : own(s)) {
            Class<?> m = f.getType(); if (m.isPrimitive() || m.isArray() || m.isInterface() || m.getName().startsWith("java.")) continue; Field k = null; for (Field q : own(m)) if (q.getType() == s) { k = q; break; } if (k == null) continue; Method me = null;
            for (Method q : m.getDeclaredMethods()) if (Modifier.isStatic(q.getModifiers()) && q.getReturnType() == m && q.getParameterCount() == 0) me = q; if (me == null) continue; me.setAccessible(true); Object o = me.invoke(null); if (o == null) return false;
            scr = s; fScreen = open(k); mc = o; Bush.info("ekran " + s.getName() + ", gra " + m.getName()); try { rest(m); } catch (Throwable t) { Bush.log("Budowa gry", t); } return true;
        } return false;
    }
    private static void rest(Class<?> m) throws Exception {
        Class<?> root = null, set = null; for (Field f : own(m)) { Class<?> t = f.getType(); if (t.isPrimitive() || t.isArray() || t.getName().startsWith("java.")) continue; int d = 0; Class<?> r = t; for (Class<?> c = t; c != null && c != Object.class; c = c.getSuperclass()) { d++; r = c; } if (d >= 5 && fPlayer == null) { fPlayer = open(f); root = r; } if (set == null) try { t.getDeclaredConstructor(m, File.class); set = t; fOpts = open(f); } catch (NoSuchMethodException e) { /* to nie opcje */ } }
        if (root != null) { List<Field> l = own(root); int a = -1; for (int i = 0; i < l.size(); i++) if (l.get(i).getType() == float.class) { a = i; break; } int b = a - 1; while (b >= 0 && l.get(b).getType() != double.class) b--; int c = b; while (c >= 0 && l.get(c).getType() == double.class) c--; if (a > 0 && b - c >= 6 && a + 3 < l.size() && l.get(a + 3).getType() == float.class) { int from = c + 1 + (b - c > 9 ? b - c - 9 : 0); for (int i = 0; i < 3; i++) pos[i] = open(l.get(from + 3 + i)); yaw = open(l.get(a)); pitch = open(l.get(a + 1)); yaw0 = open(l.get(a + 2)); pitch0 = open(l.get(a + 3)); } }
        if (set != null) {
            List<Field> l = own(set); for (Field f : l) { if (sens == null && (f.getType() == float.class || f.getType() == double.class)) sens = open(f); if (inv == null && f.getType() == boolean.class) inv = open(f); }
            for (int i = 2; i < l.size(); i++) { Class<?> x = l.get(i).getType(), y = l.get(i - 1).getType(), z = l.get(i - 2).getType(); if (third == null && x == int.class && y == boolean.class && z.isEnum()) { third = open(l.get(i)); hide = open(l.get(i - 1)); } if (i + 2 < l.size() && num(z) && num(y) && num(x) && l.get(i + 1).getType() == int.class && l.get(i + 2).getType() == int.class) { fov = open(l.get(i - 2)); gamma = open(l.get(i - 1)); } }
            Object o = get(fOpts, mc); for (Field f : l) { if (f.getType().isPrimitive() || f.getType().getName().startsWith("java.") || f.getType().isEnum() || f.getType().isArray()) continue; Object v = get(open(f), o); if (v == null) continue; boolean hit = false; Field b = null; int n = 0; for (Field q : own(v.getClass())) { if (q.getType() == String.class && "key.sprint".equals(get(open(q), v))) hit = true; if (q.getType() == boolean.class) { b = q; n++; } } if (hit && n == 1) { sprint = v; press = open(b); break; } }
        }
        body = In.api instanceof In2 && pos[2] != null && pitch0 != null && third != null; Bush.info("budowa: postac " + (pos[2] != null) + ", widok " + (third != null) + ", fov " + (fov != null) + ", sprint " + (press != null));
    }
    private static boolean num(Class<?> c) { return c == float.class || c == double.class; }
    static Object screen() { return get(fScreen, mc); } static boolean seesScreen() { return fScreen != null; }
    static Class<?> screenClass() { return scr; }
    static Object player() { return body ? get(fPlayer, mc) : null; } private static Object opts() { return get(fOpts, mc); }
    private static double n(Field f, Object o) { Object v = get(f, o); return v instanceof Number ? ((Number) v).doubleValue() : Double.NaN; }
    static double[] pos() { Object p = player(); return p == null ? null : new double[]{n(pos[0], p), n(pos[1], p), n(pos[2], p)}; }
    static float yaw() { return (float) n(yaw, player()); } static float pitch() { return (float) n(pitch, player()); }
    static float sens() { float v = (float) n(sens, opts()); return Float.isNaN(v) ? .5f : v; } static boolean inverted() { return Boolean.TRUE.equals(get(inv, opts())); } static boolean hidden() { return Boolean.TRUE.equals(get(hide, opts())); }
    private static Field opt(String s) { return s.equals("fov") ? fov : s.equals("gamma") ? gamma : s.equals("view") ? third : null; }
    static boolean has(String s) { return body && opt(s) != null; } static Object getOpt(String s) { return has(s) ? get(opt(s), opts()) : null; }
    static boolean setOpt(String s, Object v) { if (!has(s) || !(v instanceof Number)) return false; Field f = opt(s); Number q = (Number) v; try { if (f.getType() == float.class) f.setFloat(opts(), q.floatValue()); else if (f.getType() == double.class) f.setDouble(opts(), q.doubleValue()); else f.setInt(opts(), q.intValue()); return true; } catch (Throwable t) { Bush.log("Opcja " + s, t); return false; } }
    static boolean canSprint() { return body && press != null; } static boolean sprint(boolean d) { if (!canSprint()) return false; try { press.setBoolean(sprint, d); return true; } catch (Throwable t) { Bush.log("Sprint", t); return false; } }

    private static float[] real; private static Object whose;
    static void lend(float y, float p) { Object o = player(); if (o == null) return; try { if (real == null) { real = new float[]{yaw.getFloat(o), pitch.getFloat(o), yaw0.getFloat(o), pitch0.getFloat(o)}; whose = o; } yaw.setFloat(o, y); yaw0.setFloat(o, y); pitch.setFloat(o, p); pitch0.setFloat(o, p); } catch (Throwable t) { Bush.log("Kamera", t); } }
    /** Oddaje postaci jej prawdziwy kierunek, zanim gra zacznie liczyć następny takt. */
    static void back() { if (real == null) return; float[] r = real; Object o = whose; real = null; whose = null; try { yaw.setFloat(o, r[0]); pitch.setFloat(o, r[1]); yaw0.setFloat(o, r[2]); pitch0.setFloat(o, r[3]); } catch (Throwable t) { Bush.log("Kamera", t); } }
}
