#!/usr/bin/env python3
# Składa kod klienta uniwersalnego: wspólne pliki z client-mod (po zamianie nazw) + pliki z client-any/src, oraz pakuje grafiki do jednej tekstury.
import re,os,sys,json,zlib,glob,shutil
from PIL import Image
H=os.path.dirname(os.path.abspath(__file__)); M=H+'/../client-mod/src/main/java/pl/bushstar/client/'; R=H+'/../client-mod/src/main/resources/assets/bushclient/'; out=sys.argv[1]; res=sys.argv[2]
shutil.rmtree(out,ignore_errors=True); shutil.copytree(H+'/src',out); os.makedirs(res+'/assets/bushany',exist_ok=True); A=out+'/pl/bushstar/any/'
def conv(s):
    s=re.sub(r'import net\.(minecraft|fabricmc)\.[\w.]*(\*|\w+);\n','',s); s=re.sub(r'net\.minecraft\.(?:[a-z]\w*\.)+([A-Z]\w*)',r'pl.bushstar.any.mc.\1',s); s=s.replace('pl.bushstar.client','pl.bushstar.any').replace('/assets/bushclient/','/assets/bushany/')
    return re.sub(r'(package [\w.]+;\n)',r'\1import pl.bushstar.any.mc.*;\n',s,count=1)
def rep(s,*r):
    for a,b in r:
        if a not in s: raise SystemExit('brak: '+a[:90])
        s=s.replace(a,b)
    return s
src=lambda f:open(M+f).read()
def put(f,s): open(A+f,'w').write(s)
s=conv(src('L.java')); i=s.index('        long now ='); j=s.index('        return pl;'); put('L.java',rep(s[:i]+'        pl = game.startsWith("pl") || game.startsWith("szl");\n'+s[j:],('private static long checked;','static String game = "pl";')))
for f in ('Setting','Theme','Toast'): put(f+'.java',conv(src(f+'.java')))
put('Theme.java',rep(open(A+'Theme.java').read(),('return Mods.theme.font.v == 1;','return false;')))
put('Module.java',rep(conv(src('Module.java')),('public String error;','public String error; public String need = "";\n    /** Czy ta wersja gry daje dane potrzebne modułowi. */\n    public boolean can() { return need.isEmpty() || Game.can(need); }'),('return on && error == null;','return on && error == null && can();')))
put('HudModule.java',conv(src('HudModule.java')))
s=conv(src('Config.java')); put('Config.java',rep(s,('FabricLoader.getInstance().getConfigDir().resolve("bushclient")','Bush.dir.resolve("config").resolve("bushclient-uni")'),('Files.createDirectories(dir.resolve("capes"));',''),('state.add("waypoints", Waypoints.save());','')))
s=conv(src('Draw.java')); i=s.index('    /** Tekstura z pliku klienta'); j=s.index('    private static int q(float v)'); s=s[:i]+'    public static Identifier tex(String name) { return Atlas.get(name); }\n    public static boolean has(char ch) { return font(BODY).g.containsKey(ch) && font(BOLD).g.containsKey(ch); }\n\n'+s[j:]
s=re.sub(r'    private static final Map<String, Identifier> TEX = .*\n','',s)
i=s.index('        if (!own(s, f)) {'); j=s.index('        Font o = font(f); float q = size / o.size, pen'); s=s[:i]+'        if (!own(s, f)) s = TextRenderer.clean(s);\n'+s[j:]
s=rep(s,('if (!own(s, f)) return Bush.mc().textRenderer.getWidth(s) * size / 9.5f;','if (!own(s, f)) s = TextRenderer.clean(s);'))
i=s.index('    /** Tekst gry z zachowaniem'); j=s.index('    public static void clip('); s=s[:i]+s[j:]; put('Draw.java',s)
s=src('Mods.java'); body=open(A+'Mods.java').read()
def cut(a,b): i=s.index(a); return s[i:s.index(b,i)]
key=cut('    public static String key(int k) {','    private static String f(String p'); cr=cut('    public static final class Cross extends Module','    public static final Cross cross'); wa=cut('    public static final class Watch extends','    public static final Watch watch'); sw=cut('    public static final class Switcher extends','    public static final Switcher switcher')
i=cr.index('        public void draw(DrawContext c) {'); cr=cr[:i]+'        public void draw(DrawContext c) { Draw.begin(c); paint(c.getScaledWindowWidth() / 2f, c.getScaledWindowHeight() / 2f, false); }\n    }\n'
cr=rep(cr,('Zastępuje celownik gry własnym.','Rysuje własny celownik na celowniku gry.'),("Replaces the game's crosshair.","Draws your own crosshair on top of the game's."),(', target = col("target", "Kolor na celu", "Color on target", 0xFFFF5C7A)',''),(', hit = bool("hit", "Zmień kolor na celu", "Change color on target", true), cool = bool("cool", "Pasek ładowania ataku", "Attack cooldown bar", true)',''),('int c = on && hit.v ? target.v : color.v;','int c = color.v;'))
put('Mods.java',rep(body,('    //KEYNAMES\n',key),('    //CROSS\n',cr),('    //WATCH\n',wa),('    //SWITCHER\n',sw.replace('.tab(4)','.tab(3)'))))
put('ui/Scene.java',conv(src('ui/Scene.java'))); put('ui/Loading.java',conv(src('ui/Loading.java'))); put('ui/HudEditor.java',rep(conv(src('ui/HudEditor.java')),('for (HudModule m : Mods.HUD) { float q = y + 26 - s + i * 20;','for (HudModule m : Mods.HUD) { if (!m.can()) continue; float q = y + 26 - s + i * 20;')))
s=conv(src('ui/Ui.java')); put('ui/Ui.java',rep(s,('if (Bush.mc().world == null) Bush.frame();','')))
s=conv(src('ui/BushScreen.java')); s=rep(s,(' {"Kosmetyki", "Cosmetics", "shirt"},',''),('case 2 -> cosmetics(c, x, y, w); case 3 -> settings(x, y, w); case 4 -> profiles(x, y, w); case 5 -> performance(x, y, w); case 6 -> keys(x, y, w);','case 2 -> settings(x, y, w); case 3 -> profiles(x, y, w); case 4 -> performance(x, y, w); case 5 -> keys(x, y, w);'),(' capes = null;',''),(', capes;',';'),('"  ·  Fabric"','L.t("  ·  edycja na każdą wersję", "  ·  edition for every version")'))
i=s.index('    // ---- kosmetyki ----'); j=s.index('    // ---- ustawienia ----'); s=s[:i]+s[j:]
i=s.index('        Draw.text(L.t("Optymalizator"'); j=s.index('        List<Module> l = new ArrayList<>(); for (Module m : Mods.ALL) if (m.cat == Module.Cat.PERF'); s=s[:i]+s[j:]; s=rep(s,(' && m != Mods.optimizer',''),
 ('String sub = m.error != null','boolean can = m.can(); String sub = !can ? L.t("Niedostępny w tej wersji gry", "Not available in this version") : m.error != null'),('toggle(m.id, a + cw - 26, b + 13, m.active(), m::set);','if (can) toggle(m.id, a + cw - 26, b + 13, m.active(), m::set); else Draw.icon("eye-off", a + cw - 21, b + 13, 11, Theme.FAINT);'),
 ('toggle("big", x + w - 46, y + 1.5f, m.active(), m::set);','if (m.can()) toggle("big", x + w - 46, y + 1.5f, m.active(), m::set);'),('if (m.error != null) { Draw.text(Draw.cut(L.t("Błąd: "','if (!m.can()) { Draw.text(L.t("Minecraft " + Bush.MC + " nie udostępnia danych, których potrzebuje ten moduł.", "Minecraft " + Bush.MC + " does not expose the data this module needs."), x, q, 7.5f, 0xFFFFC857, Draw.BODY); q += 11; } if (m.error != null) { Draw.text(Draw.cut(L.t("Błąd: "'),('toggle("p" + m.id, bx + c2 - 26, by + 5, m.active(), m::set);','if (m.can()) toggle("p" + m.id, bx + c2 - 26, by + 5, m.active(), m::set);')); put('ui/BushScreen.java',s)
# grafiki
names=['ui','icons','font_body','font_bold','font_title','logo']; im={n:Image.open(R+n+'.png').convert('RGBA') for n in names}; W=1024; at={}; x=y=row=0
for n in sorted(names,key=lambda n:-im[n].height):
    a=im[n]
    if x+a.width>W: x=0; y+=row+4; row=0
    at[n]=[x,y,a.width,a.height]; x+=a.width+4; row=max(row,a.height)
Hh=(y+row+3)//4*4; o=Image.new('RGBA',(W,Hh),(255,255,255,0))
for n in names: o.paste(im[n],(at[n][0],at[n][1]))
open(res+'/assets/bushany/atlas.bin','wb').write(zlib.compress(o.tobytes(),9)); json.dump(dict(w=W,h=Hh,at=at),open(res+'/assets/bushany/atlas.json','w'))
for f in ('fonts.json','icons.json'): shutil.copy(R+f,res+'/assets/bushany/')
print('kod i tekstura',W,Hh)
