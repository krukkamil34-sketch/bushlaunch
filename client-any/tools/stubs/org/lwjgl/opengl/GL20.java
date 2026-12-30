package org.lwjgl.opengl; import java.nio.*; public class GL20 {
public static void glAttachShader(int program, int shader) {  }
public static void glBindAttribLocation(int program, int index, ByteBuffer name) {  }
public static void glBindAttribLocation(int program, int index, CharSequence name) {  }
public static void glBlendEquationSeparate(int modeRGB, int modeAlpha) {  }
public static void glCompileShader(int shader) {  }
public static int glCreateProgram() { return 0; }
public static int glCreateShader(int type) { return 0; }
public static void glDeleteShader(int shader) {  }
public static void glDisableVertexAttribArray(int index) {  }
public static void glEnableVertexAttribArray(int index) {  }
public static int glGetProgrami(int program, int pname) { return 0; }
public static int glGetShaderi(int shader, int pname) { return 0; }
public static int glGetUniformLocation(int program, ByteBuffer name) { return 0; }
public static int glGetUniformLocation(int program, CharSequence name) { return 0; }
public static void glLinkProgram(int program) {  }
public static void glShaderSource(int shader, CharSequence... strings) {  }
public static void glShaderSource(int shader, CharSequence string) {  }
public static void glUniform1f(int location, float v0) {  }
public static void glUniform1i(int location, int v0) {  }
public static void glUniform2f(int location, float v0, float v1) {  }
public static void glUseProgram(int program) {  }
public static void glVertexAttribPointer(int index, int size, int type, boolean normalized, int stride, ByteBuffer pointer) {  }
public static void glVertexAttribPointer(int index, int size, int type, boolean normalized, int stride, long pointer) {  }
public static void glVertexAttribPointer(int index, int size, int type, boolean normalized, int stride, ShortBuffer pointer) {  }
public static void glVertexAttribPointer(int index, int size, int type, boolean normalized, int stride, IntBuffer pointer) {  }
public static void glVertexAttribPointer(int index, int size, int type, boolean normalized, int stride, FloatBuffer pointer) {  }
}
