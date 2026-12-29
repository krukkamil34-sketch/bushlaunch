package org.lwjgl.opengl; import java.nio.*; public class GL15 {
public static void glBindBuffer(int target, int buffer) {  }
public static void glBufferData(int target, long size, int usage) {  }
public static void glBufferData(int target, ByteBuffer data, int usage) {  }
public static void glBufferData(int target, ShortBuffer data, int usage) {  }
public static void glBufferData(int target, IntBuffer data, int usage) {  }
public static void glBufferData(int target, LongBuffer data, int usage) {  }
public static void glBufferData(int target, FloatBuffer data, int usage) {  }
public static void glBufferData(int target, DoubleBuffer data, int usage) {  }
public static void glGenBuffers(IntBuffer buffers) {  }
public static int glGenBuffers() { return 0; }
}
