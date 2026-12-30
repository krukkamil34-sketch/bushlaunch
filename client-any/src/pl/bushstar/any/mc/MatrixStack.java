package pl.bushstar.any.mc;

import java.util.*;

/** Przesunięcie i skala – więcej interfejs nie potrzebuje. */
public final class MatrixStack {
    private final ArrayDeque<float[]> q = new ArrayDeque<>(); float x, y, sx = 1, sy = 1;
    public void push() { q.push(new float[]{x, y, sx, sy}); }
    public void pop() { float[] v = q.pop(); x = v[0]; y = v[1]; sx = v[2]; sy = v[3]; }
    public void translate(float a, float b, float c) { x += a * sx; y += b * sy; }
    public void scale(float a, float b, float c) { sx *= a; sy *= b; }
    public void loadIdentity() { x = y = 0; sx = sy = 1; }
    void clear() { q.clear(); loadIdentity(); }
}
