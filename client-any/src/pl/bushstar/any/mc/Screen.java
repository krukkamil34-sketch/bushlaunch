package pl.bushstar.any.mc;

public abstract class Screen {
    public int width, height;
    protected Screen(Text t) {}
    public abstract void render(DrawContext c, int x, int y, float d);
    public void renderBackground(DrawContext c, int x, int y, float d) {}
    public boolean shouldPause() { return false; } public boolean shouldCloseOnEsc() { return true; }
    public abstract void close(); public void removed() {}
    public abstract boolean mouseClicked(double x, double y, int b); public abstract boolean mouseReleased(double x, double y, int b); public abstract boolean mouseDragged(double x, double y, int b, double dx, double dy); public abstract boolean mouseScrolled(double x, double y, double h, double v);
    public abstract boolean keyPressed(int k, int s, int m); public abstract boolean charTyped(char c, int m);
}
