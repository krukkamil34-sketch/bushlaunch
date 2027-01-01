package net.kdt.pojavlaunch.bush;

import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;

import java.nio.charset.StandardCharsets;
import java.security.KeyStore;

import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/** Tokeny logowania szyfrujemy kluczem z magazynu kluczy Androida. Klucz nigdy nie opuszcza telefonu. */
public final class Vault {
    private static final String NAME = "bush-client-konta", MARK = "bush1:";

    private static synchronized SecretKey key() throws Exception {
        KeyStore s = KeyStore.getInstance("AndroidKeyStore"); s.load(null);
        if (s.containsAlias(NAME)) return (SecretKey) s.getKey(NAME, null);
        KeyGenerator g = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
        g.init(new KeyGenParameterSpec.Builder(NAME, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).build());
        return g.generateKey();
    }
    public static boolean sealed(String s) { return s != null && s.startsWith(MARK); }
    /** „0” oznacza brak tokenu i zostaje bez zmian. */
    public static String seal(String s) throws Exception {
        if (s == null || s.equals("0") || sealed(s)) return s;
        Cipher c = Cipher.getInstance("AES/GCM/NoPadding"); c.init(Cipher.ENCRYPT_MODE, key());
        byte[] iv = c.getIV(), d = c.doFinal(s.getBytes(StandardCharsets.UTF_8)), all = new byte[1 + iv.length + d.length];
        all[0] = (byte) iv.length; System.arraycopy(iv, 0, all, 1, iv.length); System.arraycopy(d, 0, all, 1 + iv.length, d.length);
        return MARK + Base64.encodeToString(all, Base64.NO_WRAP);
    }
    public static String open(String s) throws Exception {
        if (!sealed(s)) return s;
        byte[] a = Base64.decode(s.substring(MARK.length()), Base64.NO_WRAP);
        Cipher c = Cipher.getInstance("AES/GCM/NoPadding"); c.init(Cipher.DECRYPT_MODE, key(), new GCMParameterSpec(128, a, 1, a[0]));
        return new String(c.doFinal(a, 1 + a[0], a.length - 1 - a[0]), StandardCharsets.UTF_8);
    }
}
