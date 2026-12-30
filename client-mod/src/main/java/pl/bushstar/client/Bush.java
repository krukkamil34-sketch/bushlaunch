package pl.bushstar.client;

import java.util.*;
import net.fabricmc.api.ClientModInitializer;
import net.fabricmc.loader.api.FabricLoader;
import net.minecraft.client.MinecraftClient;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.sound.PositionedSoundInstance;
import net.minecraft.sound.SoundEvent;
import net.minecraft.util.Identifier;
import pl.bushstar.client.ui.*;

/** Punkt startowy klienta: uruchomienie, takt gry, klawisze i warstwa HUD. */
public final class Bush implements ClientModInitializer {
    public static final String VERSION = "1.2.0", MC = "1.21.4", UPDATE = System.getProperty("bush.update", "");
    private static final Set<String> logged = new HashSet<>();
    private static final Deque<Runnable> later = new ArrayDeque<>();
    public static boolean ready;
    /** Czasy ostatnich klatek w milisekundach (bufor kołowy). */
    public static final float[] frames = new float[240]; public static int frame; private static long lastFrame;

    public static MinecraftClient mc() { return MinecraftClient.getInstance(); }
    public static boolean mod(String id) { return FabricLoader.getInstance().isModLoaded(id); }
    public static void log(String m, Throwable t) {
        if (!logged.add(m) || logged.size() > 200) return;
        System.err.println("[BushClient] " + m + (t == null ? "" : ": " + t)); if (t != null) t.printStackTrace();
    }

    @Override public void onInitializeClient() {
        try { Mods.init(); Config.load(); ready = true; System.out.println("[BushClient] " + VERSION + " - modulow: " + Mods.ALL.size()); }
        catch (Throwable t) { log("Klient nie wystartowal - gra dziala bez niego", t); }
    }
    public static void later(Runnable r) { later.add(r); }

    private static boolean started;
    public static void tick() {
        if (!ready) return;
        if (!started) { started = true; for (Module m : Mods.ALL) if (m.on) m.guard(m::loaded); }
        for (int n = later.size(); n > 0; n--) later.poll().run();
        for (Module m : Mods.ALL) if (m.active()) m.guard(m::tick);
        Mods.mainMenu.guard(Mods.mainMenu::swap);
        if (mc().player != null && !Config.state.has("hello")) { Config.state.addProperty("hello", true); Config.dirty(); Toast.show("Bush Client", L.t("Prawy Shift otwiera menu klienta", "Right Shift opens the client menu")); }
        Config.autosave();
    }

    /** Klawiatura: action 1 – wciśnięcie, 0 – puszczenie. Kody myszy to 1000 + numer przycisku. */
    public static void key(int key, int action) {
        if (!ready || action > 1 || key < 0) return;
        boolean down = action == 1; Object scr = mc().currentScreen;
        if (scr != null) { if (!down) for (Module m : Mods.ALL) if (m.active() && m.key == key && m == Mods.zoom) m.guard(() -> m.pressed(false)); return; }
        if (down && key == Config.menuKey) { open(); return; }
        for (Module m : Mods.ALL) {
            if (m.key == key && key != 0) m.guard(() -> m.pressed(down));
            if (down && m.active()) for (Setting s : m.settings) if (s instanceof Setting.Key k && k.v == key && k.v != 0) m.guard(k.action);
        }
        if (down) Mods.autoText.guard(() -> Mods.autoText.key(key));
    }
    public static void open() { mc().setScreen(new BushScreen(mc().currentScreen)); }

    public static void click() {
        try { mc().getSoundManager().play(PositionedSoundInstance.master(SoundEvent.of(Identifier.of("minecraft", "ui.button.click")), 1.2f, .22f)); } catch (Throwable t) { log("Dzwiek", t); }
    }
    public static void ping(String sound, float pitch) {
        try { mc().getSoundManager().play(PositionedSoundInstance.master(SoundEvent.of(Identifier.of("minecraft", sound)), pitch, .6f)); } catch (Throwable t) { log("Dzwiek", t); }
    }
    /** Wysyła wiadomość albo komendę, tak jak wpisaną w czacie. */
    public static void say(String s) {
        s = s.trim(); if (s.length() > 250) s = s.substring(0, 250);
        var n = mc().getNetworkHandler(); if (n == null || s.isEmpty()) return;
        if (s.startsWith("/")) n.sendChatCommand(s.substring(1)); else n.sendChatMessage(s);
    }

    public static float frameMs() { return frames[(frame + frames.length - 1) % frames.length]; }
    /** Średnia z najgorszego 1% klatek. */
    public static int low() {
        float[] f = frames.clone(); Arrays.sort(f); int n = Math.max(1, f.length / 100); float s = 0; for (int i = 0; i < n; i++) s += f[f.length - 1 - i];
        return s <= 0 ? 0 : Math.round(1000 * n / s);
    }
    /** Wywoływane raz na klatkę, także w menu. */
    public static void frame() { long n = System.nanoTime(); if (lastFrame != 0) { frames[frame] = Math.min(1000, (n - lastFrame) / 1e6f); frame = (frame + 1) % frames.length; } lastFrame = n; }

    /** Warstwa HUD – po narysowaniu ekranu gry. */
    public static void hud(DrawContext c, float delta) {
        if (!ready) return;
        frame(); var mc = mc(); if (mc.player == null || mc.world == null) return;
        int W = c.getScaledWindowWidth(), H = c.getScaledWindowHeight();
        if (!mc.options.hudHidden && !(mc.currentScreen instanceof Ui)) {
            Mods.waypoints.world(c, W, H, delta); Mods.damage.world(c, W, H, delta);
            if (!(mc.currentScreen instanceof Ui) && !mc.getDebugHud().shouldShowDebugHud()) for (HudModule m : Mods.HUD) if (m.active()) m.render(c, W, H, false);
            if (Mods.zoom.active()) Mods.zoom.guard(() -> Mods.zoom.overlay(c, W, H));
        }
        if (!(mc.currentScreen instanceof Ui)) Toast.render(c, W, H);
    }
}
