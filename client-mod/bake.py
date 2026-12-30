# Buduje grafiki klienta: czcionki, ikony, ksztalty i logo (uruchamiane tylko przy zmianie grafik)
import sys,json,io,subprocess,os
from PIL import Image,ImageDraw,ImageFont,ImageFilter
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
here=os.path.dirname(os.path.abspath(__file__)); fonts=here+'/../src/fonts/'; out=here+'/src/main/resources/assets/bushclient/'; icons=sys.argv[1]; logo=sys.argv[2]
def inst(name,w):
    r=[]
    for sub in ('latin','latin-ext'):
        f=TTFont(fonts+f'{name}-{sub}-wght-normal.woff2'); f=instantiateVariableFont(f,{'wght':w}); f.flavor=None; p=f'/tmp/bake/{name}-{sub}-{w}.ttf'; f.save(p); r.append((p,set(f.getBestCmap())))
    return r
CH=[chr(i) for i in range(32,127)]+list('ąćęłńóśźżĄĆĘŁŃÓŚŹŻ°·×–—…„”•©†∞→»«ß€')
def bake(key,name,w,size,W):
    fs=[(ImageFont.truetype(p,size),c) for p,c in inst(name,w)]
    asc,_=fs[0][0].getmetrics(); im=Image.new('L',(W,2048),0); d=ImageDraw.Draw(im); x=y=2; row=0; g={}
    for ch in CH:
        f=next((f for f,c in fs if ord(ch) in c),None)
        if not f: print('brak',ch,name); continue
        b=f.getbbox(ch,anchor='ls'); gw,gh=b[2]-b[0],b[3]-b[1]
        if x+gw+3>W: x=2; y+=row+3; row=0
        if gw>0 and gh>0: d.text((x-b[0],y-b[1]),ch,font=f,fill=255,anchor='ls')
        g[ch]=[x,y,max(gw,0),max(gh,0),b[0],b[1],round(f.getlength(ch),2)]; x+=gw+3; row=max(row,gh)
    H=(y+row+3+63)//64*64; a=im.crop((0,0,W,H)); o=Image.new('RGBA',(W,H),(255,255,255,0)); o.putalpha(a); o.save(out+f'font_{key}.png'); print(key,W,H)
    return dict(size=size,w=W,h=H,g=g)
J=dict(body=bake('body','onest',500,30,512),bold=bake('bold','onest',700,30,512),title=bake('title','unbounded',700,60,1024))
json.dump(J,open(out+'fonts.json','w'),ensure_ascii=False,separators=(',',':'))
names=open(here+'/icons.txt').read().split(); C=64; N=10; R=(len(names)+N-1)//N
at=Image.new('RGBA',(C*N,C*R),(255,255,255,0))
for i,n in enumerate(names):
    s=open(f'{icons}/{n}.svg').read().replace('currentColor','#fff')
    png=subprocess.run(['rsvg-convert','-w','52','-h','52'],input=s.encode(),capture_output=True,check=True).stdout
    m=Image.open(io.BytesIO(png)).convert('RGBA').getchannel('A'); t=Image.new('RGBA',(52,52),(255,255,255,0)); t.putalpha(m); at.paste(t,(i%N*C+6,i//N*C+6))
at.save(out+'icons.png'); json.dump(dict(cell=C,cols=N,w=C*N,h=C*R,names=names),open(out+'icons.json','w'))
K=8; ui=Image.new('L',(128,64),0); b=Image.new('L',(64*K,64*K),0); ImageDraw.Draw(b).ellipse((K,K,63*K-1,63*K-1),fill=255); ui.paste(b.resize((64,64),Image.LANCZOS),(0,0))
g=Image.new('L',(64,64),0); px=g.load()
for y in range(64):
    for x in range(64):
        r=((x-31.5)**2+(y-31.5)**2)**.5/31; px[x,y]=int(255*max(0,1-r)**2)
ui.paste(g,(64,0)); o=Image.new('RGBA',(128,64),(255,255,255,0)); o.putalpha(ui); o.save(out+'ui.png')
l=Image.open(logo).convert('RGBA'); l=l.crop(l.getbbox()); l.thumbnail((256,256),Image.LANCZOS); q=Image.new('RGBA',(256,256),(0,0,0,0)); q.paste(l,((256-l.width)//2,(256-l.height)//2)); q.save(out+'logo.png'); q.resize((128,128),Image.LANCZOS).save(out+'icon.png')
