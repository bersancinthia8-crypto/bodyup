from PIL import Image;import os
O='/home/user/bodyup/assets/gente/';d='/tmp/claude-0/s/170322497719/scratchpad/ger/o/'
for n in os.listdir(d):
    k=n[:-4]
    if k=='t':continue
    i=Image.open(d+n).convert('RGB');out={'claro':'inicio','inicio':'academia'}.get(k,k)
    i.save(O+out+'.webp',quality=80,method=6)
print(sorted(os.listdir(O)))
