package pl.bushstar.any.boot;

/** Tworzy obiekt wywołania zwrotnego dla dowolnej wersji LWJGL. */
public final class Bridge {
    private Bridge() {}
    private static int n;
    /** sig: litery typów argumentów (J, I, D), ret: V albo Z. */
    public static Object make(ClassLoader l, Class<?> iface, String sig, char ret, String owner, String target) throws Exception {
        int[] op = new int[sig.length()]; int slots = 0; for (int i = 0; i < op.length; i++) { char c = sig.charAt(i); op[i] = c == 'J' ? 0x16 : c == 'D' ? 0x18 : 0x15; slots += c == 'I' ? 1 : 2; }
        String self = "pl/bushstar/any/Cb" + n++; byte[] b = Patch.bridge(self, iface.getName().replace('.', '/'), "(" + sig + ")" + ret, owner, target, op, slots, ret == 'V' ? 0xb1 : 0xac);
        return ((Boot.Loader) l).define(self.replace('/', '.'), b).getConstructor().newInstance();
    }
}
