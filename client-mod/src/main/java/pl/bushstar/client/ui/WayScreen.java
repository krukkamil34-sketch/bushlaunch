package pl.bushstar.client.ui;

import java.util.*;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.screen.Screen;
import pl.bushstar.client.*;

/** Lista znaczników bieżącego świata. */
public final class WayScreen extends Ui {
    private Waypoints.P sure;
    public WayScreen(Screen p) { super(p, "Waypoints"); }
    private static int num(String s, int old) { try { return Integer.parseInt(s.trim()); } catch (NumberFormatException e) { return old; } }
    @Override protected void paint(DrawContext c) {
        float w = 370, h = 214, x = (vw - w) / 2, y = (vh - h) / 2; Draw.framed(x, y, w, h, 10, Theme.LINE, Theme.fade(Theme.BG, .97f)); Draw.icon("flag", x + 14, y + 13, 13, Theme.accent2()); Draw.text(L.t("Znaczniki", "Waypoints"), x + 33, y + 13, 12, Theme.TEXT, Draw.BOLD); iconButton(x + w - 30, y + 10, 19, "x", null, Theme.DIM, this::close); var mc = Bush.mc(); if (mc.world == null) { Draw.center(L.t("Znaczniki dodajesz po wejściu do świata", "Join a world to add waypoints"), x + w / 2, y + 100, 9, Theme.DIM, Draw.BODY); return; }
        button(x + w - 152, y + 11, 116, 17, L.t("Dodaj tu, gdzie stoję", "Add where I stand"), "plus", true, () -> Waypoints.add(L.t("Miejsce ", "Place ") + (Waypoints.here().size() + 1))); List<Waypoints.P> l = Waypoints.here(); float top = y + 38, ih = h - 48; if (l.isEmpty()) { Draw.center(L.t("Brak znaczników w tym świecie", "No waypoints in this world"), x + w / 2, y + 100, 9, Theme.DIM, Draw.BODY); return; }
        clip(x + 14, top, w - 26, ih); float s = scroll("w", x + 14, top, w - 28, ih, l.size() * 24); int i = 0; for (Waypoints.P p : new ArrayList<>(l)) { float q = top - s + i * 24; String id = "w" + i; Draw.round(x + 14, q, w - 30, 21, 6, Theme.CARD); Draw.round(x + 19, q + 5, 11, 11, 3.5f, p.color); click(x + 17, q + 3, 15, 15, () -> { int z = 0; for (int a = 0; a < Theme.SETS.length; a++) if (Theme.SETS[a][0] == p.color) z = a + 1; p.color = Theme.SETS[z % Theme.SETS.length][0]; Config.dirty(); }); field(id + "n", x + 36, q + 2.5f, 104, p.name, L.t("Nazwa", "Name"), 24, v -> { p.name = v.isEmpty() ? "?" : v; Config.dirty(); }, null); field(id + "x", x + 143, q + 2.5f, 41, "" + p.x, "X", 9, v -> { p.x = num(v, p.x); Config.dirty(); }, null); field(id + "y", x + 187, q + 2.5f, 34, "" + p.y, "Y", 5, v -> { p.y = num(v, p.y); Config.dirty(); }, null); field(id + "z", x + 224, q + 2.5f, 41, "" + p.z, "Z", 9, v -> { p.z = num(v, p.z); Config.dirty(); }, null); String d = p.dim.substring(p.dim.indexOf(':') + 1); Draw.text(Draw.cut(d.equals("overworld") ? L.t("Świat", "Overworld") : d.equals("the_nether") ? "Nether" : d.equals("the_end") ? L.t("Kres", "The End") : d, 36, 7.5f, Draw.BODY), x + 270, q + 7, 7.5f, Theme.DIM, Draw.BODY); toggle(id, x + 310, q + 5, p.on, v -> { p.on = v; Config.dirty(); }); iconButton(x + 335, q + 2.5f, 16, sure == p ? "check" : "trash-2", sure == p ? L.t("Kliknij jeszcze raz, aby usunąć", "Click again to delete") : L.t("Usuń", "Delete"), sure == p ? Theme.BAD : Theme.FAINT, () -> { if (sure == p) { l.remove(p); sure = null; Config.dirty(); } else sure = p; }); i++; } unclip();
    }
}
