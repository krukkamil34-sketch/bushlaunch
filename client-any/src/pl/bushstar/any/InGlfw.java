package pl.bushstar.any;

import java.lang.reflect.*;
import java.nio.*;
import org.lwjgl.glfw.GLFW;
import org.lwjgl.opengl.GL11;
import pl.bushstar.any.boot.Bridge;

/** Minecraft 1.13 – 26.2: okno GLFW. */
public final class InGlfw implements In.Api {
    private static long win; private static Object key, chr, chm, btn, pos, whl; private final IntBuffer a = ib(), b = ib(); private final DoubleBuffer x = db(), y = db(); private static double ox, oy, lx, ly; private static boolean fix, seen; private static float kx = 1, ky = 1;
    private static IntBuffer ib() { return ByteBuffer.allocateDirect(4).order(ByteOrder.nativeOrder()).asIntBuffer(); } private static DoubleBuffer db() { return ByteBuffer.allocateDirect(8).order(ByteOrder.nativeOrder()).asDoubleBuffer(); }
    /** Zakłada nasze wywołanie, a poprzednie zwraca, żeby przekazywać mu zdarzenia. */
    private static Object hook(String set, String sig, String to) throws Exception {
        for (Method m : GLFW.class.getMethods()) if (m.getName().equals(set) && m.getParameterCount() == 2 && m.getParameterTypes()[1].isInterface()) return m.invoke(null, win, Bridge.make(InGlfw.class.getClassLoader(), m.getParameterTypes()[1], sig, 'V', "pl/bushstar/any/InGlfw", to));
        throw new NoSuchMethodException(set);
    }
    private static Method inv(Object o) { for (Class<?> c = o.getClass(); c != null; c = c.getSuperclass()) { for (Class<?> i : c.getInterfaces()) { Method m = find(i); if (m != null) return m; } } return find(o.getClass()); }
    private static Method find(Class<?> i) { for (Method m : i.getMethods()) if (m.getName().equals("invoke")) return m; return null; }
    private static final java.util.Map<Object, Method> M = new java.util.IdentityHashMap<>();
    private static void pass(Object o, Object... v) { if (o == null) return; try { Method m = M.get(o); if (m == null) { m = inv(o); m.setAccessible(true); M.put(o, m); } m.invoke(o, v); } catch (InvocationTargetException e) { Throwable t = e.getCause(); if (t instanceof RuntimeException) throw (RuntimeException) t; if (t instanceof Error) throw (Error) t; throw new IllegalStateException(t); } catch (ReflectiveOperationException e) { throw new IllegalStateException(e); } }
    private static boolean ask(java.util.function.BooleanSupplier s) { try { return s.getAsBoolean(); } catch (Throwable t) { Bush.log("Zdarzenie", t); return true; } }

    public void start() throws Exception {
        win = GLFW.glfwGetCurrentContext(); key = hook("glfwSetKeyCallback", "JIIII", "key"); btn = hook("glfwSetMouseButtonCallback", "JIII", "button"); pos = hook("glfwSetCursorPosCallback", "JDD", "move"); whl = hook("glfwSetScrollCallback", "JDD", "wheel");
        chm = hook("glfwSetCharModsCallback", "JII", "chars"); chr = hook("glfwSetCharCallback", "JI", "chr"); In.release = k -> { if (k >= 1000) pass(btn, win, k - 1000, 0, 0); else pass(key, win, k, 0, 0, 0); };
    }
    public static void key(long w, int k, int s, int act, int m) { if (ask(() -> In.key(k, s, act, m))) pass(key, w, k, s, act, m); }
    public static void chr(long w, int c) { if (ask(() -> In.ch(c))) pass(chr, w, c); }
    public static void chars(long w, int c, int m) { if (!In.menu()) pass(chm, w, c, m); }
    public static void button(long w, int b, int act, int m) { if (ask(() -> In.button(b, act))) pass(btn, w, b, act, m); }
    public static void wheel(long w, double h, double v) { if (v == 0 ? !In.menu() : ask(() -> In.wheel(v))) pass(whl, w, h, v); }
    /** Po zamknięciu menu wyrównujemy położenie, żeby widok w grze nie przeskoczył. */
    public static void move(long w, double px, double py) {
        if (!ask(() -> In.move(px * kx, py * ky))) return; boolean g = GLFW.glfwGetInputMode(w, 0x33001) == 0x34003;
        if (!g) { ox = oy = 0; fix = false; } else if (fix) { fix = false; if (seen) { ox = lx - px; oy = ly - py; } } lx = px + ox; ly = py + oy; seen = true; pass(pos, w, lx, ly);
    }
    public void size(int[] r) { GLFW.glfwGetFramebufferSize(win, a, b); r[0] = a.get(0); r[1] = b.get(0); GLFW.glfwGetWindowSize(win, a, b); kx = r[0] / (float) Math.max(1, a.get(0)); ky = r[1] / (float) Math.max(1, b.get(0)); }
    public boolean grabbed() { return GLFW.glfwGetInputMode(win, 0x33001) == 0x34003; }
    public void grab(boolean v) { GLFW.glfwSetInputMode(win, 0x33001, v ? 0x34003 : 0x34001); if (v) fix = true; }
    public boolean focused() { return GLFW.glfwGetWindowAttrib(win, 0x20001) != 0; }
    public String clip() { return GLFW.glfwGetClipboardString(win); } public void clip(String s) { GLFW.glfwSetClipboardString(win, s); }
    public void ints(int p, IntBuffer q) { GL11.glGetIntegerv(p, q); } public void bools(int p, ByteBuffer q) { GL11.glGetBooleanv(p, q); }
    public void poll() {} public void opened() { GLFW.glfwGetCursorPos(win, x, y); In.mc().mouse.x = x.get(0) * kx; In.mc().mouse.y = y.get(0) * ky; }
}
