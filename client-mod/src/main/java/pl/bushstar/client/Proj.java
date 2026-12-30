package pl.bushstar.client;

/** Rzutowanie punktu świata na ekran – potrzebne do znaczników i liczb obrażeń. */
public final class Proj {
    private Proj() {}
    public static float fov = 70;
    /** Zwraca {x, y, odległość} albo null, gdy punkt jest za kamerą. */
    public static float[] point(double x, double y, double z, double cx, double cy, double cz, float yaw, float pitch, int W, int H) {
        double a = Math.toRadians(yaw), b = Math.toRadians(pitch), dx = x - cx, dy = y - cy, dz = z - cz;
        double fx = -Math.sin(a) * Math.cos(b), fy = -Math.sin(b), fz = Math.cos(a) * Math.cos(b), rx = -Math.cos(a), rz = -Math.sin(a);
        double ux = -rz * fy, uy = rz * fx - rx * fz, uz = rx * fy; // prawo × przód
        double f = dx * fx + dy * fy + dz * fz; if (f < .1) return null;
        double t = Math.tan(Math.toRadians(fov) / 2), r = (dx * rx + dz * rz) / f / t, u = (dx * ux + dy * uy + dz * uz) / f / t;
        return new float[]{(float) (W / 2.0 + r * H / 2.0), (float) (H / 2.0 - u * H / 2.0), (float) Math.sqrt(dx * dx + dy * dy + dz * dz)};
    }
    public static float[] point(double x, double y, double z, int W, int H) {
        var cam = Bush.mc().gameRenderer.getCamera(); var p = cam.getPos();
        return point(x, y, z, p.x, p.y, p.z, cam.getYaw(), cam.getPitch(), W, H);
    }
}
