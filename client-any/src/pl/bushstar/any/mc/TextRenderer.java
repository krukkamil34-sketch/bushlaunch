package pl.bushstar.any.mc;

/** Znaki spoza naszej czcionki zastępujemy znakiem zapytania. */
public final class TextRenderer { public static String clean(String s) { StringBuilder b = new StringBuilder(); for (char c : s.toCharArray()) b.append(pl.bushstar.any.Draw.has(c) ? c : '?'); return b.toString(); } }
