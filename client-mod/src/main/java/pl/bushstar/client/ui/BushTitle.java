package pl.bushstar.client.ui;

import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.PlayerSkinDrawer;
import net.minecraft.client.gui.screen.Screen;
import net.minecraft.client.gui.screen.multiplayer.MultiplayerScreen;
import net.minecraft.client.gui.screen.option.*;
import net.minecraft.client.gui.screen.world.SelectWorldScreen;
import net.minecraft.client.util.DefaultSkinHelper;
import pl.bushstar.client.*;

/** Menu główne klienta. */
public final class BushTitle extends Ui {
    public BushTitle() { super(null, "Bush Client"); }
    @Override protected float zoom() { return Math.min(width / 480f, height / 270f); }
    @Override public boolean shouldCloseOnEsc() { return false; }
    @Override protected void back() {}
    @Override public void close() {}
    private void go(Screen s) { Bush.mc().setScreen(s); }
    private void item(int i, String label, String icon, boolean main, float x, float y, Runnable r) {
        float a = anim("m" + i, hover(x, y, 168, 24) ? 1 : 0, 16), in = lim(open * 1.6f - i * .1f); Draw.alpha = in; x -= (1 - in) * 14; if (main) { Draw.round(x, y, 168, 24, 7, Theme.mix(Theme.accent(), 0xFFFFFFFF, a * .12f)); } else Draw.framed(x, y, 168, 24, 7, Theme.mix(0xFF35284F, Theme.accent(), a), Theme.fade(Theme.mix(0xFF150D25, Theme.CARD2, a), .92f));
        int col = main ? on(Theme.accent()) : Theme.TEXT; Draw.icon(icon, x + 10 + a * 2, y + 6.5f, 11, main ? col : Theme.mix(Theme.accent(), Theme.accent2(), a)); Draw.text(label, x + 28 + a * 2, y + 7, 10, col, Draw.BOLD); Draw.alpha = open; click(x, y, 168, 24, r);
    }
    @Override protected void paint(DrawContext c) {
        var mc = Bush.mc(); float x = 34, y = vh / 2 - 104; Draw.glow(x + 24, y + 24, 60, Theme.fade(Theme.accent(), .4f)); logo(x, y, 48); Draw.text("BUSH", x + 56, y + 6, 18, Theme.TEXT, Draw.TITLE); Draw.text("CLIENT", x + 56, y + 26, 18, Theme.mix(Theme.accent2(), 0xFFFFFFFF, .25f), Draw.TITLE); y += 62;
        item(0, L.t("Tryb jednoosobowy", "Singleplayer"), "user", true, x, y, () -> go(new SelectWorldScreen(this))); item(1, L.t("Tryb wieloosobowy", "Multiplayer"), "users", false, x, y + 28, () -> go(new MultiplayerScreen(this))); item(2, L.t("Szybka gra", "Quick Play"), "rocket", false, x, y + 56, () -> go(new QuickScreen(this))); item(3, L.t("Menu Bush Client", "Bush Client menu"), "sliders-horizontal", false, x, y + 84, () -> go(new BushScreen(this))); item(4, L.t("Opcje gry", "Game options"), "settings", false, x, y + 112, () -> go(new OptionsScreen(this, mc.options)));
        float bx = x; for (int i = 0; i < 4; i++) { String[] ic = {"shirt", "languages", "puzzle", "power"}, tp = {L.t("Kosmetyki", "Cosmetics"), L.t("Język", "Language"), L.t("Lista modów (Mod Menu)", "Mod list (Mod Menu)"), L.t("Zamknij grę", "Quit game")}; if (i == 2 && !Bush.mod("modmenu")) continue; Draw.framed(bx, y + 142, 24, 22, 7, 0xFF35284F, 0xE0150D25); int n = i; iconButton(bx + 1, y + 142, 22, ic[i], tp[i], i == 3 ? Theme.BAD : Theme.DIM, () -> small(n)); bx += 28; }
        if (!Bush.UPDATE.isEmpty()) { String u = L.t("Dostępny Bush Client ", "Bush Client ") + Bush.UPDATE + L.t(". Zaktualizuje się po zamknięciu gry.", " is available. It updates after you close the game."); float uw = Draw.width(u, 8, Draw.BOLD); Draw.framed(12, 12, uw + 32, 20, 7, Theme.accent(), 0xF0150D25); Draw.icon("rocket", 20, 17, 10, Theme.accent2()); Draw.text(u, 36, 18, 8, Theme.TEXT, Draw.BOLD); }
        String name = mc.getSession().getUsername(); float nw = Draw.width(name, 9, Draw.BOLD); Draw.framed(vw - nw - 46, 12, nw + 34, 20, 7, 0xFF35284F, 0xE0150D25); try { PlayerSkinDrawer.draw(c, mc.player != null ? mc.player.getSkinTextures() : skin(), (int) (vw - nw - 41), 16, 12); } catch (Throwable t) { Draw.icon("user", vw - nw - 41, 16, 12, Theme.DIM); } Draw.text(name, vw - nw - 22, 17.5f, 9, Theme.TEXT, Draw.BOLD);
        Draw.right("Bush Client " + Bush.VERSION, vw - 12, vh - 42, 8, Theme.TEXT, Draw.BOLD); Draw.right("Minecraft " + Bush.MC, vw - 12, vh - 31, 8, Theme.DIM, Draw.BODY); Draw.right("© Mojang AB. " + L.t("Bush Client nie jest produktem Mojang.", "Bush Client is not a Mojang product."), vw - 12, vh - 17, 6.5f, Theme.FAINT, Draw.BODY);
    }
    private net.minecraft.client.util.SkinTextures skin; private volatile Object fetched; private boolean asked;
    private net.minecraft.client.util.SkinTextures skin() { var mc = Bush.mc(); if (skin == null) skin = DefaultSkinHelper.getSkinTextures(mc.getSession().getUuidOrNull()); if (!asked) { asked = true; try { mc.getSkinProvider().fetchSkinTextures(mc.getGameProfile()).thenAccept(o -> fetched = o instanceof java.util.Optional<?> q ? q.orElse(null) : o); } catch (Throwable t) { Bush.log("Skorka w menu", t); } } if (fetched instanceof net.minecraft.client.util.SkinTextures s) { skin = s; fetched = null; } return skin; }
    private void small(int i) {
        var mc = Bush.mc(); if (i == 0) go(new BushScreen(this).tab(2)); if (i == 1) go(new LanguageOptionsScreen(this, mc.options, mc.getLanguageManager())); if (i == 3) mc.scheduleStop();
        if (i == 2) try { go((Screen) Class.forName("com.terraformersmc.modmenu.gui.ModsScreen").getConstructor(Screen.class).newInstance(this)); } catch (ReflectiveOperationException e) { Bush.log("Mod Menu", e); Toast.show("Mod Menu", L.t("Nie udało się otworzyć listy modów", "Could not open the mod list")); }
    }
}
