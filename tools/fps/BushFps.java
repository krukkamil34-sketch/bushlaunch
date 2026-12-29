import java.io.*;
import java.lang.instrument.*;
import java.nio.charset.StandardCharsets;
import java.security.ProtectionDomain;
import java.util.*;

/** Licznik klatek Bush Client. Dopisuje jedno wywołanie do funkcji, która pokazuje klatkę na ekranie, i co sekundę wypisuje wynik. Nie zmienia gry. */
public final class BushFps implements Runnable, ClassFileTransformer {
  static final String KEY = "bush.fps";
  static final OutputStream OUT = new FileOutputStream(FileDescriptor.out);
  static final double STEP = Math.log(1.05);
  final int[] hist = new int[400];
  int frames; long last, from, max;

  public static void premain(String a, Instrumentation in) { try { BushFps f = new BushFps(); System.getProperties().put(KEY, f); in.addTransformer(f); say("BUSHFPS ready"); } catch (Throwable t) { say("BUSHFPS off " + t); } }
  static void say(String s) { try { OUT.write((s + "\n").getBytes(StandardCharsets.US_ASCII)); OUT.flush(); } catch (Throwable t) { /* bez wpływu na grę */ } }

  /** Wywoływane przy każdej klatce. */
  public synchronized void run() {
    try {
      long now = System.nanoTime(); if (last == 0) { last = from = now; return; }
      long us = Math.max(1, (now - last) / 1000); last = now; frames++; if (us > max) max = us; hist[(int) Math.min(hist.length - 1, Math.round(Math.log(us) / STEP))]++;
      if (now - from >= 1000000000L) {
        Runtime r = Runtime.getRuntime(); StringBuilder s = new StringBuilder("BUSHFPS ").append(frames).append(' ').append((now - from) / 1000).append(' ').append(max).append(' ').append((r.totalMemory() - r.freeMemory()) >> 20).append(' ');
        boolean c = false; for (int i = 0; i < hist.length; i++) if (hist[i] > 0) { if (c) s.append(','); s.append(i).append(':').append(hist[i]); c = true; hist[i] = 0; }
        frames = 0; max = 0; from = now; say(s.toString());
      }
    } catch (Throwable t) { /* bez wpływu na grę */ }
  }

  /** OpenGL przez GLFW (do 26.2), OpenGL przez SDL3 (od 26.3), Vulkan (od 26.2) i LWJGL 2 (stare wersje). */
  static String target(String c) {
    if (c == null || !c.startsWith("org/lwjgl/")) return null;
    if (c.equals("org/lwjgl/glfw/GLFW")) return "glfwSwapBuffers";
    if (c.startsWith("org/lwjgl/sdl/")) return "SDL_GL_SwapWindow";
    if (c.equals("org/lwjgl/vulkan/KHRSwapchain")) return "nvkQueuePresentKHR";
    if (c.equals("org/lwjgl/opengl/Display")) return "swapBuffers";
    return null;
  }
  public byte[] transform(ClassLoader l, String c, Class<?> k, ProtectionDomain d, byte[] b) { String m = target(c); if (m == null) return null; try { byte[] r = patch(b, m); if (r != null) say("BUSHFPS hook " + m); return r; } catch (Throwable t) { say("BUSHFPS off " + t); return null; } }

  /** Wstawia na początek metody: ((Runnable) System.getProperties().get("bush.fps")).run(). Tylko klasy z Javy, więc działa w każdym loaderze modów. */
  static byte[] patch(byte[] b, String name) throws IOException {
    DataInputStream in = new DataInputStream(new ByteArrayInputStream(b)); ByteArrayOutputStream bo = new ByteArrayOutputStream(b.length + 512); DataOutputStream o = new DataOutputStream(bo);
    o.writeInt(in.readInt()); o.writeInt(in.readInt()); int n = in.readUnsignedShort(); String[] utf = new String[n]; ByteArrayOutputStream pb = new ByteArrayOutputStream(); DataOutputStream p = new DataOutputStream(pb);
    for (int i = 1; i < n; i++) { int t = in.readUnsignedByte(); p.writeByte(t); switch (t) { case 1: utf[i] = in.readUTF(); p.writeUTF(utf[i]); break; case 3: case 4: case 9: case 10: case 11: case 12: case 17: case 18: p.writeInt(in.readInt()); break; case 5: case 6: p.writeLong(in.readLong()); i++; break; case 7: case 8: case 16: case 19: case 20: p.writeShort(in.readUnsignedShort()); break; case 15: p.writeByte(in.readUnsignedByte()); p.writeShort(in.readUnsignedShort()); break; default: throw new IOException("stała " + t); } }
    int[] at = {n}; int sys = cls(p, at, "java/lang/System"), props = ref(p, at, 10, sys, "getProperties", "()Ljava/util/Properties;"), pc = cls(p, at, "java/util/Properties"), get = ref(p, at, 10, pc, "get", "(Ljava/lang/Object;)Ljava/lang/Object;"), key = str(p, at, KEY), rc = cls(p, at, "java/lang/Runnable"), run = ref(p, at, 11, rc, "run", "()V");
    if (at[0] > 65535) return null; o.writeShort(at[0]); o.write(pb.toByteArray());
    byte[] add = {(byte) 0xb8, hi(props), lo(props), 0x13, hi(key), lo(key), (byte) 0xb6, hi(get), lo(get), (byte) 0xc0, hi(rc), lo(rc), (byte) 0xb9, hi(run), lo(run), 1, 0, 0, 0, 0}; // dopełnione do 20 bajtów, bo switch wymaga wyrównania do 4
    for (int i = 0; i < 3; i++) o.writeShort(in.readUnsignedShort()); int ni = in.readUnsignedShort(); o.writeShort(ni); for (int i = 0; i < ni; i++) o.writeShort(in.readUnsignedShort());
    boolean done = false;
    for (int kind = 0; kind < 2; kind++) { int c = in.readUnsignedShort(); o.writeShort(c); for (int i = 0; i < c; i++) { o.writeShort(in.readUnsignedShort()); int nm = in.readUnsignedShort(); o.writeShort(nm); o.writeShort(in.readUnsignedShort()); int ac = in.readUnsignedShort(); o.writeShort(ac); for (int j = 0; j < ac; j++) { int an = in.readUnsignedShort(); byte[] d = new byte[in.readInt()]; in.readFully(d); if (kind == 1 && name.equals(utf[nm]) && "Code".equals(utf[an])) { d = code(d, add, utf); done = true; } o.writeShort(an); o.writeInt(d.length); o.write(d); } } }
    byte[] buf = new byte[8192]; for (int r; (r = in.read(buf)) > 0;) o.write(buf, 0, r); return done ? bo.toByteArray() : null;
  }
  static byte[] code(byte[] d, byte[] add, String[] utf) throws IOException {
    DataInputStream in = new DataInputStream(new ByteArrayInputStream(d)); ByteArrayOutputStream bo = new ByteArrayOutputStream(); DataOutputStream o = new DataOutputStream(bo); int s = add.length;
    o.writeShort(Math.max(2, in.readUnsignedShort())); o.writeShort(in.readUnsignedShort()); byte[] c = new byte[in.readInt()]; in.readFully(c);
    o.writeInt(c.length + s); o.write(add); o.write(c); int ex = in.readUnsignedShort(); o.writeShort(ex); for (int i = 0; i < ex; i++) { for (int j = 0; j < 3; j++) o.writeShort(in.readUnsignedShort() + s); o.writeShort(in.readUnsignedShort()); }
    int ac = in.readUnsignedShort(); ByteArrayOutputStream ab = new ByteArrayOutputStream(); DataOutputStream a = new DataOutputStream(ab); int kept = 0;
    for (int i = 0; i < ac; i++) { int an = in.readUnsignedShort(); byte[] x = new byte[in.readInt()]; in.readFully(x); if (!"StackMapTable".equals(utf[an])) continue; x = frames(x, s); a.writeShort(an); a.writeInt(x.length); a.write(x); kept++; } // numery wierszy i nazwy zmiennych są tylko dla debugera
    o.writeShort(kept); o.write(ab.toByteArray()); return bo.toByteArray();
  }
  /** Przesunięcia ramek liczą się od poprzedniej, więc wystarczy poprawić pierwszą. */
  static byte[] frames(byte[] x, int s) throws IOException {
    int n = (x[0] & 255) << 8 | x[1] & 255; if (n == 0) return x; int t = x[2] & 255; ByteArrayOutputStream bo = new ByteArrayOutputStream(); DataOutputStream o = new DataOutputStream(bo); o.writeShort(n); int rest;
    if (t < 64) { int v = t + s; if (v < 64) o.writeByte(v); else { o.writeByte(251); o.writeShort(v); } rest = 3; } else if (t < 128) { int v = t - 64 + s; if (v < 64) o.writeByte(v + 64); else { o.writeByte(247); o.writeShort(v); } rest = 3; } else { o.writeByte(t); o.writeShort(((x[3] & 255) << 8 | x[4] & 255) + s); rest = 5; }
    o.write(x, rest, x.length - rest); return bo.toByteArray();
  }
  static byte hi(int v) { return (byte) (v >> 8); } static byte lo(int v) { return (byte) v; }
  static int utf(DataOutputStream p, int[] at, String s) throws IOException { p.writeByte(1); p.writeUTF(s); return at[0]++; }
  static int cls(DataOutputStream p, int[] at, String s) throws IOException { int u = utf(p, at, s); p.writeByte(7); p.writeShort(u); return at[0]++; }
  static int str(DataOutputStream p, int[] at, String s) throws IOException { int u = utf(p, at, s); p.writeByte(8); p.writeShort(u); return at[0]++; }
  static int ref(DataOutputStream p, int[] at, int tag, int c, String name, String desc) throws IOException { int a = utf(p, at, name), d = utf(p, at, desc); p.writeByte(12); p.writeShort(a); p.writeShort(d); int nt = at[0]++; p.writeByte(tag); p.writeShort(c); p.writeShort(nt); return at[0]++; }
}
