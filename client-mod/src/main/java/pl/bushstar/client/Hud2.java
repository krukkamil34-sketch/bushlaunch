package pl.bushstar.client;

import java.util.*;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.PlayerSkinDrawer;
import net.minecraft.client.gui.hud.ClientBossBar;
import net.minecraft.client.network.PlayerListEntry;
import net.minecraft.item.ItemStack;
import net.minecraft.scoreboard.*;
import net.minecraft.scoreboard.number.*;
import net.minecraft.text.Text;
import pl.bushstar.client.Module.Cat;
import pl.bushstar.client.mixin.*;

/** Elementy, które zastępują interfejs gry: tablica wyników, lista graczy, pasek podręczny i paski bossów. */
@SuppressWarnings({"rawtypes", "unchecked"})
public final class Hud2 {
    private Hud2() {}
    private static net.minecraft.client.MinecraftClient mc() { return Bush.mc(); }

    public static final class Board extends HudModule {
        final Setting.Bool nums = bool("nums", "Numery wierszy", "Row numbers", false), title = bool("title", "Tło tytułu", "Title background", true); private ScoreboardObjective now; private long at;
        Board() { super(Cat.UI, "scoreboard", "list-ordered", "Tablica wyników", "Custom Scoreboard", "Własny wygląd, rozmiar i miejsce tablicy z boku ekranu.", "Your own look, size and place for the sidebar.", 2, 1, 4, 0); }
        public void seen(ScoreboardObjective o) { now = o; at = System.currentTimeMillis(); }
        private record Row(Text a, Text b, float w) {}
        protected void draw(DrawContext c, boolean e) {
            List<Row> r = new ArrayList<>(); Text t; float nw = 0;
            if (now != null && System.currentTimeMillis() - at < 250) {
                Scoreboard sb = now.getScoreboard(); NumberFormat nf = now.getNumberFormatOr(StyledNumberFormat.RED); List<ScoreboardEntry> l = new ArrayList<>(); for (Object o : sb.getScoreboardEntries(now)) if (!((ScoreboardEntry) o).hidden()) l.add((ScoreboardEntry) o);
                l.sort(Comparator.comparingInt((ScoreboardEntry x) -> Rec.number(x, 1)).reversed().thenComparing(x -> Rec.string(x, 0), String.CASE_INSENSITIVE_ORDER)); if (l.size() > 15) l = l.subList(0, 15);
                for (ScoreboardEntry x : l) { Text n = Team.decorateName(sb.getScoreHolderTeam(Rec.string(x, 0)), x.name()), v = x.formatted(nf); r.add(new Row(n, v, Draw.gameWidth(n))); } t = now.getDisplayName();
            } else { if (!e) return; t = Text.literal("BUSH CLIENT"); for (String s : new String[]{L.t("Zabójstwa: 12", "Kills: 12"), L.t("Monety: 340", "Coins: 340"), L.t("Mapa: Dolina", "Map: Valley"), L.t("Czas: 04:12", "Time: 04:12")}) { Text q = Text.literal(s); r.add(new Row(q, Text.literal("" + (r.size() + 1)), Draw.gameWidth(q))); } }
            float m = Draw.gameWidth(t); for (Row x : r) { nw = nums.v ? Math.max(nw, Draw.gameWidth(x.b) + 6) : 0; m = Math.max(m, x.w + (nums.v ? Draw.gameWidth(x.b) + 8 : 0)); }
            w = m + 10; h = 15 + r.size() * 10 + 3; box(); if (title.v) Draw.round(0, 0, w, 13, Theme.radius(), Theme.fade(Theme.accent(), .38f)); Draw.game(t, (w - Draw.gameWidth(t)) / 2, 3, 1, color.v); float y = 16; for (Row x : r) { Draw.game(x.a, 5, y, 1, color.v); if (nums.v) Draw.game(x.b, w - 5 - Draw.gameWidth(x.b), y, 1, color.v); y += 10; }
        }
    }

    public static final class Tab extends Module {
        final Setting.Col back = col("back", "Kolor tła", "Background color", 0xB3120B1F), row = col("row", "Kolor wiersza", "Row color", 0x18FFFFFF); final Setting.Bool heads = bool("heads", "Głowy graczy", "Player heads", true), nums = bool("nums", "Ping liczbą", "Ping as a number", true), info = bool("info", "Nagłówek serwera", "Server header", true); final Setting.Num rows = num("rows", "Wierszy w kolumnie", "Rows per column", 20, 8, 30, 1, ""), size = num("size", "Rozmiar", "Size", 100, 60, 140, 5, "%");
        Tab() { super(Cat.UI, "tablist", "table-2", "Lista graczy", "Custom Tablist", "Własna lista graczy pod klawiszem Tab.", "A custom player list on the Tab key."); }
        private static List<String> plain(Text t) { return t == null || t.getString().isBlank() ? List.of() : List.of(t.getString().split("\n")); }
        public void draw(DrawContext c, int W, PlayerListHudAcc hud) {
            Draw.begin(c); var tr = mc().textRenderer; List<PlayerListEntry> l = new ArrayList<>(); for (Object o : mc().player.networkHandler.getListedPlayerListEntries()) l.add((PlayerListEntry) o);
            l.sort(Comparator.comparing((PlayerListEntry x) -> { var t = x.getScoreboardTeam(); return t == null ? "" : t.getName(); }).thenComparing(x -> x.getProfile().getName(), String.CASE_INSENSITIVE_ORDER)); int total = l.size(); if (total > 80) l = l.subList(0, 80);
            float s = size.f() / 100, nw = 60; List<Text> names = new ArrayList<>(); for (PlayerListEntry x : l) { Text n = mc().inGameHud.getPlayerListHud().getPlayerName(x); names.add(n); nw = Math.max(nw, Draw.gameWidth(n)); }
            int per = Math.max(rows.i(), (l.size() + 3) / 4), cols = Math.max(1, (l.size() + per - 1) / per), n = Math.min(per, l.size()); float cw = nw + (heads.v ? 12 : 4) + (nums.v ? 30 : 14), w = cols * (cw + 3) + 9;
            List<Object> top = (List) tr.wrapLines(hud.bush$header() == null ? Text.empty() : hud.bush$header(), 320), bot = (List) tr.wrapLines(hud.bush$footer() == null ? Text.empty() : hud.bush$footer(), 320); if (plain(hud.bush$header()).isEmpty()) top = List.of(); if (plain(hud.bush$footer()).isEmpty()) bot = List.of();
            for (Object o : top) w = Math.max(w, tr.getWidth((net.minecraft.text.OrderedText) o) + 16); for (Object o : bot) w = Math.max(w, tr.getWidth((net.minecraft.text.OrderedText) o) + 16); if (info.v) w = Math.max(w, 150);
            float h = 8 + (info.v ? 15 : 0) + top.size() * 9 + (top.isEmpty() ? 0 : 4) + n * 10 + bot.size() * 9 + (bot.isEmpty() ? 0 : 5); s = Math.min(s, (W - 8) / w);
            var m = c.getMatrices(); m.push(); try {
                m.translate((W - w * s) / 2, 8f, 0f); m.scale(s, s, 1f); Draw.round(0, 0, w, h, 6, back.v); float y = 5;
                if (info.v) { var sv = mc().getCurrentServerEntry(); String a = sv != null ? sv.name : L.t("Świat jednoosobowy", "Singleplayer"); Draw.text(Draw.cut(a, w - 60, 9, Draw.BOLD), 6, y, 9, Theme.TEXT, Draw.BOLD); Draw.right(total + " " + (total == 1 ? L.t("gracz", "player") : L.t("graczy", "players")), w - 6, y + .5f, 8, Theme.DIM, Draw.BODY); y += 15; }
                for (Object o : top) { var t = (net.minecraft.text.OrderedText) o; c.drawText(tr, t, (int) (w - tr.getWidth(t)) / 2, (int) y, -1, true); y += 9; } if (!top.isEmpty()) y += 4;
                for (int i = 0; i < l.size(); i++) {
                    float x = 6 + i / per * (cw + 3), yy = y + i % per * 10; Draw.rect(x, yy, cw, 9, row.v); PlayerListEntry p = l.get(i); if (heads.v) PlayerSkinDrawer.draw(c, p.getSkinTextures(), (int) x + 1, (int) yy, 8); Draw.game(names.get(i), x + (heads.v ? 11 : 2), yy + .5f, 1, -1);
                    int g = p.getLatency(), col = g < 0 ? Theme.FAINT : g < 90 ? Theme.OK : g < 200 ? 0xFFFFC857 : Theme.BAD; if (nums.v) Draw.right(g < 0 ? "–" : "" + g, x + cw - 3, yy + 1, 7.5f, col, Draw.BOLD); else for (int b = 0; b < 4; b++) Draw.rect(x + cw - 11 + b * 2.5f, yy + 6 - b * 1.5f, 1.8f, 2 + b * 1.5f, b < (g < 0 ? 0 : g < 90 ? 4 : g < 150 ? 3 : g < 300 ? 2 : 1) ? col : 0x30FFFFFF);
                }
                y += n * 10 + 4; for (Object o : bot) { var t = (net.minecraft.text.OrderedText) o; c.drawText(tr, t, (int) (w - tr.getWidth(t)) / 2, (int) y, -1, true); y += 9; }
            } finally { m.pop(); }
        }
    }

    public static final class Hotbar extends Module {
        final Setting.Col back = col("back", "Kolor tła", "Background color", 0xA6120B1F), pick = col("pick", "Kolor wybranego pola", "Selected slot color", 0xFF9B4DFF); final Setting.Bool smooth = bool("smooth", "Płynne przesuwanie", "Smooth selection", true), nums = bool("nums", "Numery pól", "Slot numbers", false); final Setting.Num round = num("round", "Zaokrąglenie", "Rounding", 5, 0, 10, 1, ""); private float pos; private long last;
        Hotbar() { super(Cat.UI, "hotbar", "rows-2", "Pasek przedmiotów", "Hotbar Customizer", "Własne kolory i płynne zaznaczenie na pasku przedmiotów.", "Custom colors and smooth selection for the hotbar."); }
        public void draw(DrawContext c, float d) {
            Draw.begin(c); var p = mc().player; int W = c.getScaledWindowWidth(), H = c.getScaledWindowHeight(), x = W / 2 - 91, y = H - 22; var inv = p.getInventory(); long n = System.nanoTime(); float dt = Math.min(.1f, (n - last) / 1e9f); last = n;
            pos = smooth.v ? Theme.ease(pos, inv.selectedSlot, dt, 26) : inv.selectedSlot; Draw.round(x, y, 182, 21, round.f(), back.v); Draw.framed(x + 1 + pos * 20, y + .5f, 20, 20, round.f(), pick.v, Theme.fade(pick.v, .35f));
            for (int i = 0; i < 9; i++) { item(c, (ItemStack) inv.main.get(i), x + 3 + i * 20, y + 3, d); if (nums.v) Draw.text("" + (i + 1), x + 4 + i * 20, y + 2, 5.5f, Theme.fade(Theme.TEXT, .6f), Draw.BODY); }
            ItemStack o = p.getOffHandStack(); if (!o.isEmpty()) { boolean left = ((Enum<?>) p.getMainArm()).ordinal() == 1; int ox = left ? x - 29 : x + 182 + 7; Draw.round(ox, y, 22, 21, round.f(), back.v); item(c, o, ox + 3, y + 3, d); }
        }
        private void item(DrawContext c, ItemStack s, int x, int y, float d) {
            if (s.isEmpty()) return; float b = s.getBobbingAnimationTime() - d; var m = c.getMatrices(); if (b > 0) { float q = 1 + b / 5; m.push(); m.translate(x + 8f, y + 12f, 0f); m.scale(1 / q, (q + 1) / 2, 1f); m.translate(-(x + 8f), -(y + 12f), 0f); }
            c.drawItem(mc().player, s, x, y, 0); if (b > 0) m.pop(); c.drawStackOverlay(mc().textRenderer, s, x, y);
        }
    }

    public static final class Boss extends HudModule {
        final Setting.Num wide = num("wide", "Szerokość paska", "Bar width", 182, 80, 320, 2, ""), thick = num("thick", "Grubość", "Thickness", 5, 2, 12, 1, ""); final Setting.Bool pct = bool("pct", "Procenty", "Percentage", true), own = bool("own", "Kolor bossa", "Boss color", true), hide = bool("hide", "Ukryj paski całkiem", "Hide bars completely", false); final Setting.Col fill = col("fill", "Kolor paska", "Bar color", 0xFF9B4DFF);
        private static final int[] C = {0xFFFF6FB5, 0xFF4CA6FF, 0xFFFF5C5C, 0xFF56D79A, 0xFFFFD257, 0xFF9B4DFF, 0xFFF3EFFC};
        Boss() { super(Cat.UI, "bossbar", "minus", "Paski bossów", "Bossbar Customizer", "Wygląd, rozmiar i miejsce pasków bossów.", "Look, size and place of boss bars.", 1, 0, 0, 32); fill.when(() -> !own.v); box.v = false; }
        protected void draw(DrawContext c, boolean e) {
            if (hide.v && !e) return; List<Object> l = new ArrayList<>(); if (mc().inGameHud != null) l.addAll(((BossBarHudAcc) mc().inGameHud.getBossBarHud()).bush$bars().values()); if (l.isEmpty() && !e) return;
            w = wide.f() + 8; float rh = 13 + thick.f() + 4; int n = Math.max(1, Math.min(5, l.size())); h = n * rh + 2; box();
            for (int i = 0; i < n; i++) { ClientBossBar b = l.isEmpty() ? null : (ClientBossBar) l.get(i); Text t = b == null ? Text.literal(L.t("Smok Endu", "Ender Dragon")) : b.getName(); float v = b == null ? .64f : Math.max(0, Math.min(1, b.getPercent())), y = 2 + i * rh; int col = own.v ? C[b == null ? 5 : ((Enum<?>) b.getColor()).ordinal() % C.length] : fill.v; float tw = Draw.gameWidth(t); Draw.game(t, (w - tw) / 2, y + 1, 1, color.v); Draw.round(4, y + 12, wide.f(), thick.f(), thick.f() / 2, 0x90000000); if (v > 0) Draw.round(4, y + 12, Math.max(thick.f(), wide.f() * v), thick.f(), thick.f() / 2, col); if (pct.v) Draw.right(Math.round(v * 100) + "%", w - 4, y + 2, 8, Theme.fade(color.v, .8f), Draw.BODY); }
        }
    }
}
