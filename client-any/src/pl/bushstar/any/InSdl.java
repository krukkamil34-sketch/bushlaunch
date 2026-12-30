package pl.bushstar.any;

import java.lang.reflect.*;
import java.nio.*;
import org.lwjgl.opengl.GL11;
import org.lwjgl.sdl.*;
import org.lwjgl.system.MemoryUtil;
import pl.bushstar.any.boot.Bridge;

/** Minecraft od 26.3: okno SDL3. Filtr zdarzeń zatrzymuje te, które należą do menu klienta. */
public final class InSdl implements In.Api {
    private static long win; private static float kx = 1, ky = 1; private static Object self; private static Thread main; private final IntBuffer a = ib(), b = ib(); private static final java.util.Queue<Runnable> q = new java.util.concurrent.ConcurrentLinkedQueue<>();
    private static IntBuffer ib() { return ByteBuffer.allocateDirect(4).order(ByteOrder.nativeOrder()).asIntBuffer(); }
    /** SDL podaje położenie klawisza na klawiaturze, a klient używa kodów GLFW. */
    static int code(int s) {
        if (s >= 4 && s <= 29) return 65 + s - 4; if (s >= 30 && s <= 38) return 49 + s - 30; if (s == 39) return 48; if (s >= 58 && s <= 69) return 290 + s - 58; if (s >= 89 && s <= 97) return 321 + s - 89; if (s == 98) return 320;
        int[] f = {40, 257, 41, 256, 42, 259, 43, 258, 44, 32, 45, 45, 46, 61, 47, 91, 48, 93, 49, 92, 51, 59, 52, 39, 53, 96, 54, 44, 55, 46, 56, 47, 57, 280, 73, 260, 74, 268, 75, 266, 76, 261, 77, 269, 78, 267, 79, 262, 80, 263, 81, 264, 82, 265, 83, 282, 84, 331, 85, 332, 86, 333, 87, 334, 88, 335, 99, 330, 224, 341, 225, 340, 226, 342, 227, 343, 228, 345, 229, 344, 230, 346, 231, 347}; for (int i = 0; i < f.length; i += 2) if (f[i] == s) return f[i + 1]; return 900 + s % 90;
    }
    public void start() throws Exception {
        win = SDLVideo.SDL_GL_GetCurrentWindow(); main = Thread.currentThread(); for (Method m : SDLEvents.class.getMethods()) if (m.getName().equals("SDL_SetEventFilter") && m.getParameterTypes()[0].isInterface()) { self = Bridge.make(InSdl.class.getClassLoader(), m.getParameterTypes()[0], "JJ", 'Z', "pl/bushstar/any/InSdl", "filter"); m.invoke(null, self, 0L); return; } throw new NoSuchMethodException("SDL_SetEventFilter");
    }
    /** Wywoływane przez SDL dla każdego zdarzenia; false je usuwa. */
    public static boolean filter(long user, long e) {
        try {
            int t = MemoryUtil.memGetInt(e); boolean open = In.menu();
            switch (t) {
                case 0x300: case 0x301: { int sc = MemoryUtil.memGetInt(e + 24), mod = MemoryUtil.memGetShort(e + 32), act = t == 0x301 ? 0 : MemoryUtil.memGetByte(e + 37) != 0 ? 2 : 1, m = (mod & 3) != 0 ? 1 : 0; if ((mod & 0xC0) != 0) m |= 2; int k = code(sc), mm = m; if (Thread.currentThread() != main) return !open; return In.key(k, sc, act, mm); }
                case 0x303: if (!open) return true; for (char c : MemoryUtil.memUTF8(MemoryUtil.memGetAddress(e + 24)).toCharArray()) In.ch(c); return false;
                case 0x400: return !open || In.move(MemoryUtil.memGetFloat(e + 28) * kx, MemoryUtil.memGetFloat(e + 32) * ky);
                case 0x401: case 0x402: { int n = MemoryUtil.memGetByte(e + 24); return In.button(n == 1 ? 0 : n == 3 ? 1 : n == 2 ? 2 : n - 1, t == 0x401 ? 1 : 0); }
                case 0x403: { float v = MemoryUtil.memGetFloat(e + 28); return v == 0 ? !open : In.wheel(v); }
                default: return true;
            }
        } catch (Throwable x) { Bush.log("Zdarzenie SDL", x); return true; }
    }
    public void size(int[] r) { SDLVideo.SDL_GetWindowSizeInPixels(win, a, b); r[0] = a.get(0); r[1] = b.get(0); SDLVideo.SDL_GetWindowSize(win, a, b); kx = r[0] / (float) Math.max(1, a.get(0)); ky = r[1] / (float) Math.max(1, b.get(0)); }
    public boolean grabbed() { return SDLMouse.SDL_GetWindowRelativeMouseMode(win); } public void grab(boolean v) { SDLMouse.SDL_SetWindowRelativeMouseMode(win, v); if (v && text) { SDLKeyboard.SDL_StopTextInput(win); text = false; } } private boolean text;
    public boolean focused() { return (SDLVideo.SDL_GetWindowFlags(win) & 0x200) != 0; }
    public String clip() { return SDLClipboard.SDL_GetClipboardText(); } public void clip(String s) { SDLClipboard.SDL_SetClipboardText(s); }
    public void ints(int p, IntBuffer q) { GL11.glGetIntegerv(p, q); } public void bools(int p, ByteBuffer q) { GL11.glGetBooleanv(p, q); }
    public void poll() {} public void opened() { if (!SDLKeyboard.SDL_TextInputActive(win)) text = SDLKeyboard.SDL_StartTextInput(win); }
}
