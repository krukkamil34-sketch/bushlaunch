package pl.bushstar.client;

import java.lang.reflect.*;
import java.util.*;

/** Odczyt pól rekordów gry po kolejności – nazwy tych pól nie są opublikowane w mapowaniach. */
public final class Rec {
    private Rec() {}
    private static final Map<Class<?>, Method[]> A = new HashMap<>(); private static final Map<Class<?>, Constructor<?>> K = new HashMap<>();
    public static Object[] all(Object r) {
        try {
            Method[] a = A.get(r.getClass()); if (a == null) { RecordComponent[] c = r.getClass().getRecordComponents(); a = new Method[c.length]; for (int i = 0; i < c.length; i++) { a[i] = c[i].getAccessor(); a[i].setAccessible(true); } A.put(r.getClass(), a); }
            Object[] v = new Object[a.length]; for (int i = 0; i < a.length; i++) v[i] = a[i].invoke(r); return v;
        } catch (ReflectiveOperationException e) { throw new IllegalStateException(e); }
    }
    static String string(Object r, int i) { return (String) all(r)[i]; }
    static int number(Object r, int i) { return (Integer) all(r)[i]; }
    /** Kopia rekordu ze zmienionym jednym polem. */
    static Object with(Object r, int i, Object v) {
        try {
            Constructor<?> k = K.get(r.getClass()); if (k == null) { k = r.getClass().getDeclaredConstructor(Arrays.stream(r.getClass().getRecordComponents()).map(RecordComponent::getType).toArray(Class[]::new)); k.setAccessible(true); K.put(r.getClass(), k); }
            Object[] a = all(r); a[i] = v; return k.newInstance(a);
        } catch (ReflectiveOperationException e) { throw new IllegalStateException(e); }
    }
}
