package pl.bushstar.any;

import java.nio.*;
import java.util.concurrent.Callable;
import org.lwjgl.input.*;
import org.lwjgl.opengl.*;

/** Minecraft do 1.12.2: LWJGL 2. Gra sama odpytuje kolejkę, więc przy otwartym menu mówimy jej, że kolejka jest pusta. */
public final class In2 implements In.Api {
    private boolean inside; private boolean pk, pm; private int skip; private final boolean[] was = new boolean[256]; private final java.util.Set<Integer> held = new java.util.HashSet<>();
    private static final int[] K = {1, 256, 14, 259, 15, 258, 28, 257, 57, 32, 12, 45, 13, 61, 26, 91, 27, 93, 39, 59, 40, 39, 41, 96, 43, 92, 51, 44, 52, 46, 53, 47, 58, 280, 55, 332, 74, 333, 78, 334, 83, 330, 156, 335, 181, 331, 29, 341, 42, 340, 56, 342, 54, 344, 157, 345, 184, 346, 199, 268, 200, 265, 201, 266, 203, 263, 205, 262, 207, 269, 208, 264, 209, 267, 210, 260, 211, 261, 87, 300, 88, 301, 82, 320, 79, 321, 80, 322, 81, 323, 75, 324, 76, 325, 77, 326, 71, 327, 72, 328, 73, 329, 11, 48}; private static final int[] G = new int[256];
    static { String[] r = {"QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"}; int[] s = {16, 30, 44}; for (int i = 0; i < 3; i++) for (int j = 0; j < r[i].length(); j++) G[s[i] + j] = r[i].charAt(j); for (int i = 0; i < 9; i++) G[2 + i] = 49 + i; for (int i = 0; i < 10; i++) G[59 + i] = 290 + i; for (int i = 0; i < K.length; i += 2) G[K[i]] = K[i + 1]; }
    private static int mods() { return (Keyboard.isKeyDown(42) || Keyboard.isKeyDown(54) ? 1 : 0) | (Keyboard.isKeyDown(29) || Keyboard.isKeyDown(157) ? 2 : 0); }
    private static void put(String k, Callable<Object> c) { System.getProperties().put(k, c); }
    public void start() {
        put("bush.any.kb", () -> { if (!inside && pk) { pk = false; return 1; } if (inside || !In.menu() && held.isEmpty()) return null; if (!In.menu()) { held.clear(); return null; } return keys(); });
        put("bush.any.ms", () -> { if (!inside && pm) { pm = false; return 1; } return inside || !In.menu() ? null : (Object) mouse(); }); put("bush.any.mv", () -> !inside && In.menu() ? (Object) 0 : null);
    }
    /** Puszczenie klawisza wciśniętego przed otwarciem menu oddajemy grze, żeby postać nie biegła dalej. */
    private Object keys() {
        inside = true; try { while (Keyboard.next()) { int k = Keyboard.getEventKey(); boolean d = Keyboard.getEventKeyState(); if (!d && held.remove(k)) return 1; if (!d || !In.menu()) continue; int g = k > 0 && k < 256 ? G[k] : 0; char c = Keyboard.getEventCharacter(); if (g > 0 && g == skip) { skip = 0; continue; } if (g > 0) In.mc().currentScreen.keyPressed(g, k, mods()); if (In.menu() && c >= 32 && c != 127 && (mods() & 2) == 0) In.ch(c); } } catch (Throwable t) { Bush.log("Klawiatura", t); } finally { inside = false; skip = 0; } return 0;
    }
    private Object mouse() {
        inside = true; try { while (Mouse.next()) { int b = Mouse.getEventButton(), w = Mouse.getEventDWheel(); boolean d = Mouse.getEventButtonState(); if (!d && b >= 0 && held.remove(1000 + b)) return 1; if (!In.menu()) continue; In.move(Mouse.getEventX(), In.mc().getWindow().h - 1 - Mouse.getEventY()); if (b >= 0 && In.menu()) In.button(b, d ? 1 : 0); if (w != 0 && In.menu()) In.wheel(w > 0 ? 1 : -1); } } catch (Throwable t) { Bush.log("Mysz", t); } finally { inside = false; } return 0;
    }
    /** Przy zamkniętym menu patrzymy tylko na stan klawiszy, nie zabierając ich grze. */
    public void poll() {
        if (inside) return; if (In.menu()) { if (!pk) pk = keys().equals(1); if (In.menu() && !pm) pm = mouse().equals(1); return; } // zdarzenie dla gry czeka, aż sama o nie zapyta
        for (int k = 1; k < 256; k++) { boolean d = Keyboard.isKeyDown(k); if (d != was[k]) { was[k] = d; if (G[k] > 0) In.key(G[k], k, d ? 1 : 0, mods()); if (In.menu()) return; } }
        for (int b = 0; b < Math.min(5, Mouse.getButtonCount()); b++) { boolean d = Mouse.isButtonDown(b); if (d != In.down(1000 + b)) { In.button(b, d ? 1 : 0); if (In.menu()) return; } }
    }
    public void size(int[] r) { r[0] = Display.getWidth(); r[1] = Display.getHeight(); }
    public boolean grabbed() { return Mouse.isGrabbed(); } public void grab(boolean v) { Mouse.setGrabbed(v); } public boolean focused() { return Display.isActive(); }
    public String clip() throws Exception { return (String) java.awt.Toolkit.getDefaultToolkit().getSystemClipboard().getData(java.awt.datatransfer.DataFlavor.stringFlavor); } public void clip(String s) { java.awt.datatransfer.StringSelection q = new java.awt.datatransfer.StringSelection(s); java.awt.Toolkit.getDefaultToolkit().getSystemClipboard().setContents(q, q); }
    public void ints(int p, IntBuffer b) { GL11.glGetInteger(p, b); } public void bools(int p, ByteBuffer b) { GL11.glGetBoolean(p, b); }
    public void opened() { skip = Config.menuKey; held.clear(); for (int k = 1; k < 256; k++) if (Keyboard.isKeyDown(k) && G[k] != Config.menuKey) held.add(k); for (int b = 0; b < Math.min(5, Mouse.getButtonCount()); b++) if (Mouse.isButtonDown(b)) held.add(1000 + b); Keyboard.enableRepeatEvents(true); }
}
