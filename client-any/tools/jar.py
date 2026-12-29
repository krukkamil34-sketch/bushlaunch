import zipfile,os,sys
cls,res,o=sys.argv[1:4]
with zipfile.ZipFile(o,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
    def put(n,b): i=zipfile.ZipInfo(n,(2026,12,29,0,0,0)); i.compress_type=8; i.external_attr=0o644<<16; z.writestr(i,b)
    put('META-INF/MANIFEST.MF',b'Manifest-Version: 1.0\r\nPremain-Class: pl.bushstar.any.boot.Boot\r\n\r\n')
    for r in (cls,res):
        for d,_,fs in sorted(os.walk(r)):
            for f in sorted(fs): p=os.path.join(d,f); put(os.path.relpath(p,r).replace(os.sep,'/'),open(p,'rb').read())
    print(len(z.namelist()),'plików',end=', ')
print(os.path.getsize(o)//1024,'KB')
