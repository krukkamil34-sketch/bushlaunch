package pl.bushstar.any.boot;

import java.io.*;
import java.lang.instrument.*;
import java.net.*;
import java.security.ProtectionDomain;
import java.util.*;
import java.util.concurrent.Callable;

/**
 * Start klienta bez modów: dopisuje po jednym wywołaniu do kilku funkcji biblioteki LWJGL (pokazanie klatki, a w starych wersjach także kolejka klawiszy i myszy).
 * Klas Minecrafta nie zmienia. Każdy błąd wyłącza klienta, a gra działa dalej.
 */
public final class Boot implements Runnable, ClassFileTransformer {
    static final String KEY = "bush.any", KB = "bush.any.kb", MS = "bush.any.ms", MV = "bush.any.mv";
    static File jar; static Properties conf = new Properties(); static volatile ClassLoader lib; static String kind = ""; static boolean dead; private Runnable main;

    public static void premain(String a, Instrumentation in) {
        try {
            jar = new File(Boot.class.getProtectionDomain().getCodeSource().getLocation().toURI());
            if (a != null && !a.isEmpty()) { Reader r = new InputStreamReader(new FileInputStream(a), "UTF-8"); try { conf.load(r); } finally { r.close(); } }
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
        } catch (Throwable t) { dead = true; for (String k : new String[]{KB, MS, MV}) System.getProperties().remove(k); Throwable q = t instanceof java.lang.reflect.InvocationTargetException && t.getCause() != null ? t.getCause() : t; say("wylaczony po bledzie: " + q); q.printStackTrace(System.out); }
    }

    /** OpenGL przez GLFW, OpenGL przez SDL3 (od 26.3) i LWJGL 2 (do 1.12.2). Na Vulkanie klient nie rysuje. */
    public byte[] transform(ClassLoader l, String c, Class<?> k, ProtectionDomain d, byte[] b) {
        if (c == null || !c.startsWith("org/lwjgl/")) return null;
        try {
            byte[] r = null;
            if (c.equals("org/lwjgl/glfw/GLFW")) { r = Patch.run(b, "glfwSwapBuffers", KEY); kind = "glfw"; }
            else if (c.equals("org/lwjgl/sdl/SDLVideo")) { r = Patch.run(b, "SDL_GL_SwapWindow", KEY); kind = "sdl"; }
            else if (c.equals("org/lwjgl/opengl/Display")) { r = Patch.run(b, "swapBuffers", KEY); kind = "lwjgl2"; }
            else if (c.equals("org/lwjgl/input/Keyboard")) r = Patch.ask(b, "next", "()Z", KB);
            else if (c.equals("org/lwjgl/input/Mouse")) { r = Patch.ask(b, "next", "()Z", MS); for (String n : new String[]{"getDX", "getDY"}) if (r != null) r = Patch.ask(r, n, "()I", MV); }
            else if (c.equals("org/lwjgl/vulkan/KHRSwapchain")) { say("Gra uzywa Vulkana: menu klienta wymaga OpenGL (Opcje > Grafika)"); return null; }
            if (r != null) { if (kind.length() > 0 && !c.contains("/input/")) lib = l; say("wpiety w " + c); } return r;
        } catch (Throwable t) { say("nie wpieto " + c + ": " + t); return null; }
    }
}
