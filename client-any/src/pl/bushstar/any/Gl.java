package pl.bushstar.any;

import java.nio.*;
import org.lwjgl.opengl.*;

/** Rysowanie przez OpenGL. Przed pracą zapamiętuje stan gry, a po niej oddaje go bez zmian. */
public final class Gl {
    private Gl() {}
    private static int prog, vbo, vao, tex, uS, uT, major = 0, minor; private static boolean core, vaos, samplers; private static FloatBuffer buf; private static final int[] s = new int[40]; private static final boolean[] on = new boolean[8], attr = new boolean[3]; private static final IntBuffer ib = ByteBuffer.allocateDirect(64).order(ByteOrder.nativeOrder()).asIntBuffer();
    private static final int[] CAPS = {0x0BE2, 0x0B71, 0x0B44, 0x0C11, 0x0B90, 0x8DB9, 0x0BC0, 0x0BF2}; // blend, depth, cull, scissor, stencil, srgb, alpha test, logic op
    private static int i(int p) { return GL11.glGetInteger(p); }
    private static void set(int c, boolean v) { if (v) GL11.glEnable(c); else GL11.glDisable(c); }
    private static boolean has(int c) { return c == 0x0BC0 ? !core : c != 0x8DB9 || major >= 3; }

    static int shader(int type, String src) {
        boolean old = major < 3 || major == 3 && minor < 2; // przed OpenGL 3.2 obowiązuje starszy zapis
        if (old) src = type == 0x8B31 ? src.replaceAll("\\bin ", "attribute ").replaceAll("\\bout ", "varying ") : src.replaceAll("\\bin ", "varying ").replace("out vec4 o;", "").replaceAll("\\bo=", "gl_FragColor=").replace("texture(", "texture2D(");
        int q = GL20.glCreateShader(type); GL20.glShaderSource(q, (old ? "#version 120\n" : "#version 150\n") + src); GL20.glCompileShader(q); if (i2(q, true) == 0) throw new IllegalStateException("shader " + major + "." + minor); return q;
    }
    private static int i2(int q, boolean sh) { return sh ? GL20.glGetShaderi(q, 0x8B81) : GL20.glGetProgrami(q, 0x8B82); }
    static int program(String v, String f, String... at) { int a = shader(0x8B31, v), b = shader(0x8B30, f), q = GL20.glCreateProgram(); GL20.glAttachShader(q, a); GL20.glAttachShader(q, b); for (int k = 0; k < at.length; k++) GL20.glBindAttribLocation(q, k, at[k]); GL20.glLinkProgram(q); if (i2(q, false) == 0) throw new IllegalStateException("program"); GL20.glDeleteShader(a); GL20.glDeleteShader(b); return q; }

    private static void init() throws java.io.IOException {
        String v = String.valueOf(GL11.glGetString(0x1F02)); java.util.regex.Matcher m = java.util.regex.Pattern.compile("(\\d+)\\.(\\d+)").matcher(v); if (m.find()) { major = Integer.parseInt(m.group(1)); minor = Integer.parseInt(m.group(2)); } if (major < 2) throw new IllegalStateException("Za stary OpenGL: " + v);
        core = major > 3 || major == 3 && minor >= 2; if (core) core = (i(0x9126) & 1) != 0; vaos = major >= 3; samplers = major > 3 || major == 3 && minor >= 3;
    }
    /** Zapamiętuje stan i przygotowuje płaskie rysowanie na ekranie. */
    static void begin(int w, int h) throws java.io.IOException {
        if (major == 0) init(); while (GL11.glGetError() != 0) { /* błędy gry nie są nasze */ if (++s[39] > 100000) break; }
        s[0] = i(0x8B8D); s[1] = vaos ? i(0x85B5) : 0; s[2] = i(0x8894); s[3] = i(0x84E0); GL13.glActiveTexture(0x84C0); s[4] = i(0x8069); s[5] = samplers ? i(0x8919) : 0; s[6] = i(0x80C9); s[7] = i(0x80C8); s[8] = i(0x80CB); s[9] = i(0x80CA); s[18] = i(0x8009); s[19] = major >= 2 ? i(0x883D) : 0x8006; s[20] = i(0x0B72);
        for (int k = 0; k < CAPS.length; k++) if (has(CAPS[k])) { on[k] = GL11.glIsEnabled(CAPS[k]); GL11.glDisable(CAPS[k]); } box(0x0BA2, 10); box(0x0C10, 14); if (major >= 3) { s[21] = i(0x8CA6); s[22] = i(0x8CAA); GL30.glBindFramebuffer(0x8D40, 0); } bools();
        GL11.glViewport(0, 0, w, h); GL11.glColorMask(true, true, true, true); GL11.glEnable(0x0BE2); GL20.glBlendEquationSeparate(0x8006, 0x8006); GL14.glBlendFuncSeparate(0x0302, 0x0303, 1, 0x0303); if (samplers) GL33.glBindSampler(0, 0);
        if (vbo == 0) make(); if (vaos) GL30.glBindVertexArray(vao); GL15.glBindBuffer(0x8892, vbo); if (!vaos) for (int k = 0; k < 3; k++) attr[k] = false; attribs(); bind();
    }
    private static void bools() { ((Buffer) ib).clear(); mask[0] = mask[1] = mask[2] = mask[3] = true; try { ByteBuffer b = ByteBuffer.allocateDirect(16).order(ByteOrder.nativeOrder()); In.api.bools(0x0C23, b); for (int k = 0; k < 4; k++) mask[k] = b.get(k) != 0; } catch (Throwable t) { Bush.log("Maska koloru", t); } } private static final boolean[] mask = new boolean[4];
    private static void box(int p, int at) { ((Buffer) ib).clear(); In.api.ints(p, ib); for (int k = 0; k < 4; k++) s[at + k] = ib.get(k); }
    private static void bind() { GL13.glActiveTexture(0x84C0); GL11.glBindTexture(0x0DE1, tex); GL20.glUseProgram(prog); GL20.glUniform1i(uT, 0); }
    private static void attribs() { for (int k = 0; k < 3; k++) GL20.glEnableVertexAttribArray(k); GL20.glVertexAttribPointer(0, 2, 0x1406, false, 32, 0L); GL20.glVertexAttribPointer(1, 2, 0x1406, false, 32, 8L); GL20.glVertexAttribPointer(2, 4, 0x1406, false, 32, 16L); }
    private static void make() throws java.io.IOException {
        prog = program("in vec2 P;in vec2 U;in vec4 C;out vec2 u;out vec4 c;uniform vec2 S;void main(){u=U;c=C;gl_Position=vec4(P.x/S.x*2.0-1.0,1.0-P.y/S.y*2.0,0.0,1.0);}", "in vec2 u;in vec4 c;uniform sampler2D T;out vec4 o;void main(){o=texture(T,u)*c;}", "P", "U", "C"); uS = GL20.glGetUniformLocation(prog, "S"); uT = GL20.glGetUniformLocation(prog, "T");
        if (vaos) vao = GL30.glGenVertexArrays(); vbo = GL15.glGenBuffers(); ByteBuffer d = Atlas.load(); int[] ps = {0x0CF5, 0x0CF2, 0x0CF3, 0x0CF4}, old = new int[4]; for (int k = 0; k < 4; k++) { old[k] = i(ps[k]); GL11.glPixelStorei(ps[k], k == 0 ? 4 : 0); } int pbo = major >= 3 ? i(0x88EF) : 0; if (pbo != 0) GL15.glBindBuffer(0x88EC, 0);
        tex = GL11.glGenTextures(); GL11.glBindTexture(0x0DE1, tex); int[] tp = {0x2801, 0x2601, 0x2800, 0x2601, 0x2802, 0x812F, 0x2803, 0x812F}; for (int k = 0; k < 8; k += 2) GL11.glTexParameteri(0x0DE1, tp[k], tp[k + 1]); GL11.glTexImage2D(0x0DE1, 0, 0x8058, Atlas.W, Atlas.H, 0, 0x1908, 0x1401, d); for (int k = 0; k < 4; k++) GL11.glPixelStorei(ps[k], old[k]); if (pbo != 0) GL15.glBindBuffer(0x88EC, pbo);
    }
    public static void draw(float[] v, int n, int w, int h) { if (buf == null || buf.capacity() < n) buf = ByteBuffer.allocateDirect(Math.max(n, 65536) * 8).order(ByteOrder.nativeOrder()).asFloatBuffer(); ((Buffer) buf).clear(); buf.put(v, 0, n); ((Buffer) buf).flip(); GL20.glUniform2f(uS, w, h); GL15.glBufferData(0x8892, buf, 0x88E0); GL11.glDrawArrays(4, 0, n / 8); }
    public static void scissor(int x, int y, int w, int h) { GL11.glEnable(0x0C11); GL11.glScissor(x, y, w, h); }
    public static void noScissor() { GL11.glDisable(0x0C11); }

    // ---- rozmycie ruchu ----
    private static int bp, bt, bw, bh, ut, ua; static boolean fresh = true;
    static void blur(int w, int h, float a) {
        if (bp == 0) { bp = program("in vec2 P;out vec2 u;void main(){u=P*0.5+0.5;gl_Position=vec4(P,0.0,1.0);}", "in vec2 u;uniform sampler2D T;uniform float A;out vec4 o;void main(){o=vec4(texture(T,u).rgb,A);}", "P"); ut = GL20.glGetUniformLocation(bp, "T"); ua = GL20.glGetUniformLocation(bp, "A"); bt = GL11.glGenTextures(); }
        GL11.glBindTexture(0x0DE1, bt); if (bw != w || bh != h) { int pbo = major >= 3 ? i(0x88EF) : 0; if (pbo != 0) GL15.glBindBuffer(0x88EC, 0); GL11.glTexImage2D(0x0DE1, 0, 0x8058, w, h, 0, 0x1908, 0x1401, (ByteBuffer) null); if (pbo != 0) GL15.glBindBuffer(0x88EC, pbo); int[] tp = {0x2801, 0x2601, 0x2800, 0x2601, 0x2802, 0x812F, 0x2803, 0x812F}; for (int k = 0; k < 8; k += 2) GL11.glTexParameteri(0x0DE1, tp[k], tp[k + 1]); bw = w; bh = h; fresh = true; }
        if (!fresh) { GL20.glUseProgram(bp); GL20.glUniform1i(ut, 0); GL20.glUniform1f(ua, a); float[] q = new float[24]; float[][] p = {{-1, -1}, {3, -1}, {-1, 3}}; for (int k = 0; k < 3; k++) { q[k * 8] = p[k][0]; q[k * 8 + 1] = p[k][1]; } if (buf == null) buf = ByteBuffer.allocateDirect(65536 * 8).order(ByteOrder.nativeOrder()).asFloatBuffer(); ((Buffer) buf).clear(); buf.put(q); ((Buffer) buf).flip(); GL15.glBufferData(0x8892, buf, 0x88E0); GL11.glDrawArrays(4, 0, 3); }
        GL11.glCopyTexSubImage2D(0x0DE1, 0, 0, 0, 0, 0, w, h); fresh = false; bind();
    }
    static void end() {
        if (!vaos) for (int k = 0; k < 3; k++) GL20.glDisableVertexAttribArray(k); if (vaos) GL30.glBindVertexArray(s[1]); GL15.glBindBuffer(0x8892, s[2]); GL20.glUseProgram(s[0]); GL14.glBlendFuncSeparate(s[6], s[7], s[8], s[9]); GL20.glBlendEquationSeparate(s[18], s[19]); for (int k = 0; k < CAPS.length; k++) if (has(CAPS[k])) set(CAPS[k], on[k]);
        GL11.glViewport(s[10], s[11], s[12], s[13]); GL11.glScissor(s[14], s[15], s[16], s[17]); GL11.glColorMask(mask[0], mask[1], mask[2], mask[3]); GL11.glBindTexture(0x0DE1, s[4]); if (samplers) GL33.glBindSampler(0, s[5]); GL13.glActiveTexture(s[3]); if (major >= 3) { GL30.glBindFramebuffer(0x8CA9, s[21]); GL30.glBindFramebuffer(0x8CA8, s[22]); }
        for (int k = 0; k < 10; k++) { int e = GL11.glGetError(); if (e == 0) break; Bush.log("OpenGL 0x" + Integer.toHexString(e), null); }
    }
}
