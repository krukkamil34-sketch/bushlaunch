package pl.bushstar.any.boot;

import java.io.*;

/** Dopisuje kod na początku metody, bez żadnych bibliotek. */
final class Patch {
    private Patch() {}
    private byte[] pool; private int[] at; private DataOutputStream p;

    /** ((Runnable) System.getProperties().get(key)).run() */
    static byte[] run(byte[] b, String name, String key) throws IOException { return new Patch().go(b, java.util.Collections.singleton(name), null, key, 0); }
    /** Object x = ((Callable) System.getProperties().get(key)); jeśli odpowie liczbą, metoda od razu ją zwraca. */
    static byte[] ask(byte[] b, String name, String desc, String key) throws IOException { return new Patch().go(b, java.util.Collections.singleton(name), desc, key, 1); }
    /** Dwa pierwsze argumenty metody (float albo double) przechodzą przez DoubleBinaryOperator spod kluczy key0 i key1. Bez skoków, więc mapa stosu się nie zmienia. */
    static byte[] args(byte[] b, java.util.Set<String> names, String desc, String key) throws IOException { return new Patch().go(b, names, desc, key, 2); }

    private byte[] go(byte[] b, java.util.Set<String> name, String desc, String keyName, int mode) throws IOException {
        DataInputStream in = new DataInputStream(new ByteArrayInputStream(b)); ByteArrayOutputStream bo = new ByteArrayOutputStream(b.length + 512); DataOutputStream o = new DataOutputStream(bo);
        o.writeInt(in.readInt()); int ver = in.readInt(); o.writeInt(ver); int n = in.readUnsignedShort(); String[] utf = new String[n]; ByteArrayOutputStream pb = new ByteArrayOutputStream(); p = new DataOutputStream(pb);
        boolean ask = mode == 1; if (ask && (ver & 0xFFFF) > 50) throw new IOException("nieznana wersja klasy " + ver);
        for (int i = 1; i < n; i++) { int t = in.readUnsignedByte(); p.writeByte(t); switch (t) { case 1: utf[i] = in.readUTF(); p.writeUTF(utf[i]); break; case 3: case 4: case 9: case 10: case 11: case 12: case 17: case 18: p.writeInt(in.readInt()); break; case 5: case 6: p.writeLong(in.readLong()); i++; break; case 7: case 8: case 16: case 19: case 20: p.writeShort(in.readUnsignedShort()); break; case 15: p.writeByte(in.readUnsignedByte()); p.writeShort(in.readUnsignedShort()); break; default: throw new IOException("stala " + t); } }
        at = new int[]{n}; int sys = cls("java/lang/System"), props = ref(10, sys, "getProperties", "()Ljava/util/Properties;"), pc = cls("java/util/Properties"), get = ref(10, pc, "get", "(Ljava/lang/Object;)Ljava/lang/Object;"), key = str(mode == 2 ? keyName + 0 : keyName); byte[] add;
        if (mode == 2) { int key2 = str(keyName + 1), oc = cls("java/util/function/DoubleBinaryOperator"), ap = ref(11, oc, "applyAsDouble", "(DD)D"); ByteArrayOutputStream q = new ByteArrayOutputStream(); boolean fl = desc.charAt(1) == 'F'; for (int i = 0; i < 2; i++) { int kk = i == 0 ? key : key2; q.write(bytes(0xb8, props >> 8, props, 0x13, kk >> 8, kk, 0xb6, get >> 8, get, 0xc0, oc >> 8, oc)); q.write(fl ? bytes(0x23, 0x8d, 0x24, 0x8d) : bytes(0x27, 0x29)); q.write(bytes(0xb9, ap >> 8, ap, 5, 0)); q.write(fl ? bytes(0x90, 0x44 + i) : bytes(0x48 + i * 2)); } while (q.size() % 4 != 0) q.write(0); add = q.toByteArray(); }
        else         if (!ask) { int rc = cls("java/lang/Runnable"), run = ref(11, rc, "run", "()V"); add = bytes(0xb8, props >> 8, props, 0x13, key >> 8, key, 0xb6, get >> 8, get, 0xc0, rc >> 8, rc, 0xb9, run >> 8, run, 1, 0, 0, 0, 0); } // 20 bajtów: switch wymaga wyrównania do 4
        else {
            // x = props.get(key); if (x != null) { v = ((Callable) x).call(); if (v != null) return ((Integer) v).intValue(); }
            int cc = cls("java/util/concurrent/Callable"), call = ref(11, cc, "call", "()Ljava/lang/Object;"), ic = cls("java/lang/Integer"), iv = ref(10, ic, "intValue", "()I");
            add = bytes(0xb8, props >> 8, props, 0x13, key >> 8, key, 0xb6, get >> 8, get, 0x59, 0xc6, 0, 22, 0xc0, cc >> 8, cc, 0xb9, call >> 8, call, 1, 0, 0x59, 0xc6, 0, 10, 0xc0, ic >> 8, ic, 0xb6, iv >> 8, iv, 0xac, 0x57, 0, 0, 0);
            // skoki: 10 -> 32 (pop), 22 -> 32 (pop)
        }
        if (at[0] > 65535) return null; o.writeShort(at[0]); o.write(pb.toByteArray());
        for (int i = 0; i < 3; i++) o.writeShort(in.readUnsignedShort()); int ni = in.readUnsignedShort(); o.writeShort(ni); for (int i = 0; i < ni; i++) o.writeShort(in.readUnsignedShort()); boolean done = false;
        for (int kind = 0; kind < 2; kind++) { int c = in.readUnsignedShort(); o.writeShort(c); for (int i = 0; i < c; i++) { o.writeShort(in.readUnsignedShort()); int nm = in.readUnsignedShort(); o.writeShort(nm); int ds = in.readUnsignedShort(); o.writeShort(ds); int ac = in.readUnsignedShort(); o.writeShort(ac); for (int j = 0; j < ac; j++) { int an = in.readUnsignedShort(); byte[] d = new byte[in.readInt()]; in.readFully(d); if (kind == 1 && name.contains(utf[nm]) && (desc == null || desc.equals(utf[ds])) && "Code".equals(utf[an])) { d = code(d, add, utf); done = true; } o.writeShort(an); o.writeInt(d.length); o.write(d); } } }
        byte[] buf = new byte[8192]; for (int r; (r = in.read(buf)) > 0; ) o.write(buf, 0, r); return done ? bo.toByteArray() : null;
    }
    private static byte[] bytes(int... v) { byte[] r = new byte[v.length]; for (int i = 0; i < r.length; i++) r[i] = (byte) v[i]; return r; }
    private static byte[] code(byte[] d, byte[] add, String[] utf) throws IOException {
        DataInputStream in = new DataInputStream(new ByteArrayInputStream(d)); ByteArrayOutputStream bo = new ByteArrayOutputStream(); DataOutputStream o = new DataOutputStream(bo); int s = add.length;
        o.writeShort(Math.max(5, in.readUnsignedShort())); o.writeShort(in.readUnsignedShort()); byte[] c = new byte[in.readInt()]; in.readFully(c); o.writeInt(c.length + s); o.write(add); o.write(c); int ex = in.readUnsignedShort(); o.writeShort(ex); for (int i = 0; i < ex; i++) { for (int j = 0; j < 3; j++) o.writeShort(in.readUnsignedShort() + s); o.writeShort(in.readUnsignedShort()); }
        int ac = in.readUnsignedShort(); ByteArrayOutputStream ab = new ByteArrayOutputStream(); DataOutputStream a = new DataOutputStream(ab); int kept = 0;
        for (int i = 0; i < ac; i++) { int an = in.readUnsignedShort(); byte[] x = new byte[in.readInt()]; in.readFully(x); if (!"StackMapTable".equals(utf[an])) continue; x = frames(x, s); a.writeShort(an); a.writeInt(x.length); a.write(x); kept++; }
        o.writeShort(kept); o.write(ab.toByteArray()); return bo.toByteArray();
    }
    private static byte[] frames(byte[] x, int s) throws IOException {
        int n = (x[0] & 255) << 8 | x[1] & 255; if (n == 0) return x; int t = x[2] & 255; ByteArrayOutputStream bo = new ByteArrayOutputStream(); DataOutputStream o = new DataOutputStream(bo); o.writeShort(n); int rest;
        if (t < 64) { int v = t + s; if (v < 64) o.writeByte(v); else { o.writeByte(251); o.writeShort(v); } rest = 3; } else if (t < 128) { int v = t - 64 + s; if (v < 64) o.writeByte(v + 64); else { o.writeByte(247); o.writeShort(v); } rest = 3; } else { o.writeByte(t); o.writeShort(((x[3] & 255) << 8 | x[4] & 255) + s); rest = 5; }
        o.write(x, rest, x.length - rest); return bo.toByteArray();
    }
    private int utf(String s) throws IOException { p.writeByte(1); p.writeUTF(s); return at[0]++; }
    private int cls(String s) throws IOException { int u = utf(s); p.writeByte(7); p.writeShort(u); return at[0]++; }
    private int str(String s) throws IOException { int u = utf(s); p.writeByte(8); p.writeShort(u); return at[0]++; }
    private int ref(int tag, int c, String name, String desc) throws IOException { int a = utf(name), d = utf(desc); p.writeByte(12); p.writeShort(a); p.writeShort(d); int nt = at[0]++; p.writeByte(tag); p.writeShort(c); p.writeShort(nt); return at[0]++; }

    /** Klasa pośrednia dla wywołań zwrotnych LWJGL: implements iface { invoke(...) { return In.name(...); } }. Typ interfejsu zależy od wersji LWJGL. */
    static byte[] bridge(String self, String iface, String desc, String owner, String target, int[] loads, int slots, int ret) throws IOException {
        ByteArrayOutputStream pb = new ByteArrayOutputStream(); Patch q = new Patch(); q.p = new DataOutputStream(pb); q.at = new int[]{1};
        int me = q.cls(self), sup = q.cls("java/lang/Object"), itf = q.cls(iface), init = q.utf("<init>"), v = q.utf("()V"), code = q.utf("Code"), inv = q.utf("invoke"), ds = q.utf(desc), sr = q.ref(10, sup, "<init>", "()V"), tr = q.ref(10, q.cls(owner), target, desc);
        ByteArrayOutputStream bo = new ByteArrayOutputStream(); DataOutputStream o = new DataOutputStream(bo); o.writeInt(0xCAFEBABE); o.writeInt(49); o.writeShort(q.at[0]); o.write(pb.toByteArray()); o.writeShort(0x31); o.writeShort(me); o.writeShort(sup); o.writeShort(1); o.writeShort(itf); o.writeShort(0); o.writeShort(2);
        method(o, init, v, code, new byte[]{0x2a, (byte) 0xb7, (byte) (sr >> 8), (byte) sr, (byte) 0xb1}, 1, 1);
        ByteArrayOutputStream c = new ByteArrayOutputStream(); int slot = 1; for (int op : loads) { c.write(op); c.write(slot); slot += op == 0x16 || op == 0x18 ? 2 : 1; } c.write(0xb8); c.write(tr >> 8); c.write(tr); c.write(ret); method(o, inv, ds, code, c.toByteArray(), slots + 1, slots + 1); o.writeShort(0); return bo.toByteArray();
    }
    private static void method(DataOutputStream o, int n, int d, int code, byte[] c, int st, int lo) throws IOException { o.writeShort(1); o.writeShort(n); o.writeShort(d); o.writeShort(1); o.writeShort(code); o.writeInt(12 + c.length); o.writeShort(st); o.writeShort(lo); o.writeInt(c.length); o.write(c); o.writeShort(0); o.writeShort(0); }
}
