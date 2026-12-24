import json,time,os
from stable_diffusion_cpp import StableDiffusion
sd=StableDiffusion(model_path='m/x.safetensors',n_threads=4,diffusion_flash_attn=True,vae_tiling=False,verbose=False) if 0 else StableDiffusion(model_path='m/x.safetensors',n_threads=4,diffusion_flash_attn=True,verbose=False)
for n,w,h,p in json.load(open('j.json')):
    if os.path.exists(f'o/{n}.png'):continue
    t=time.time();im=sd.generate_image(prompt=p,negative_prompt='text, logo, watermark, deformed hands, extra fingers, cartoon, 3d render',width=w,height=h,sample_steps=5,cfg_scale=1.0,sample_method='dpm++2m',scheduler='karras',seed=7);im[0].save(f'o/{n}.png');print(n,round(time.time()-t),flush=True)
