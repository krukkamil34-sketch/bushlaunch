package pl.bushstar.client;

import java.util.*;
import net.minecraft.client.gui.DrawContext;

/** Krótkie komunikaty klienta u dołu ekranu. */
public final class Toast {
    private Toast() {}
    private record T(String a, String b, long at) {}
    private static final Deque<T> list = new ArrayDeque<>();
    public static synchronized void show(String a, String b) { if (list.size() > 2) list.pollFirst(); list.addLast(new T(a, b, System.currentTimeMillis())); }
    public static void draw(DrawContext c, int W, int H) { render(c, W, H + 52); }
    static synchronized void render(DrawContext c, int W, int H) {
        if (list.isEmpty()) return;
        long now = System.currentTimeMillis(); list.removeIf(t -> now - t.at > 3200); Draw.begin(c); float y = H - 74;
        for (Iterator<T> i = list.descendingIterator(); i.hasNext(); ) {
            T t = i.next(); float in = Math.min(1, (now - t.at) / 180f), out = Math.min(1, (3200 - (now - t.at)) / 300f), k = Theme.speed() == 0 ? 1 : Math.min(in, out);
            float wa = Draw.width(t.a, 9, Draw.BOLD), w = wa + Draw.width(t.b, 9, Draw.BODY) + 26, x = (W - w) / 2;
            Draw.alpha = k; Draw.round(x, y, w, 18, 6, 0xE6120B1F); Draw.round(x + 6, y + 6, 6, 6, 3, Theme.accent());
            Draw.text(t.a, x + 16, y + 4.5f, 9, Theme.TEXT, Draw.BOLD); Draw.text(t.b, x + 20 + wa, y + 4.5f, 9, Theme.DIM, Draw.BODY); y -= 22;
        }
        Draw.alpha = 1;
    }
}
