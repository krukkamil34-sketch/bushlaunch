"""Nakłada Bush Client na kod Amethyst (LGPL 3.0): python3 android/wpnij.py <folder z Amethyst>. Wersja podstawy jest zapisana w pliku PODSTAWA."""
import glob, json, os, re, shutil, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); SRC = os.path.abspath(sys.argv[1]); M = SRC + '/app_pojavlauncher/src/main/'; J = M + 'java/net/kdt/pojavlaunch/'
def sub(f, *pairs):
    s = open(f, encoding='utf-8').read()
    for a, b in pairs:
        assert a in s, (f, a[:90]); s = s.replace(a, b)
    open(f, 'w', encoding='utf-8').write(s)
# nasze pliki
shutil.copytree(HERE + '/res', M + 'res', dirs_exist_ok=True); os.makedirs(J + 'bush', exist_ok=True)
for f in glob.glob(HERE + '/java/*.java'): shutil.copy(f, J + 'bush/')
os.makedirs(M + 'assets/components/bush', exist_ok=True); shutil.copy(ROOT + '/assets/bush-any.jar', M + 'assets/components/bush/')
# nazwa, numer i podpisy aplikacji
sub(SRC + '/app_pojavlauncher/build.gradle', ('org.angelauramc.amethyst', 'pl.bushstar.bushclient'), ('"Amethyst (Debug)"', '"Bush Client (test)"'), ('"Amethyst"', '"Bush Client"'), ('versionCode 10000000', 'versionCode 1'), ('versionName getVersionName()', 'versionName "1.0.0"'), ('minSdkVersion 21', 'minSdkVersion 23'),
    ('            signingConfig signingConfigs.customRelease\n', ''), ("        multiDexEnabled true //important", "        ndk { abiFilters(*(System.getenv('BUSH_ABI') ?: 'arm64-v8a,armeabi-v7a').split(',')) }\n        multiDexEnabled true //important"))
for f in glob.glob(M + 'res/values*/strings.xml'):
    s = open(f, encoding='utf-8').read(); open(f, 'w', encoding='utf-8').write(re.sub(r'Amethyst|PojavLauncher', 'Bush Client', s))
sub(J + 'Tools.java', ('APP_NAME = "Amethyst"', 'APP_NAME = "Bush Client"'), ('https://wiki.angelauramc.dev', 'https://github.com/krukkamil34-sketch/bushlaunch'), ('games/Amethyst', 'games/BushClient'),
    ('        if (versionInfo.logging != null) {\n            String configFile', '        net.kdt.pojavlaunch.bush.Bush.addTo(activity, javaArgList, versionId, minecraftAccount, gamedir);\n        if (versionInfo.logging != null) {\n            String configFile'))
# kolory, napisy i ikona
sub(M + 'res/values/colors.xml', ('#9649b8', '#9B4DFF'), ('#181818', '#0E0A17'), ('#464646', '#2C2044'), ('#242424', '#171024'), ('#232323', '#171024'), ('#B2B2B2', '#B3A8C9'))
sub(M + 'java/com/kdt/mcgui/MineButton.java', ('R.font.noto_sans_bold', 'R.font.bush'), ('		setBackground(', '		setTextColor(0xFFFFFFFF);\n		setBackground('))
for f in ('mine_button_focused.9.png', 'mine_button_unfocused.9.png', 'ic_pojav_full.webp'): os.remove(M + 'res/drawable/' + f)
from PIL import Image
logo = Image.open(ROOT + '/assets/logo.png').convert('RGBA'); logo = logo.crop(logo.getbbox())
def icon(size, part, back=None, round_=False):
    k = size * part / max(logo.size); l = logo.resize((round(logo.width * k), round(logo.height * k)), Image.LANCZOS); o = Image.new('RGBA', (size, size), back or (0, 0, 0, 0)); o.alpha_composite(l, ((size - l.width) // 2, (size - l.height) // 2))
    if back:
        from PIL import ImageDraw
        m = Image.new('L', (size * 4, size * 4)); ImageDraw.Draw(m).rounded_rectangle((0, 0, size * 4 - 1, size * 4 - 1), size * 2 if round_ else size * .9, fill=255); o.putalpha(m.resize((size, size), Image.LANCZOS))
    return o
icon(320, 1).save(M + 'res/drawable/bush_logo.png'); icon(256, 1).save(M + 'res/drawable/ic_pojav_full.png')
for d, k in (('mdpi', 1), ('hdpi', 1.5), ('xhdpi', 2), ('xxhdpi', 3), ('xxxhdpi', 4)):
    p = M + f'res/mipmap-{d}/'; n = int(48 * k); a = int(108 * k); DARK = (23, 14, 40, 255)
    icon(n, .7, DARK).save(p + 'ic_launcher.webp', lossless=True); icon(n, .64, DARK, True).save(p + 'ic_launcher_round.webp', lossless=True); icon(a, .5).save(p + 'ic_launcher_foreground.webp', lossless=True); Image.new('RGBA', (a, a), DARK).save(p + 'ic_launcher_background.webp', lossless=True)
sub(M + 'res/values/styles.xml', ('<item name="windowNoTitle">true</item>', '<item name="windowNoTitle">true</item>\n        <item name="colorAccent">#B98AFF</item>\n        <item name="android:colorAccent">#B98AFF</item>'))
# tylko logowanie Microsoft
os.remove(J + 'fragments/LocalLoginFragment.java')
s = open(J + 'fragments/SelectAuthFragment.java').read(); s = re.sub(r'.*(mLocalButton|button_local|import static).*\n', '', s); open(J + 'fragments/SelectAuthFragment.java', 'w').write(s)
# tokeny w magazynie kluczy Androida
sub(J + 'value/MinecraftAccount.java', ('        Tools.write(outPath, Tools.GLOBAL_GSON.toJson(this));\n', '''        MinecraftAccount copy = parse(Tools.GLOBAL_GSON.toJson(this));
        try {
            copy.accessToken = net.kdt.pojavlaunch.bush.Vault.seal(accessToken); copy.msaRefreshToken = net.kdt.pojavlaunch.bush.Vault.seal(msaRefreshToken);
        } catch (Exception e) { throw new IOException("Nie udało się zabezpieczyć danych logowania", e); }
        Tools.write(outPath, Tools.GLOBAL_GSON.toJson(copy));
'''), ('            if (acc.accessToken == null) {', '''            try {
                acc.accessToken = net.kdt.pojavlaunch.bush.Vault.open(acc.accessToken); acc.msaRefreshToken = net.kdt.pojavlaunch.bush.Vault.open(acc.msaRefreshToken);
            } catch (Exception e) { Log.w("Konto", "Trzeba zalogować się ponownie", e); return null; }
            if (acc.accessToken == null) {'''))
# ekran główny
s = open(J + 'fragments/MainMenuFragment.java').read(); s = re.sub(r'.*mDiscordButton.*\n', '', s)
s = s.replace('        mEditProfileButton.setOnClickListener', '        view.findViewById(R.id.bush_new_button).setOnClickListener(v -> Tools.swapFragment(requireActivity(), ProfileTypeSelectFragment.class, ProfileTypeSelectFragment.TAG, null));\n        mEditProfileButton.setOnClickListener', 1); open(J + 'fragments/MainMenuFragment.java', 'w').write(s)
sub(M + 'res/values/strings.xml', ('https://discord.gg/5ptqkyZxEy', ''))
sub(M + 'res/xml/pref_main.xml', ('    <SwitchPreference\n', '    <SwitchPreference\n        android:key="bush_client"\n        android:defaultValue="true"\n        android:title="@string/bush_pref"\n        android:summary="@string/bush_pref_text" />\n\n    <SwitchPreference\n'), ('</PreferenceScreen>', '    <Preference android:title="@string/bush_about" android:summary="@string/bush_about_text">\n        <intent android:action="android.intent.action.VIEW" android:data="https://github.com/AngelAuraMC/Amethyst-Android" />\n    </Preference>\n</PreferenceScreen>'))
shutil.copy(SRC + '/LICENSE', M + 'assets/licenses/AMETHYST_LGPL3')
# Java 8 dla starych wersji gry pobiera się tak samo jak nowsze
sub(J + 'NewJREUtil.java', ('''versionInfo.javaVersion.component.equalsIgnoreCase("jre-legacy"))
            return true;''', '''versionInfo.javaVersion.component.equalsIgnoreCase("jre-legacy")) {
            if (MultiRTUtils.getExactJreName(8) == null) tryDownloadRuntime(activity, 8);
            return MultiRTUtils.getExactJreName(8) != null;
        }'''), ('                    tryDownloadRuntime(activity, gameRequiredVersion);', '                    tryDownloadRuntime(activity, gameRequiredVersion <= 8 ? 8 : gameRequiredVersion <= 17 ? 17 : gameRequiredVersion <= 21 ? 21 : Math.max(25, gameRequiredVersion));'))
# Mojang dopisuje do numeru JNA „-mojang”, a wersja dla Androida ma zwykły numer
sub(J + 'tasks/MinecraftDownloader.java', ('Tools.artifactToPath(dependentLibrary)) + ".aar";', 'Tools.artifactToPath(dependentLibrary)).replace("-mojang", "") + ".aar";'))
json.dump({'profiles': {'(Default)': {'name': 'Bush Client', 'lastVersionId': '1.21.4'}}, 'selectedProfile': '(Default)'}, open(M + 'assets/launcher_profiles.json', 'w'), indent=2)
# przyciski dotykowe: menu klienta, zoom i Freelook
d = json.load(open(M + 'assets/default.json')); base = next(b for b in d['mControlDataList'] if b['name'] == 'Pause')
def button(name, key, n, menu, slide): return {**base, 'name': name, 'keycodes': [key, 0, 0, 0], 'width': 80, 'height': 39.2, 'displayInGame': True, 'displayInMenu': menu, 'passThruEnabled': slide, 'bgColor': (0xB39B4DFF - (1 << 32)) if name == 'Bush' else base['bgColor'], 'dynamicX': '(px(104) / 100.0 * ${preferred_scale}) + %d * (${width} + ${margin})' % n, 'dynamicY': '(px(39.2) / 100.0 * ${preferred_scale}) + ${margin} * 2'}
for b in d['mControlDataList']:
    if b['keycodes'][0] in (-3, -6, 341): b['displayInMenu'] = False  # lewy i środkowy przycisk oraz Ctrl zasłaniałyby menu, a dotyk i tak klika
d['mControlDataList'] += [button('Bush', 344, 0, False, False), button('Zoom', 67, 1, False, True), button('Freelook', 342, 2, False, True)]
PL = {'Jump': 'Skok', 'Off Hand': 'Druga\nręka', 'Crouch': 'Kucaj', 'Right Click': 'Prawy', 'Left Click': 'Lewy', 'Middle Click': 'Kółko', 'Inv.': 'Ekw.', 'Sprint': 'Sprint', 'Hide GUI': 'Ukryj', 'Pause': 'Pauza', 'Inventory': 'Ekwipunek', 'Exit Menu': 'Zamknij', 'More': 'Więcej', 'Third Person': 'Widok', 'Debug Menu': 'F3', 'Offhand': 'Druga\nręka', 'Mouse Toggle': 'Mysz', 'Chat': 'Czat', 'Keyboard': 'Klawiatura', 'HUD Toggle': 'F1', 'Drop Item': 'Wyrzuć', 'Player List': 'Gracze'}
for b in d['mControlDataList'] + [x for w in d['mDrawerDataList'] for x in w['buttonProperties'] + [w['properties']]]: b['name'] = PL.get(b['name'].replace('\n', ' '), b['name'])
# lewy górny róg zostaje na licznik FPS i współrzędne klienta, a przyciski w menu stoją przy samej krawędzi
for w in d['mDrawerDataList']:
    for b in [w['properties']] + w['buttonProperties']: b['dynamicX'] = b['dynamicX'] if 'px(96' in b['dynamicX'] else '(px(104) / 100.0 * ${preferred_scale})'
for i, b in enumerate([b for b in d['mControlDataList'] if b['keycodes'][0] in (-4, 340) and b['displayInMenu']]):
    if b['displayInGame']: b['displayInMenu'] = False; b = dict(b, displayInGame=False, displayInMenu=True); d['mControlDataList'].append(b)
    b.update(width=70, height=44, dynamicX='${screen_width} - ${width}', dynamicY='${screen_height} - ${height} * %d' % (i * 1.5 + 1 if i == 0 else 3))
json.dump(d, open(M + 'assets/default.json', 'w'), indent=1)
print('Bush Client wpięty w', SRC)
