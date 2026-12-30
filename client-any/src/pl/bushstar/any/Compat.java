package pl.bushstar.any;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.util.*;

/** Zamienniki metod, których nie ma w Javie 8 (Minecraft do 1.16). Wywołania podstawia tools/Down.java. */
public final class Compat {
    private Compat() {}
    public static boolean isBlank(String s) { return s.trim().isEmpty(); } public static String strip(String s) { return s.trim(); } public static String stripTrailing(String s) { int n = s.length(); while (n > 0 && Character.isWhitespace(s.charAt(n - 1))) n--; return s.substring(0, n); }
    public static boolean isEmpty(CharSequence s) { return s.length() == 0; }
    @SafeVarargs public static <T> List<T> of(T... a) { return new ArrayList<>(Arrays.asList(a)); }
    public static List<Object> of() { return new ArrayList<>(); } public static List<Object> of(Object a) { return of(new Object[]{a}); } public static List<Object> of(Object a, Object b) { return of(new Object[]{a, b}); } public static List<Object> of(Object a, Object b, Object c) { return of(new Object[]{a, b, c}); } public static List<Object> of(Object a, Object b, Object c, Object d) { return of(new Object[]{a, b, c, d}); } public static List<Object> of(Object a, Object b, Object c, Object d, Object e) { return of(new Object[]{a, b, c, d, e}); }
    public static String readString(Path p) throws IOException { return new String(Files.readAllBytes(p), StandardCharsets.UTF_8); }
    public static Path writeString(Path p, CharSequence s, OpenOption... o) throws IOException { return Files.write(p, s.toString().getBytes(StandardCharsets.UTF_8), o); }
}
