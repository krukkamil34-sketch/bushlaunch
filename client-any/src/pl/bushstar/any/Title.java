package pl.bushstar.any;

import java.lang.reflect.*;
import java.util.*;

/** Przyciski ekranu tytułowego gry. Nasze menu główne naciska je zamiast gracza, więc otwiera dokładnie te same ekrany co Minecraft. */
public final class Title {
    private Title() {}
    private static Object seen; private static Map<String, Object> map = Collections.emptyMap(); private static boolean bad; private static long at;
    /** Czy pokazać nasze menu: gra ma otwarty ekran tytułowy i znamy jego przyciski. */
    static boolean open() {
        if (bad) return false; Object s = Game.screen(); if (s == null || !Game.isTitle(s)) { seen = null; return false; }
        if (s != seen) { map = scan(s); if (!map.containsKey("single") || !map.containsKey("options")) { long n = System.currentTimeMillis(); if (at == 0) at = n; if (n - at > 5000) { bad = true; Bush.info("menu glowne: nieznany uklad przyciskow " + map.keySet() + ", zostaje menu gry"); } return false; } at = 0; seen = s; Bush.info("menu glowne: " + map.keySet()); } return true;
    }
    public static boolean has(String k) { return map.containsKey(k); }
    public static boolean busy() { return Game.overlay() != null; }
    public static void press(String k) {
        Object s = Game.screen(); if (s == null || !Game.isTitle(s) || busy()) return; map = scan(s); Object b = map.get(k); if (b == null) return; if (!Game.enabled(b)) { Toast.show("Minecraft", L.t("Ta opcja jest niedostępna na Twoim koncie", "This option is not available for your account")); return; }
        try { if (!push(s, b)) throw new NoSuchMethodException("przycisk " + k); } catch (Throwable t) { Throwable q = t instanceof InvocationTargetException && t.getCause() != null ? t.getCause() : t; Bush.log("Menu glowne " + k, q); bad = true; }
    }
    private static Map<String, Object> scan(Object s) {
        Map<String, Object> r = new LinkedHashMap<>(); Set<Object> all = Collections.newSetFromMap(new IdentityHashMap<>());
        for (Class<?> c = s.getClass(); c != null && c != Object.class; c = c.getSuperclass()) for (Field f : fields(c)) if (List.class.isAssignableFrom(f.getType())) { Object l = Old.get(f, s); if (l instanceof List) for (Object o : new ArrayList<>((List<?>) l)) if (o != null) all.add(o); }
        for (Object o : all) { String k = key(o); if (k != null && !r.containsKey(k)) r.put(k, o); } return r;
    }
    private static final Map<Class<?>, List<Field>> F = new HashMap<>();
    private static List<Field> fields(Class<?> c) { return F.computeIfAbsent(c, k -> { List<Field> r = new ArrayList<>(); try { for (Field f : k.getDeclaredFields()) if (!Modifier.isStatic(f.getModifiers())) try { f.setAccessible(true); r.add(f); } catch (Throwable t) { /* zamknięty moduł */ } } catch (Throwable t) { /* brakuje klasy pola */ } return r; }); }
    private static final String[][] KEYS = {{"single", "menu.singleplayer", "menu.playdemo"}, {"multi", "menu.multiplayer"}, {"options", "menu.options"}, {"quit", "menu.quit"}, {"realms", "menu.online"}, {"lang", "options.language", "narrator.button.language"}, {"mods", "fml.menu.mods", "modmenu.title", "menu.mods", "fml.menu.mods.title", "neoforge.menu.mods"}};
    private static final int[] IDS = {1, 2, 0, 4, 14, 5, 6};
    private static String key(Object o) {
        boolean game = false; String text = null; int id = -1, ints = 0; for (Class<?> c = o.getClass(); c != null && c != Object.class; c = c.getSuperclass()) for (Field f : fields(c)) {
            Class<?> t = f.getType(); if (t == int.class) { if (c.getSuperclass() != null) { ints++; Object v = Old.get(f, o); if (ints == 5) id = (Integer) v; } continue; } if (t.isPrimitive() || t.isArray()) continue;
            if (t == String.class) { Object v = Old.get(f, o); if (v != null && text == null) { text = (String) v; String k = byText(text); if (k != null) return k; } continue; }
            if (t.getName().startsWith("java.") || !Game.isText(t)) continue; Object v = Old.get(f, o); if (v == null) continue; String s = String.valueOf(v); int i = s.indexOf("key='"); if (i >= 0) { int e = s.indexOf('\'', i + 5); String k = byKey(s.substring(i + 5, e < 0 ? s.length() : e)); if (k != null) return k; }
        }
        if (In.api instanceof In2 && text != null) { if (id == 11) return "single"; for (int i = 0; i < IDS.length; i++) if (IDS[i] == id) return KEYS[i][0]; } return null;
    }
    private static String byKey(String k) { for (String[] r : KEYS) for (int i = 1; i < r.length; i++) if (r[i].equals(k)) return r[0]; return null; }
    private static String byText(String t) { for (String[] r : KEYS) for (int i = 1; i < r.length; i++) { String s = Game.lang(r[i]); if (s != null && s.equals(t)) return r[0]; } return null; }

    private static boolean push(Object s, Object b) throws Exception {
        for (Class<?> c = b.getClass(); c != null && c != Object.class; c = c.getSuperclass()) for (Field f : fields(c)) { if (!f.getType().isInterface() || f.getType().getName().startsWith("java.")) continue; Method one = null; int n = 0; for (Method m : f.getType().getMethods()) if (Modifier.isAbstract(m.getModifiers())) { one = m; n++; } if (n != 1 || one.getReturnType() != void.class || one.getParameterCount() != 1 || !one.getParameterTypes()[0].isInstance(b)) continue; Object v = Old.get(f, b); if (v == null) continue; one.setAccessible(true); one.invoke(v, b); return true; }
        for (Method m : b.getClass().getDeclaredMethods()) if (m.getReturnType() == void.class && Arrays.equals(m.getParameterTypes(), new Class<?>[]{double.class, double.class})) { m.setAccessible(true); m.invoke(b, 0.0, 0.0); return true; } // 1.13
        for (Class<?> c = s.getClass(); c != null && c != Object.class; c = c.getSuperclass()) for (Method m : c.getDeclaredMethods()) if (m.getReturnType() == void.class && !Modifier.isStatic(m.getModifiers()) && m.getParameterCount() == 1 && m.getParameterTypes()[0] != Object.class && m.getParameterTypes()[0].isInstance(b)) { m.setAccessible(true); m.invoke(s, b); return true; } return false;
    }
}
