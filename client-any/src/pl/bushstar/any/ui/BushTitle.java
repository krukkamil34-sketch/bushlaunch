package pl.bushstar.any.ui;

import pl.bushstar.any.*;
import pl.bushstar.any.mc.*;

/** Menu główne klienta na każdej wersji gry. Przyciski otwierają prawdziwe ekrany Minecrafta. */
public final class BushTitle extends Ui {
    public BushTitle() { super(null, "Bush Client"); }
    @Override protected float zoom() { return Math.min(width / 480f, height / 270f); }
    @Override public boolean shouldCloseOnEsc() { return false; }
    @Override protected void back() {}
    @Override public void close() {}
    private void item(int i, String label, String icon, boolean main, float x, float y, Runnable r) {
        float a = anim("m" + i, hover(x, y, 168, 24) ? 1 : 0, 16), in = lim(open * 1.6f - i * .1f); Draw.alpha = in; x -= (1 - in) * 14; if (main) { Draw.round(x, y, 168, 24, 7, Theme.mix(Theme.accent(), 0xFFFFFFFF, a * .12f)); } else Draw.framed(x, y, 168, 24, 7, Theme.mix(0xFF35284F, Theme.accent(), a), Theme.fade(Theme.mix(0xFF150D25, Theme.CARD2, a), .92f));
        int col = main ? on(Theme.accent()) : Theme.TEXT; Draw.icon(icon, x + 10 + a * 2, y + 6.5f, 11, main ? col : Theme.mix(Theme.accent(), Theme.accent2(), a)); Draw.text(label, x + 28 + a * 2, y + 7, 10, col, Draw.BOLD); Draw.alpha = open; click(x, y, 168, 24, r);
    }
    @Override protected void paint(DrawContext c) {
        float x = 34, y = vh / 2 - 104; Draw.glow(x + 24, y + 24, 60, Theme.fade(Theme.accent(), .4f)); logo(x, y, 48); Draw.text("BUSH", x + 56, y + 6, 18, Theme.TEXT, Draw.TITLE); Draw.text("CLIENT", x + 56, y + 26, 18, Theme.mix(Theme.accent2(), 0xFFFFFFFF, .25f), Draw.TITLE); y += 62;
        String[][] all = {{"single", "Tryb jednoosobowy", "Singleplayer", "user"}, {"multi", "Tryb wieloosobowy", "Multiplayer", "users"}, {"realms", "Realms", "Realms", "globe"}, {"", "Menu Bush Client", "Bush Client menu", "sliders-horizontal"}, {"options", "Opcje gry", "Game options", "settings"}}; int i = 0;
        for (String[] a : all) { if (!a[0].isEmpty() && !Title.has(a[0])) continue; item(i, L.t(a[1], a[2]), a[3], i == 0, x, y + i * 28, () -> { if (a[0].isEmpty()) Bush.mc().setScreen(new BushScreen(this)); else Title.press(a[0]); }); i++; }
        float bx = x, by = y + i * 28 + 2; String[][] small = {{"lang", "languages", "Język", "Language"}, {"mods", "puzzle", "Lista modów", "Mod list"}, {"quit", "power", "Zamknij grę", "Quit game"}}; for (String[] a : small) { if (!Title.has(a[0])) continue; Draw.framed(bx, by, 24, 22, 7, 0xFF35284F, 0xE0150D25); iconButton(bx + 1, by, 22, a[1], L.t(a[2], a[3]), a[0].equals("quit") ? Theme.BAD : Theme.DIM, () -> Title.press(a[0])); bx += 28; }
        String name = Bush.USER; if (!name.isEmpty()) { float nw = Draw.width(name, 9, Draw.BOLD), fx = vw - nw - 41; Draw.framed(vw - nw - 46, 12, nw + 34, 20, 7, 0xFF35284F, 0xE0150D25); if (Bush.FACE.length() == 384) { for (int k = 0; k < 64; k++) Draw.rect(fx + k % 8 * 1.5f, 16 + k / 8 * 1.5f, 1.5f, 1.5f, 0xFF000000 | Integer.parseInt(Bush.FACE.substring(k * 6, k * 6 + 6), 16)); } else Draw.icon("user", fx, 16, 12, Theme.DIM); Draw.text(name, vw - nw - 22, 17.5f, 9, Theme.TEXT, Draw.BOLD); }
        if (!Bush.UPDATE.isEmpty()) { String u = L.t("Dostępny Bush Client ", "Bush Client ") + Bush.UPDATE + L.t(". Zaktualizuje się po zamknięciu gry.", " is available. It updates after you close the game."); float uw = Draw.width(u, 8, Draw.BOLD); Draw.framed(12, 12, uw + 32, 20, 7, Theme.accent(), 0xF0150D25); Draw.icon("rocket", 20, 17, 10, Theme.accent2()); Draw.text(u, 36, 18, 8, Theme.TEXT, Draw.BOLD); }
        Draw.right("Bush Client " + Bush.VERSION, vw - 12, vh - 42, 8, Theme.TEXT, Draw.BOLD); Draw.right("Minecraft " + Bush.MC, vw - 12, vh - 31, 8, Theme.DIM, Draw.BODY); Draw.right("© Mojang AB. " + L.t("Bush Client nie jest produktem Mojang.", "Bush Client is not a Mojang product."), vw - 12, vh - 17, 6.5f, Theme.FAINT, Draw.BODY);
    }
}
