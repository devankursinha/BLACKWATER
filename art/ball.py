# Combs a soft fuzzy ball, hair by hair. Two moods: asleep (butter, peach, lilac) and awake (rosier).
import math,random,numpy as np,cairocffi as C,sys
from PIL import Image
S=760;R=262;cx=cy=S/2
def mix(a,b,t):return [a[i]+(b[i]-a[i])*t for i in range(3)]
def hx(h):return [int(h[i:i+2],16)/255 for i in (1,3,5)]
def ramp(st,t):
    t=max(0,min(.9999,t))*(len(st)-1);i=int(t);return mix(st[i],st[i+1],t-i)
def make(name,cols,seed=3,n=78000):
    rnd=random.Random(seed);st=[hx(c) for c in cols];sf=C.ImageSurface(C.FORMAT_ARGB32,S,S);g=C.Context(sf);g.set_line_cap(C.LINE_CAP_ROUND)
    L=(-.46,-.62,.64)
    # soft body underneath so no gaps show
    p=C.LinearGradient(cx-R*.62,cy-R*.8,cx+R*.62,cy+R*.8)
    for k in range(9):c=ramp(st,k/8);p.add_color_stop_rgba(k/8,*c,1)
    for k in range(40):   # a feathered edge, so no ring shows through the fur
        g.push_group();g.arc(cx,cy,R*(1.0-.0035*k),0,7);g.set_source(p);g.fill();g.pop_group_to_source();g.paint_with_alpha(.09)
    g.arc(cx,cy,R*.86,0,7);g.set_source(p);g.fill()
    # gentle clumps: hairs near each other lean the same way
    w=[(rnd.uniform(-5,5),rnd.uniform(-5,5),rnd.uniform(0,6.28)) for _ in range(7)]   # slow waves, so the fur turns gently and never parts
    pts=[]
    for _ in range(n):
        u=rnd.random();r=math.sqrt(u)*1.0;a=rnd.uniform(0,2*math.pi);x,y=r*math.cos(a),r*math.sin(a);z=math.sqrt(max(0,1-r*r));pts.append((z+rnd.uniform(-.05,.05),x,y,z))
    pts.sort(key=lambda q:q[0])
    for _,x,y,z in pts:
        d=x*L[0]+y*L[1]+z*L[2];sh=.5-.5*d                       # 0 in the light, 1 in the shade
        ang=1.57+.95*sum(math.sin(a_*x+b_*y+c_) for a_,b_,c_ in w)/1.9+rnd.gauss(0,.38)
        rim=1-z;c=ramp(st,sh*1.12+rnd.uniform(-.05,.05));c=mix(c,[1,1,1],max(0,rnd.gauss(.10,.09))+.16*rim*(d>0));
        ln=(17+20*rnd.random())*(.62+.75*rim);ox,oy=x*rim*1.5+.34*math.cos(ang)*(1-rim*.6),y*rim*1.5+.34*math.sin(ang)*(1-rim*.6)+.10
        m=math.hypot(ox,oy)+1e-6;ox/=m;oy/=m;bend=rnd.uniform(-.5,.5);px,py=-oy,ox
        X,Y=cx+x*R,cy+y*R;ex,ey=X+ox*ln+px*bend*ln*.5,Y+oy*ln+py*bend*ln*.5;mx,my=X+ox*ln*.5-px*bend*ln*.34,Y+oy*ln*.5-py*bend*ln*.34
        g.move_to(X,Y);g.curve_to((X+2*mx)/3,(Y+2*my)/3,(ex+2*mx)/3,(ey+2*my)/3,ex,ey);g.set_source_rgba(*c,.42+.2*rnd.random());g.set_line_width(rnd.uniform(.8,1.9));g.stroke()
    # a few loose fine hairs around the edge
    for _ in range(2600):
        a=rnd.uniform(0,2*math.pi);x,y=math.cos(a),math.sin(a);d=x*L[0]+y*L[1];c=mix(ramp(st,.5-.5*d),[1,1,1],.35);ln=rnd.uniform(16,46);t=a+rnd.gauss(0,.55)
        g.move_to(cx+x*R*.985,cy+y*R*.985);g.line_to(cx+x*R*.985+math.cos(t)*ln,cy+y*R*.985+math.sin(t)*ln);g.set_source_rgba(*c,.26);g.set_line_width(rnd.uniform(.6,1.2));g.stroke()
    b=np.frombuffer(sf.get_data(),np.uint8).reshape(S,S,4).copy();a=b[...,3:].astype(np.float32);rgb=np.where(a>0,b[...,:3][...,::-1]*255./np.maximum(a,1),0);im=Image.fromarray(np.dstack([np.clip(rgb,0,255),a]).astype(np.uint8),'RGBA')
    im.save(f'{name}.png');im.resize((520,520),Image.LANCZOS).save(f'../public/troubles-{name}.webp',quality=82,method=6);return im
A=make('ball',['#fff6d6','#ffe6c4','#ffd3c2','#f7c3d3','#d9bfe8'])
B=make('awake',['#fff0d2','#ffd2b4','#ffb3a6','#f79fb8','#d49bd6'])
o=Image.new('RGB',(1560,780),'#e6eefb');o.paste(A,(10,10),A);o.paste(B,(790,10),B);o.save('look.png')
