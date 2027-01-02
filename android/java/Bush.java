package net.kdt.pojavlaunch.bush;

import android.content.Context;
import android.util.Log;

import net.kdt.pojavlaunch.Tools;
import net.kdt.pojavlaunch.prefs.LauncherPreferences;
import net.kdt.pojavlaunch.utils.DownloadUtils;
import net.kdt.pojavlaunch.value.MinecraftAccount;

import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Bush Client w grze: ten sam plik co w wersji na Windows, podawany Javie przy starcie. Gdy coś pójdzie źle, gra rusza bez niego. */
public final class Bush {
    public static final String PREF = "bush_client";

    public static void addTo(Context ctx, List<String> args, String id, MinecraftAccount account, File gameDir) {
        try {
            if (!LauncherPreferences.DEFAULT_PREF.getBoolean(PREF, true)) return;
            File dir = new File(Tools.DIR_DATA, "bush"), jar = new File(dir, "bush-any.jar"); dir.mkdirs();
            copy(ctx, jar);
            JSONObject v = null; String base = id;
            for (int i = 0; i < 4; i++) {
                v = new JSONObject(Tools.read(Tools.DIR_HOME_VERSION + "/" + base + "/" + base + ".json"));
                String up = v.optString("inheritsFrom", ""); if (up.isEmpty() || up.equals(base)) break; base = up;
            }
            if (base.matches("1\\.(\\d|1[0-2])(\\..*)?") || !base.matches("[12]\\d?\\..*")) return; // do 1.12.2 gra rysuje inaczej niż na komputerze
            Map<String, String> conf = new LinkedHashMap<>();
            conf.put("version", base); conf.put("dir", gameDir.getAbsolutePath());
            conf.put("lang", Locale.getDefault().getLanguage().equals("pl") ? "pl" : "en");
            conf.put("user", account.username); conf.put("face", ""); conf.put("update", "");
            File map = mappings(v, new File(dir, "nazwy-" + base + ".txt"));
            conf.put("mappings", map == null ? "" : map.getAbsolutePath());
            if (map != null) names(Tools.read(map.getAbsolutePath()), conf);
            File out = new File(dir, "klient.properties"); StringBuilder b = new StringBuilder();
            for (Map.Entry<String, String> e : conf.entrySet()) b.append(e.getKey()).append('=').append(e.getValue().replace("\\", "\\\\").replace('\n', ' ')).append('\n');
            Tools.write(out.getAbsolutePath(), b.toString());
            if (net.kdt.pojavlaunch.BuildConfig.DEBUG) args.add("-Dbush.debug=true");
            args.add("-javaagent:" + jar.getAbsolutePath() + "=" + out.getAbsolutePath());
        } catch (Throwable t) { Log.e("BushClient", "Gra ruszy bez klienta", t); }
    }

    private static void copy(Context ctx, File to) throws Exception {
        File tmp = new File(to.getPath() + ".tmp");
        try (InputStream in = ctx.getAssets().open("components/bush/bush-any.jar"); OutputStream o = new FileOutputStream(tmp)) { byte[] b = new byte[65536]; for (int n; (n = in.read(b)) > 0; ) o.write(b, 0, n); }
        if (!tmp.renameTo(to)) throw new java.io.IOException("Nie zapisano " + to);
    }

    /** Oficjalne nazwy klas od Mojang (od 1.14.4). Pobierane raz na wersję gry. */
    private static File mappings(JSONObject v, File file) {
        try {
            JSONObject d = v.optJSONObject("downloads"), m = d == null ? null : d.optJSONObject("client_mappings"); if (m == null) return null;
            String sha = m.getString("sha1"); if (file.exists() && Tools.compareSHA1(file, sha)) return file;
            DownloadUtils.downloadFile(m.getString("url"), file); return Tools.compareSHA1(file, sha) ? file : null;
        } catch (Exception e) { Log.w("BushClient", "Bez nazw klas", e); return null; }
    }

    private static void names(String t, Map<String, String> conf) {
        find(t, conf, "camera", "net.minecraft.client.Camera", "void setRotation\\(float,float(?:,float)?\\) -> (\\S+)");
        find(t, conf, "turn", "net.minecraft.world.entity.Entity", "void turn\\(double,double\\) -> (\\S+)");
    }
    private static void find(String t, Map<String, String> conf, String key, String cls, String re) {
        int i = t.indexOf("\n" + cls + " -> "); if (i < 0) return;
        String to = t.substring(i + cls.length() + 5, t.indexOf(':', i)).trim();
        Matcher end = Pattern.compile("\\n[^\\s#]").matcher(t); int e = end.find(i + 1) ? end.start() : t.length();
        Matcher m = Pattern.compile(re).matcher(t.substring(i, e)); if (m.find()) conf.put(key, to + "#" + m.group(1));
    }
}
