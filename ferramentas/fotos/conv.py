# Converte as fotos geradas para assets/gente: python3 conv.py <pasta-png> <pasta-saida>
import sys,os
from PIL import Image,ImageFilter,ImageOps
d,O=sys.argv[1],sys.argv[2]
for n in sorted(os.listdir(d)):
    k=n[:-4]
    if k in('t','inicio','coach'):continue
    y,b,r=Image.open(f'{d}/{n}').convert('RGB').convert('YCbCr').split()
    f=lambda c:c.filter(ImageFilter.MedianFilter(9)).filter(ImageFilter.GaussianBlur(3))
    i=Image.merge('YCbCr',(y,f(b),f(r))).convert('RGB')
    if k=='natacao':i=ImageOps.fit(i,(640,480),centering=(.5,.55))
    i.save(f"{O}/{'inicio' if k=='claro' else k}.webp",quality=80,method=6)
