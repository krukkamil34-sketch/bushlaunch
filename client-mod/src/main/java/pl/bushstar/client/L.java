package pl.bushstar.client;

/** Teksty w dwóch językach. Język bierzemy z gry albo z ustawień klienta. */
public final class L {
    private L() {}
    /** 0 – jak w grze, 1 – polski, 2 – angielski. */
    public static int mode = 0;
    private static boolean pl = true;
    private static long checked;

    public static boolean polish() {
        if (mode != 0) return mode == 1;
        long now = System.currentTimeMillis();
        if (now - checked > 1000) {
            checked = now;
            try { pl = Bush.mc().getLanguageManager().getLanguage().startsWith("pl") || Bush.mc().getLanguageManager().getLanguage().startsWith("szl"); }
            catch (Throwable t) { pl = true; }
        }
        return pl;
    }
    public static String t(String p, String e) { return polish() ? p : e; }
}
