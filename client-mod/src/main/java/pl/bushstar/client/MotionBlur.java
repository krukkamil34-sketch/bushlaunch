package pl.bushstar.client;

import java.nio.ByteBuffer;
import org.lwjgl.opengl.*;

/** Miesza bieżącą klatkę świata z poprzednimi. Po sobie przywraca cały stan OpenGL, z którego korzysta gra. */
public final class MotionBlur {
    private MotionBlur() {}
    private static int tex, prog, vao, uTex, uA, tw, th; private static boolean fresh = true; private static long last;
    public static void reset() { fresh = true; }
    private static int shader(int type, String src) { int s = GL20.glCreateShader(type); GL20.glShaderSource(s, src); GL20.glCompileShader(s); if (GL20.glGetShaderi(s, 0x8B81) == 0) throw new IllegalStateException(GL20.glGetShaderInfoLog(s)); return s; }

    public static void frame(float power) {
        var fb = Bush.mc().getFramebuffer(); int w = fb.textureWidth, h = fb.textureHeight; if (w <= 0 || h <= 0) return;
        long n = System.nanoTime(); float dt = Math.min(.25f, (n - last) / 1e9f); last = n; if (dt >= .25f) fresh = true;
        fb.beginWrite(true);
        int p0 = GL11.glGetInteger(0x8B8D), v0 = GL11.glGetInteger(0x85B5), a0 = GL11.glGetInteger(0x84E0); GL13.glActiveTexture(0x84C0); int t0 = GL11.glGetInteger(0x8069);
        boolean blend = GL11.glIsEnabled(0x0BE2), depth = GL11.glIsEnabled(0x0B71), cull = GL11.glIsEnabled(0x0B44), sc = GL11.glIsEnabled(0x0C11); int sr = GL11.glGetInteger(0x80C9), dr = GL11.glGetInteger(0x80C8), sa = GL11.glGetInteger(0x80CB), da = GL11.glGetInteger(0x80CA); boolean mask = GL11.glGetInteger(0x0B72) != 0;
        try {
            if (prog == 0) {
                int v = shader(0x8B31, "#version 150\nout vec2 uv;void main(){vec2 p=vec2(gl_VertexID==1?3.0:-1.0,gl_VertexID==2?3.0:-1.0);uv=p*.5+.5;gl_Position=vec4(p,0.0,1.0);}"), f = shader(0x8B30, "#version 150\nin vec2 uv;uniform sampler2D T;uniform float A;out vec4 o;void main(){o=vec4(texture(T,uv).rgb,A);}");
                int q = GL20.glCreateProgram(); GL20.glAttachShader(q, v); GL20.glAttachShader(q, f); GL20.glLinkProgram(q); if (GL20.glGetProgrami(q, 0x8B82) == 0) throw new IllegalStateException("link"); GL20.glDeleteShader(v); GL20.glDeleteShader(f); uTex = GL20.glGetUniformLocation(q, "T"); uA = GL20.glGetUniformLocation(q, "A"); vao = GL30.glGenVertexArrays(); prog = q;
            }
            if (tex == 0) tex = GL11.glGenTextures(); GL11.glBindTexture(0x0DE1, tex);
            if (tw != w || th != h) { GL11.glTexImage2D(0x0DE1, 0, 0x8058, w, h, 0, 0x1908, 0x1401, (ByteBuffer) null); GL11.glTexParameteri(0x0DE1, 0x2801, 0x2601); GL11.glTexParameteri(0x0DE1, 0x2800, 0x2601); GL11.glTexParameteri(0x0DE1, 0x2802, 0x812F); GL11.glTexParameteri(0x0DE1, 0x2803, 0x812F); tw = w; th = h; fresh = true; }
            if (!fresh) {
                GL11.glDisable(0x0B71); GL11.glDisable(0x0B44); GL11.glDisable(0x0C11); GL11.glDepthMask(false); GL11.glEnable(0x0BE2); GL14.glBlendFuncSeparate(0x0302, 0x0303, 0, 1); GL20.glUseProgram(prog); GL20.glUniform1i(uTex, 0); GL20.glUniform1f(uA, (float) Math.pow(power, dt * 60)); GL30.glBindVertexArray(vao); GL11.glDrawArrays(4, 0, 3);
            }
            GL11.glCopyTexSubImage2D(0x0DE1, 0, 0, 0, 0, 0, w, h); fresh = false;
        } finally {
            GL30.glBindVertexArray(v0); GL20.glUseProgram(p0); GL14.glBlendFuncSeparate(sr, dr, sa, da); on(0x0BE2, blend); on(0x0B71, depth); on(0x0B44, cull); on(0x0C11, sc); GL11.glDepthMask(mask); GL11.glBindTexture(0x0DE1, t0); GL13.glActiveTexture(a0);
        }
    }
    private static void on(int c, boolean v) { if (v) GL11.glEnable(c); else GL11.glDisable(c); }
}
