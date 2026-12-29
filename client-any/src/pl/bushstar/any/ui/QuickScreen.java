package pl.bushstar.any.ui;

import java.util.*;
import pl.bushstar.any.*;
import pl.bushstar.any.mc.*;

/** Szybka gra: komendy trybów pod jednym klawiszem. */
public final class QuickScreen extends Ui {
    private boolean edit; public QuickScreen(Screen p) { super(p, "Quick Play"); }
    @Override protected void paint(DrawContext c) {
        float w = 330, h = 214, x = (vw - w) / 2, y = (vh - h) / 2; Draw.framed(x, y, w, h, 10, Theme.LINE, Theme.fade(Theme.BG, .97f)); Draw.icon("rocket", x + 14, y + 13, 13, Theme.accent2()); Draw.text(L.t("Szybka gra", "Quick Play"), x + 33, y + 13, 12, Theme.TEXT, Draw.BOLD); button(x + w - 128, y + 11, 92, 17, edit ? L.t("Gotowe", "Done") : L.t("Edytuj wejścia", "Edit entries"), edit ? "check" : "pencil", edit, () -> edit = !edit); iconButton(x + w - 30, y + 10, 19, "x", null, Theme.DIM, this::close); Setting.Pairs p = Mods.quick.list; float top = y + 38, ih = h - 48;
        if (edit) { float ch = 40 + p.v.size() * 20; clip(x + 14, top, w - 26, ih); float s = scroll("e", x + 14, top, w - 28, ih, ch); pairs("q", p, x + 14, top - s + 2, w - 32); unclip(); return; }
        List<String[]> all = new ArrayList<>(); for (String[] q : p.v) if (!q[1].trim().isEmpty()) all.add(q);
        if (all.isEmpty()) { Draw.center(L.t("Nie masz jeszcze żadnych wejść", "No entries yet"), x + w / 2, y + 88, 10, Theme.TEXT, Draw.BOLD); Draw.center(L.t("Dodaj komendę trybu, na przykład /lobby.", "Add a mode command, such as /lobby."), x + w / 2, y + 104, 8, Theme.DIM, Draw.BODY); button(x + w / 2 - 55, y + 122, 110, 19, L.t("Dodaj wejście", "Add entry"), "plus", true, () -> { p.v.add(new String[]{"", ""}); edit = true; }); return; }
        clip(x + 14, top, w - 26, ih); float s = scroll("l", x + 14, top, w - 28, ih, (all.size() + 1) / 2 * 36), cw = (w - 36) / 2; int i = 0; for (String[] q : all) { float a = x + 14 + i % 2 * (cw + 6), b = top - s + i / 2 * 36; boolean o = hover(a, b, cw, 31); Draw.framed(a, b, cw, 31, 7, o ? Theme.accent() : Theme.LINE, o ? Theme.CARD2 : Theme.CARD); Draw.icon("play", a + 8, b + 9, 13, Theme.accent()); Draw.text(Draw.cut(q[0].trim().isEmpty() ? q[1] : q[0], cw - 34, 9, Draw.BOLD), a + 27, b + 5, 9, Theme.TEXT, Draw.BOLD); Draw.text(Draw.cut(q[1], cw - 34, 7.5f, Draw.BODY), a + 27, b + 17, 7.5f, Theme.DIM, Draw.BODY); click(a, b, cw, 31, () -> { Bush.mc().setScreen(null); Bush.say(q[1].trim()); }); i++; } unclip();
    }
}
