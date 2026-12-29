package pl.bushstar.any.mc;

import pl.bushstar.any.*;

/** To, co menu klienta musi wiedzieć o grze. */
public final class MinecraftClient {
    private static final MinecraftClient I = new MinecraftClient(); public static MinecraftClient getInstance() { return I; }
    public Object player, world; public Screen currentScreen; public final Object textRenderer = null; public final Mouse mouse = new Mouse(); public final Keyboard keyboard = new Keyboard(); private final Window win = new Window();
    public static final class Mouse { public double x, y; public double getX() { return x; } public double getY() { return y; } }
    public static final class Keyboard { public String getClipboard() { try { String s = In.api.clip(); return s == null ? "" : s; } catch (Throwable t) { Bush.log("Schowek", t); return ""; } } public void setClipboard(String s) { try { In.api.clip(s); } catch (Throwable t) { Bush.log("Schowek", t); } } }
    public static final class Window { public int w = 1, h = 1, sw = 1, sh = 1; public int getWidth() { return w; } public int getHeight() { return h; } }
    public Window getWindow() { return win; }
    public int getCurrentFps() { return Bush.fps(); } public String getGameVersion() { return Bush.MC; }
    public void setScreen(Screen s) {
        Screen was = currentScreen; if (was != null) was.removed(); currentScreen = s; if (s != null) { s.width = win.sw; s.height = win.sh; }
        if (was == null && s != null) In.open(); else if (was != null && s == null) In.close();
    }
}
