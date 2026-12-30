package org.lwjgl.opengl; import java.nio.*; public class GL11 {
public static void glBindTexture(int target, int texture) {  }
public static void glColorMask(boolean red, boolean green, boolean blue, boolean alpha) {  }
public static void glCopyTexSubImage2D(int target, int level, int xoffset, int yoffset, int x, int y, int width, int height) {  }
public static void glDisable(int target) {  }
public static void glDrawArrays(int mode, int first, int count) {  }
public static void glEnable(int target) {  }
public static void glGenTextures(IntBuffer textures) {  }
public static int glGenTextures() { return 0; }
public static boolean glGetBoolean(int pname) { return false; }
public static void glGetBooleanv(int pname, ByteBuffer params) {  }
public static int glGetError() { return 0; }
public static int glGetInteger(int pname) { return 0; }
public static void glGetIntegerv(int pname, IntBuffer params) {  }
public static String glGetString(int name) { return null; }
public static boolean glIsEnabled(int cap) { return false; }
public static void glPixelStorei(int pname, int param) {  }
public static void glScissor(int x, int y, int width, int height) {  }
public static void glTexImage2D(int target, int level, int internalformat, int width, int height, int border, int format, int type, ByteBuffer pixels) {  }
public static void glTexImage2D(int target, int level, int internalformat, int width, int height, int border, int format, int type, long pixels) {  }
public static void glTexImage2D(int target, int level, int internalformat, int width, int height, int border, int format, int type, ShortBuffer pixels) {  }
public static void glTexImage2D(int target, int level, int internalformat, int width, int height, int border, int format, int type, IntBuffer pixels) {  }
public static void glTexImage2D(int target, int level, int internalformat, int width, int height, int border, int format, int type, FloatBuffer pixels) {  }
public static void glTexImage2D(int target, int level, int internalformat, int width, int height, int border, int format, int type, DoubleBuffer pixels) {  }
public static void glTexParameteri(int target, int pname, int param) {  }
public static void glViewport(int x, int y, int w, int h) {  }
public static void glGetInteger(int p, java.nio.IntBuffer b) {} public static void glGetBoolean(int p, java.nio.ByteBuffer b) {}
}
