"""Gives the walls light behind the pieces that were fixed before: the cats' steps, the study books and the towel.
The bake has black marks there. Run it one time after a new bake, not again on maps that are already filled:
  node tools/find-wall-light.mjs http://localhost:8080/ mask.json
  python tools/fill-wall-light.py mask.json
"""
import json,sys,numpy as np
from PIL import Image
root=old=sys.argv[2] if len(sys.argv)>2 else 'lightmaps'; M=json.load(open(sys.argv[1]))
USE=['wall_greige.jpg','wall_sage.jpg','wall_sage_dark.jpg','wall_warm_white.jpg','white_matt.jpg','oak_furniture_y.jpg','floor_tile_wall.jpg','kitchen_backsplash.jpg']   # wall_warm_white: the study wall behind the books; kitchen_backsplash: where the leaves of the kitchen plant touch the tiles (2026-12-17)
def sh(a,dy,dx):
    return np.roll(np.roll(a,dy,0),dx,1)
for name in USE:
    o=M[name]; W,H=o['W'],o['H']; kind=np.zeros((H,W),int); reg=np.zeros((H,W),int)
    for k,v in o['hits'].items():
        i=int(k); kind[i//W,i%W]=(v%100)//10; reg[i//W,i%W]={1:1,2:1,3:1,4:1,5:5,6:5}.get(v//100+1,v//100+1)
    for sub in ['','evening/','white/']:
        try: im=Image.open(f'{old}/{sub}{name}').convert('RGB')
        except FileNotFoundError: print('no',sub,name); continue
        a=np.array(im).astype(float)
        if a.shape[:2]!=(H,W): print('size',sub,name,a.shape); continue
        lum=a.mean(2); mask=np.zeros((H,W),bool)
        for r in np.unique(reg[reg>0]):
            q=reg==r; kd=kind[q].max()
            if kd==1: mask|=q
            else:
                med=np.percentile(lum[q],98 if r==9 else 75); d=q&(lum<med*(0.7 if r==9 else 0.5))
                for _ in range(3): d=q&(d|sh(d,0,1)|sh(d,0,-1)|sh(d,1,0)|sh(d,-1,0))
                mask|=d
        if name=='oak_furniture_y.jpg': # only the two book shelves, not the old steps
            mask&=np.isin(reg,[7,8])
        if not mask.any(): continue
        ring=mask.copy()
        for _ in range(4): ring=ring|sh(ring,0,1)|sh(ring,0,-1)|sh(ring,1,0)|sh(ring,-1,0)
        ring&=~mask; ref=np.percentile(lum[ring],85 if name in('white_matt.jpg','floor_tile_wall.jpg') else 50); valid=ring&(lum>ref*0.35)
        b=a.copy()
        for r in np.unique(reg[mask]):   # each region on its own, from coarse to fine
            q=mask&(reg==r); ys,xs=np.where(q); y0,y1,x0,x1=max(ys.min()-6,0),ys.max()+7,max(xs.min()-6,0),xs.max()+7
            K=mask[y0:y1,x0:x1]; V=valid[y0:y1,x0:x1]; A=b[y0:y1,x0:x1].astype('f4'); lv=[(A*V[...,None],V.astype('f4'),K)]
            while min(lv[-1][1].shape)>6:
                c,w,k=lv[-1]; h,u=w.shape; h2,u2=(h+1)//2*2,(u+1)//2*2; P=lambda z:np.pad(z,((0,h2-h),(0,u2-u))+((0,0),)*(z.ndim-2))
                c,w,k=P(c),P(w),P(k); S4=lambda z:z[::2,::2]+z[1::2,::2]+z[::2,1::2]+z[1::2,1::2]
                ws=S4(w); cs=S4(c); m=np.minimum(ws,1); lv.append((cs/np.maximum(ws,1e-6)[...,None]*m[...,None],m,S4(k.astype('f4'))>0))
            c,w,k=lv[-1]; f=np.where(w[...,None]>0,c/np.maximum(w,1e-6)[...,None],(c.sum((0,1))/max(w.sum(),1e-6)))
            for c,w,k in lv[::-1]:
                h,u=w.shape; g=np.repeat(np.repeat(f,2,0),2,1)[:h,:u] if f.shape[0]!=h else f
                src=w>0; f=np.where(src[...,None],c/np.maximum(w,1e-6)[...,None],g); G=(src|k).astype('f4'); D=((0,1),(0,-1),(1,0),(-1,0)); N=np.maximum(sum(sh(G,*d) for d in D),1e-6)[...,None]; fr=~src
                for _ in range(250): n=sum(sh(f*G[...,None],*d) for d in D)/N; f[fr]=n[fr]
            t=b[y0:y1,x0:x1]; kk=K&(reg[y0:y1,x0:x1]==r); t[kk]=f[kk]
        b[mask]+=np.random.default_rng(1).uniform(-.5,.5,(mask.sum(),3))
        Image.fromarray(b.clip(0,255).round().astype('uint8')).save(f'{root}/{sub}{name}',quality=96,subsampling=0); print(sub+name,mask.sum(),round(ref,1))
