import sys
from PIL import Image
o=sys.argv[1];F=sys.argv[2:];w,h=300,649
S=Image.new('RGB',(len(F)*w,h),'#fff')
for i,f in enumerate(F):S.paste(Image.open(f's/{f}.png').convert('RGB').resize((w-6,h)),(i*w,0))
S.save(o)
