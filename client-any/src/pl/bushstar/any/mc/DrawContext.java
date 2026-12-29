package pl.bushstar.any.mc;

import java.util.function.Function;
import pl.bushstar.any.*;

/** Zbiera prostokąty i wysyła je do karty graficznej w jak najmniejszej liczbie paczek. */
public final class DrawContext {
    private final MatrixStack m = new MatrixStack(); private float[] v = new float[8 * 6 * 512]; private int n; private int W, H; private float S; private int fw, fh; private final int[] clip = new int[4]; private boolean clipped;
    public void begin(int w, int h, float s, int fw, int fh) { W = w; H = h; S = s; this.fw = fw; this.fh = fh; n = 0; m.clear(); clipped = false; }
    public MatrixStack getMatrices() { return m; } public int getScaledWindowWidth() { return W; } public int getScaledWindowHeight() { return H; }
    private void vert(float x, float y, float u, float w, int c) { v[n++] = x; v[n++] = y; v[n++] = u; v[n++] = w; v[n++] = (c >> 16 & 255) / 255f; v[n++] = (c >> 8 & 255) / 255f; v[n++] = (c & 255) / 255f; v[n++] = (c >>> 24) / 255f; }
    private void quad(float x, float y, float w, float h, float u0, float v0, float u1, float v1, int top, int bottom) {
        if (n + 48 > v.length) v = java.util.Arrays.copyOf(v, v.length * 2);
        float a = Math.round((m.x + x * m.sx) * S), b = Math.round((m.y + y * m.sy) * S), c = Math.round((m.x + (x + w) * m.sx) * S), d = Math.round((m.y + (y + h) * m.sy) * S); if (c <= a || d <= b) return;
        vert(a, b, u0, v0, top); vert(a, d, u0, v1, bottom); vert(c, d, u1, v1, bottom); vert(a, b, u0, v0, top); vert(c, d, u1, v1, bottom); vert(c, b, u1, v0, top);
    }
    public void drawTexture(Function<?, ?> f, Identifier i, int x, int y, float u, float t, int w, int h, int rw, int rh, int tw, int th, int col) {
        float kx = i.w / (float) tw, ky = i.h / (float) th, A = Atlas.W, B = Atlas.H; quad(x, y, w, h, (i.x + u * kx) / A, (i.y + t * ky) / B, (i.x + (u + rw) * kx) / A, (i.y + (t + rh) * ky) / B, col, col);
    }
    public void fillGradient(int a, int b, int c, int d, int top, int bottom) { Identifier i = Draw.tex("ui"); float u = (i.x + 32) / (float) Atlas.W, t = (i.y + 32) / (float) Atlas.H; quad(a, b, c - a, d - b, u, t, u, t, top, bottom); }
    public void enableScissor(int a, int b, int c, int d) { draw(); clipped = true; int x = Math.round(Math.max(0, a) * S), y = Math.round(Math.max(0, b) * S), r = Math.round(c * S), e = Math.round(d * S); Gl.scissor(x, fh - e, Math.max(0, r - x), Math.max(0, e - y)); }
    public void disableScissor() { draw(); if (clipped) Gl.noScissor(); clipped = false; }
    public void draw() { if (n > 0) Gl.draw(v, n, fw, fh); n = 0; }
}
