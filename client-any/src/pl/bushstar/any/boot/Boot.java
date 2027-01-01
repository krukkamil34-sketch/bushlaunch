package pl.bushstar.any.boot;

import java.io.*;
import java.lang.instrument.*;
import java.net.*;
import java.security.ProtectionDomain;
import java.util.*;
import java.util.function.DoubleBinaryOperator;

/**
 * Start klienta bez modów: dopisuje po jednym wywołaniu do kilku funkcji biblioteki LWJGL (pokazanie klatki, a w starych wersjach także kolejka klawiszy i myszy).
 * W samej grze dopisuje jedno pytanie do obrotu kamery i ruchu myszy, którego używa Freelook. Każdy błąd wyłącza klienta, a gra działa dalej.
 */
public final class Boot implements Runnable, ClassFileTransformer {
    static final String KEY = "bush.any", KB = "bush.any.kb", MS = "bush.any.ms", MV = "bush.any.mv", MY = "bush.any.my", CAM = "bush.any.c", TURN = "bush.any.t";
    /** Klasy, które mogą być ekranem tytułowym gry, oraz ich loader. */ public static final List<String> titles = Collections.synchronizedList(new ArrayList<>()); public static volatile ClassLoader game; public static volatile boolean cam, turn; private static final Set<String> cams = new HashSet<>(), ents = new HashSet<>(), camM = new HashSet<>(), entM = new HashSet<>();
    public static void ops(DoubleBinaryOperator c0, DoubleBinaryOperator c1, DoubleBinaryOperator t0, DoubleBinaryOperator t1) { Properties p = System.getProperties(); p.put(CAM + 0, c0); p.put(CAM + 1, c1); p.put(TURN + 0, t0); p.put(TURN + 1, t1); }
    private static void plain() { ops((a, b) -> a, (a, b) -> b, (a, b) -> a, (a, b) -> b); }
    private static void names(String own, Set<String> c, Set<String> m, String... d) { boolean k = true; for (String s : d) { if (s == null) { k = false; continue; } (k ? c : m).add(s); } int i = own.indexOf('#'); if (i > 0) { c.add(own.substring(0, i).replace('.', '/')); m.add(own.substring(i + 1)); } }
    static File jar; static Properties conf = new Properties(); static volatile ClassLoader lib; static String kind = ""; static boolean dead; private static Boolean phone; private Runnable main;

    public static void premain(String a, Instrumentation in) {
        try {
            jar = new File(Boot.class.getProtectionDomain().getCodeSource().getLocation().toURI());
            if (a != null && !a.isEmpty()) { Reader r = new InputStreamReader(new FileInputStream(a), "UTF-8"); try { conf.load(r); } finally { r.close(); } }
            plain(); names(conf.getProperty("camera", ""), cams, camM, "net/minecraft/class_4184", "net/minecraft/client/Camera", "net/minecraft/client/renderer/ActiveRenderInfo", null, "setRotation", "method_19325", "m_90572_", "func_216776_a"); names(conf.getProperty("turn", ""), ents, entM, "net/minecraft/class_1297", "net/minecraft/world/entity/Entity", "net/minecraft/entity/Entity", null, "turn", "method_5872", "m_19884_", "func_195049_a");
            Boot b = new Boot(); System.getProperties().put(KEY, b); in.addTransformer(b); say("gotowy, Minecraft " + conf.getProperty("version", "?"));
        } catch (Throwable t) { say("wylaczony " + t); }
    }
    static void say(String s) { System.out.println("[BushClient] " + s); }

    /** Klasy klienta ładujemy obok LWJGL, dzięki czemu działa to samo w czystej grze, Fabric i Forge. */
    static final class Loader extends ClassLoader {
        Loader(ClassLoader p) { super(p); }
        @Override protected Class<?> loadClass(String n, boolean r) throws ClassNotFoundException {
            if (!n.startsWith("pl.bushstar.any.") || n.startsWith("pl.bushstar.any.boot.")) return n.startsWith("pl.bushstar.any.boot.") ? Boot.class.getClassLoader().loadClass(n) : super.loadClass(n, r);
            synchronized (getClassLoadingLock(n)) { Class<?> c = findLoadedClass(n); if (c == null) c = findClass(n); if (r) resolveClass(c); return c; }
        }
        @Override protected Class<?> findClass(String n) throws ClassNotFoundException { try { InputStream in = getResourceAsStream(n.replace('.', '/') + ".class"); if (in == null) throw new ClassNotFoundException(n); byte[] b = all(in); return defineClass(n, b, 0, b.length); } catch (IOException e) { throw new ClassNotFoundException(n, e); } }
        @Override public InputStream getResourceAsStream(String n) { try { URLConnection c = new URL("jar:" + jar.toURI() + "!/" + n).openConnection(); c.setUseCaches(true); return c.getInputStream(); } catch (IOException e) { return null; } }
        public Class<?> define(String n, byte[] b) { return defineClass(n, b, 0, b.length); }
    }
    static byte[] all(InputStream in) throws IOException { try { ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[8192]; for (int n; (n = in.read(b)) > 0; ) o.write(b, 0, n); return o.toByteArray(); } finally { in.close(); } }

    /** Wywoływane tuż przed pokazaniem klatki, w wątku rysowania. */
    public void run() {
        if (dead) return;
        try {
            if (main == null) { if (lib == null) lib = ClassLoader.getSystemClassLoader(); main = (Runnable) new Loader(lib).loadClass("pl.bushstar.any.Bush").getConstructor(Properties.class, String.class).newInstance(conf, kind); }
            main.run();
        } catch (Throwable t) { dead = true; plain(); for (String k : new String[]{KB, MS, MV, MY}) System.getProperties().remove(k); Throwable q = t instanceof java.lang.reflect.InvocationTargetException && t.getCause() != null ? t.getCause() : t; say("wylaczony po bledzie: " + q); q.printStackTrace(System.out); }
    }

    private static final byte[] MARK = "menu.singleplayer".getBytes(java.nio.charset.StandardCharsets.US_ASCII);
    private static boolean has(byte[] b, byte[] w) { a: for (int i = 0, n = b.length - w.length; i <= n; i++) { if (b[i] != w[0] || b[i + 5] != w[5]) continue; for (int j = 1; j < w.length; j++) if (b[i + j] != w[j]) continue a; return true; } return false; }
    private static byte[] game(ClassLoader l, String c, byte[] b) {
        boolean mc = c.startsWith("net/minecraft/") || c.indexOf('/') < 0; if (!mc || l == null) return null;
        try {
            if (titles.size() < 6 && has(b, MARK)) { titles.add(c.replace('/', '.')); game = l; }
            if (!cam && cams.contains(c)) { byte[] r = Patch.args(b, camM, "(FF)V", CAM), q = Patch.args(r == null ? b : r, camM, "(FFF)V", CAM); if (q == null) q = r; if (q != null) { cam = true; say("kamera " + c); return q; } }
            if (!turn && ents.contains(c)) { byte[] r = Patch.args(b, entM, "(DD)V", TURN); if (r != null) { turn = true; say("obrot " + c); return r; } }
        } catch (Throwable t) { say("nie wpieto " + c + ": " + t); } return null;
    }

    /** OpenGL przez GLFW, OpenGL przez SDL3 (od 26.3) i LWJGL 2 (do 1.12.2). Na Vulkanie klient nie rysuje. */
    public byte[] transform(ClassLoader l, String c, Class<?> k, ProtectionDomain d, byte[] b) {
        if (c == null) return null; if (!c.startsWith("org/lwjgl/")) return k == null ? game(l, c, b) : null;
        try {
            byte[] r = null; if (c.startsWith("org/lwjgl/input/") || c.equals("org/lwjgl/opengl/Display")) { if (phone == null) phone = l != null && l.getResource("org/lwjgl/glfw/GLFW.class") != null; if (phone) return null; } // na telefonie stare wersje też rysują przez GLFW
            if (c.equals("org/lwjgl/glfw/GLFW")) { r = Patch.run(b, "glfwSwapBuffers", KEY); kind = "glfw"; }
            else if (c.equals("org/lwjgl/sdl/SDLVideo")) { r = Patch.run(b, "SDL_GL_SwapWindow", KEY); kind = "sdl"; }
            else if (c.equals("org/lwjgl/opengl/Display")) { r = Patch.run(b, "swapBuffers", KEY); kind = "lwjgl2"; }
            else if (c.equals("org/lwjgl/input/Keyboard")) r = Patch.ask(b, "next", "()Z", KB);
            else if (c.equals("org/lwjgl/input/Mouse")) { r = Patch.ask(b, "next", "()Z", MS); if (r != null) r = Patch.ask(r, "getDX", "()I", MV); if (r != null) r = Patch.ask(r, "getDY", "()I", MY); }
            else if (c.equals("org/lwjgl/vulkan/KHRSwapchain")) { say("Gra uzywa Vulkana: menu klienta wymaga OpenGL (Opcje > Grafika)"); return null; }
            if (r != null) { if (kind.length() > 0 && !c.contains("/input/")) lib = l; say("wpiety w " + c); } return r;
        } catch (Throwable t) { say("nie wpieto " + c + ": " + t); return null; }
    }
}
