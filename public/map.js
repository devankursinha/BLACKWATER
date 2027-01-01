'use strict';
{
// ---------- small helpers ----------
const $=i=>document.getElementById(i), NS='http://www.w3.org/2000/svg';
const s=(tag,at={},...kids)=>{const n=document.createElementNS(NS,tag);for(const k in at)n.setAttribute(k,at[k]);n.append(...kids);return n};
const h=(tag,at={},...kids)=>{const n=document.createElement(tag);for(const k in at)k[0]=='o'&&k[1]=='n'?n.addEventListener(k.slice(2),at[k]):n.setAttribute(k,at[k]);n.append(...kids.filter(x=>x!=null&&x!==false));return n};
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const rnd=seed=>()=>(seed=(seed*16807+11)%2147483647)/2147483647;
const num=t=>[...t].reduce((a,c)=>(a*31+c.charCodeAt(0))%99991,7);

// ---------- drawings: "TONE|path", capital = filled, small = line and its width, @ = strength ----------
const TONE={B:'#ece6d8',M:'#b5af9e',D:'#525a52',K:'#141816',Y:'#d6a24a',G:'#7f9a5a',N:'#cbdca6',S:'#86a1a8',C:'#a85f48',W:'#f7e8bd'};
const shape=t=>{const m=/^([A-Za-z])([\d.]*)(?:@([\d.]+))?\|([MLHVCSQTAZmlhvcsqtaz\d\s.,-]+)$/.exec(t);if(!m)return null;
 const col=TONE[m[1].toUpperCase()]||TONE.M,line=m[1]!==m[1].toUpperCase(),a={d:m[4],fill:line?'none':col};
 if(line)Object.assign(a,{stroke:col,'stroke-width':m[2]||2,'stroke-linecap':'round','stroke-linejoin':'round'});if(m[3])a.opacity=m[3];return s('path',a)};
const draw=pic=>s('g',{},...pic.map(shape).filter(Boolean));
const box=(g,v='-52 -52 104 104')=>s('svg',{viewBox:v,'aria-hidden':'true'},g);
const leaf=(x,y,a,l,c)=>s('path',{d:`M0 0Q${l*.5} ${-l*.42} ${l} 0Q${l*.5} ${l*.42} 0 0Z`,fill:c,transform:`translate(${x} ${y}) rotate(${a})`});
const root=(d,w=2)=>s('path',{d,fill:'none',stroke:'#cfc7b2','stroke-width':w,'stroke-linecap':'round'});
const plant=st=>st=='sprout'?s('g',{},s('path',{d:'M0 10Q1 0 0-8',stroke:'#9ab56f','stroke-width':3,fill:'none','stroke-linecap':'round'}),leaf(0,-7,-32,17,'#9ab56f'),leaf(0,-7,-148,17,'#7f9a5a'))
 :st=='rooted'?s('g',{},root('M0 8Q-3 16-12 21M0 8Q1 18-3 26M0 8Q4 17 13 20M0 8Q8 12 17 12'),s('path',{d:'M0 10Q2-8 0-26',stroke:'#9ab56f','stroke-width':3.4,fill:'none','stroke-linecap':'round'}),leaf(0,-24,-50,17,'#9ab56f'),leaf(0,-24,-130,17,'#7f9a5a'),leaf(1,-10,-22,18,'#9ab56f'),leaf(1,-8,-158,18,'#7f9a5a'))
 :st=='gone'?s('g',{},s('path',{d:'M-15 8Q0 2 15 8',stroke:'#6d7268','stroke-width':2.4,fill:'none','stroke-linecap':'round'}),leaf(-9,4,-12,18,'#6d7268'))
 :s('g',{},s('path',{d:'M-9 6C-10-2-3-9 6-8C10-3 7 6-1 9C-5 10-8 9-9 6Z',fill:'#b9a27c'}),s('path',{d:'M-4 3Q-2-3 3-5',stroke:'#efe2c4','stroke-width':1.8,fill:'none','stroke-linecap':'round'}));
const kernel=()=>s('g',{},s('path',{d:'M-15 10C-17-4-4-17 11-14C17-5 11 11-2 16C-9 18-14 15-15 10Z',fill:'#d9793f'}),s('path',{d:'M-15 10C-14 15-9 18-2 16C11 11 17-5 11-14C11 0-2 10-15 10Z',fill:'#a8562a'}),s('path',{d:'M-7 3Q-5-6 3-9',stroke:'#ffc9a3','stroke-width':2.4,fill:'none','stroke-linecap':'round'}));

// ---------- state ----------
let D={subjects:{}},ideas=[],pairs=[],by={},pos={map:{},days:{}},now={},view='map',open=null,only=null,W=innerWidth,H=innerHeight,app=null,marks={},LOOSE='loose';
const stage=x=>marks[x.id]?.st||(x.stage=='seed'&&x.n>1?'sprout':x.stage)||'seed';
const subj=k=>k==LOOSE?{name:'Not sorted yet',tone:'#1d221f'}:D.subjects[k];
const STAGES=[['seed','Seed'],['sprout','Sprout'],['rooted','Rooted'],['gone','Let go']];
const REACH={now:['Start tonight','Laptop, pen or phone. Nothing to buy.'],weeks:['A few weeks','Still only the laptop, but it needs you to keep coming back.'],bench:['Needs parts and a bench','Small boards, motors, a printer. Real, but slower.'],learn:['Learn it, don’t build it','Good to know. No need to make it.'],leave:['Not for now','I would not even try these yet.'],begun:['Already begun','You have done your own version.']};
const cam={x:0,y:0,k:1},fit={map:{x:0,y:0,k:1},days:{x:0,y:0,k:1}};
const map=$('map'),world=s('g'),sea=s('g',{class:'sea'}),lands=s('g',{class:'lands'}),threads=s('g',{class:'threads'}),names=s('g',{class:'lands names'}),nodes=s('g'),seeds=s('g',{class:'seeds'}),heads=s('g',{class:'heads'});
world.append(sea,lands,names,threads,heads,nodes,seeds);map.append(world);

// ---------- layout: the map arranges itself ----------
const GAP=80;
function arrange(){
 const A=Math.max(.5,Math.min(1.75,(W-(W>=760?0:0))/(H-120))),groups=[...Object.keys(D.subjects),LOOSE].map(k=>({k,it:ideas.filter(i=>i.s==k)})).filter(g=>g.it.length||D.subjects[g.k]?.want).sort((a,b)=>b.it.length-a.it.length);
 groups.forEach((g,i)=>{const t=num(g.k)*.37;g.r=g.it.length?GAP*Math.sqrt(g.it.length)+58:70;if(!g.it.length){g.pts=[];return}
  g.pts=g.it.map((it,j)=>{const r=g.it.length==1?0:GAP*Math.sqrt(j+(g.it.length<4?.45:.12)),a=t+j*2.39996;return [Math.cos(a)*r,Math.sin(a)*r]});
  const cx=g.pts.reduce((a,p)=>a+p[0],0)/g.pts.length,cy=g.pts.reduce((a,p)=>a+p[1],0)/g.pts.length;g.pts.forEach(p=>{p[0]-=cx;p[1]-=cy});
  });
 const tie=(a,b)=>pairs.filter(p=>p.of.some(m=>by[m]?.s==a.k)&&p.of.some(m=>by[m]?.s==b.k)).length*.6+ideas.filter(i=>i.s==a.k&&i.also?.includes(b.k)||i.s==b.k&&i.also?.includes(a.k)).length;
 if(!groups.length){pos={map:{},days:{},w:0,h:0,groups};heads.replaceChildren();return}
 // Try many starting positions and keep the one that fills this screen best, with room for every name.
 // Names keep their size on screen, so how much ground they need depends on the final scale: settle that in two rounds.
 const n=groups.length,ties=groups.map(a=>groups.map(b=>a==b?0:tie(a,b))),fs=W<760?17:20;let U=W<760?2.6:1.5,best;
 for(let round=0;round<3;round++){
  for(const g of groups){const t=wrap(subj(g.k).name,14),q=g.it.length?1:.86;g.hw=(Math.max(...t.map(x=>x.length))*fs*.29+7)*q*U;g.hh=(t.length*fs*1.18/2+4)*U;g.ly=g.r*.97+g.hh}
  best=null;for(let v=0;v<24;v++){
   groups.forEach((g,i)=>{const a=i*2.39996*(v%2?1:-1)+v*.79;g.x=Math.cos(a)*(i+.6)*90*Math.sqrt(A);g.y=Math.sin(a)*(i+.6)*90/Math.sqrt(A)});
   for(let m=0;m<300;m++){const f=.035*(1-m/330);for(const g of groups){g.x-=g.x*f/A;g.y-=g.y*f*A}
    for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){const a=groups[i],b=groups[j];let dx=b.x-a.x,dy=b.y-a.y;const w=Math.min(3,ties[i][j]);if(w){const q=.002*w*(1-m/300);a.x+=dx*q;a.y+=dy*q;b.x-=dx*q;b.y-=dy*q;dx=b.x-a.x;dy=b.y-a.y}
     const wa=b.r/(a.r+b.r),wb=1-wa,shift=(x,y)=>{a.x-=x*wa;a.y-=y*wa;b.x+=x*wb;b.y+=y*wb};
     const d=Math.hypot(dx,dy)||1,need=a.r+b.r+26;if(d<need)shift(dx/d*(need-d),dy/d*(need-d));
     const box=(cx,cy,hw,hh)=>{const ox=hw-Math.abs(cx),oy=hh-Math.abs(cy);if(ox>0&&oy>0)ox<oy?shift((cx<0?-ox:ox)*.7,0):shift(0,(cy<0?-oy:oy)*.7)};
     box(b.x-a.x,b.y-a.y-a.ly,a.hw+b.r*.93,a.hh+b.r*.93);box(b.x-a.x,b.y-a.y+b.ly,b.hw+a.r*.93,b.hh+a.r*.93);box(b.x-a.x,b.y+b.ly-a.y-a.ly,a.hw+b.hw,a.hh+b.hh)}}
   const x0=Math.min(...groups.map(g=>g.x-Math.max(g.r,g.hw))),x1=Math.max(...groups.map(g=>g.x+Math.max(g.r,g.hw))),y0=Math.min(...groups.map(g=>g.y-g.r)),y1=Math.max(...groups.map(g=>g.y+g.ly+g.hh));let far=0;
   for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)if(ties[i][j]){const a=groups[i],b=groups[j];far+=ties[i][j]*Math.max(0,Math.hypot(a.x-b.x,a.y-b.y)-a.r-b.r)}
   const k=Math.min((W-16)/(x1-x0),(H-178)/(y1-y0)),sc=k-far*.0000025;if(!best||sc>best.sc)best={sc,k,p:groups.map(g=>[g.x,g.y])}}
  if(1/best.k<U*1.04)break;U=1/best.k}
 groups.forEach((g,i)=>[g.x,g.y]=best.p[i]);
 pos.map={};for(const g of groups)g.it.forEach((it,j)=>pos.map[it.id]=[g.x+g.pts[j][0],g.y+g.pts[j][1]]);
 // the seeds that join ideas sit between them, in clear ground
 const all=ideas.map(i=>pos.map[i.id]),labels=groups.map(g=>[g.x,g.y+g.r+18]),ps=pairs.map(p=>{const m=p.of.map(i=>pos.map[i]);const c=[m.reduce((a,q)=>a+q[0],0)/m.length,m.reduce((a,q)=>a+q[1],0)/m.length];return {p,c,x:c[0]+(num(p.id)%9-4),y:c[1]+(num(p.id)%7-3)}});
 for(let n=0;n<260;n++)for(const q of ps){q.x+=(q.c[0]-q.x)*.015;q.y+=(q.c[1]-q.y)*.015;
  const push=(x,y,r)=>{const dx=q.x-x,dy=q.y-y,d=Math.hypot(dx,dy)||1;if(d<r){q.x+=dx/d*(r-d)*.5;q.y+=dy/d*(r-d)*.5}};
  all.forEach(a=>push(a[0],a[1],86));labels.forEach(a=>push(a[0],a[1],92));ps.forEach(o=>o!==q&&push(o.x,o.y,120))}
 for(const q of ps)pos.map[q.p.id]=[q.x,q.y];
 // by day
 const cols=W<760?4:Math.min(10,Math.max(6,Math.floor(W/118))),cw=168,ch=186;let y=0;pos.days={};heads.replaceChildren();
 const bands=[];for(const it of [...ideas].sort((a,b)=>(b.at||0)-(a.at||0))){const b=band(it.at);let g=bands.find(x=>x.k==b[0]);if(!g)bands.push(g={k:b[0],a:b[1],b:b[2],it:[]});g.it.push(it)}
 for(const g of bands){heads.append(s('g',{transform:`translate(${-60} ${y})`},s('g',{class:'fix'},s('text',{y:0},g.a),s('text',{class:'n',y:20},g.b+', '+g.it.length+(g.it.length==1?' idea':' ideas')))));y+=W<760?128:112;
  g.it.forEach((it,j)=>pos.days[it.id]=[(j%cols)*cw,y+Math.floor(j/cols)*ch]);y+=Math.ceil(g.it.length/cols)*ch+22}
 for(const p of pairs)pos.days[p.id]=pos.map[p.id];
 pos.w=(cols-1)*cw;pos.h=y;pos.groups=groups;
}
function band(at){if(!at)return['0','Before the app','Sent as links, by 24 December'];
 const d=new Date(at),H=d.getHours(),part=H<5?'after midnight':H<12?'morning':H<17?'afternoon':H<21?'evening':'night';
 return[d.toDateString()+part,d.toLocaleDateString('en-GB',{weekday:'long'})+(H<5?', ':' ')+part,d.toLocaleDateString('en-GB',{day:'numeric',month:'long'})]}

// ---------- land: smooth coasts traced around the ideas ----------
function trace(fn,x0,y0,x1,y1,st,lv){
 const nx=Math.ceil((x1-x0)/st)+1,ny=Math.ceil((y1-y0)/st)+1,v=new Float32Array(nx*ny);for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)v[j*nx+i]=i&&j&&i<nx-1&&j<ny-1?fn(x0+i*st,y0+j*st):-1;
 const T={1:'LB',2:'BR',3:'LR',4:'RT',5:'LBRT',6:'BT',7:'LT',8:'TL',9:'TB',10:'TLBR',11:'TR',12:'RL',13:'RB',14:'BL'};
 return lv.map(t=>{const nxt=new Map,pt=new Map;
  const edge=(e,i,j)=>{const [a,b,key]=e=='T'?[[i,j],[i+1,j],'h'+i+','+j]:e=='B'?[[i,j+1],[i+1,j+1],'h'+i+','+(j+1)]:e=='L'?[[i,j],[i,j+1],'v'+i+','+j]:[[i+1,j],[i+1,j+1],'v'+(i+1)+','+j];
   if(!pt.has(key)){const p=v[a[1]*nx+a[0]],q=v[b[1]*nx+b[0]],m=(t-p)/(q-p);pt.set(key,[x0+(a[0]+(b[0]-a[0])*m)*st,y0+(a[1]+(b[1]-a[1])*m)*st])}return key};
  for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){const c=(v[j*nx+i]>t?8:0)|(v[j*nx+i+1]>t?4:0)|(v[(j+1)*nx+i+1]>t?2:0)|(v[(j+1)*nx+i]>t?1:0),q=T[c];if(q)for(let n=0;n<q.length;n+=2)nxt.set(edge(q[n],i,j),edge(q[n+1],i,j))}
  let d='';while(nxt.size){const k0=nxt.keys().next().value,L=[];let k=k0;while(nxt.has(k)){L.push(pt.get(k));const m=nxt.get(k);nxt.delete(k);k=m}
   if(L.length<6)continue;const mid=(a,b)=>((a[0]+b[0])/2).toFixed(1)+' '+((a[1]+b[1])/2).toFixed(1);d+='M'+mid(L[L.length-1],L[0]);for(let i=0;i<L.length;i++)d+='Q'+L[i][0].toFixed(1)+' '+L[i][1].toFixed(1)+' '+mid(L[i],L[(i+1)%L.length]);d+='Z'}
  return d})}
const mix=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
function paintLand(){
 lands.replaceChildren();names.replaceChildren();sea.replaceChildren();const all=[];
 for(const g of pos.groups){const pts=g.it.length?g.it.map(i=>pos.map[i.id]):[[g.x,g.y]],wide=g.it.length?10400:5600;all.push(...pts);const q=num(g.k);
  const f=(x,y)=>{let a=0;for(const p of pts)a+=Math.exp(-((x-p[0])**2+(y-p[1])**2)/wide);return a+.055*Math.sin(x*.019+q)*Math.cos(y*.023+q*.7)+.03*Math.sin(x*.047-q)*Math.sin(y*.051+q)};
  const m=200,x0=Math.min(...pts.map(p=>p[0]))-m,x1=Math.max(...pts.map(p=>p[0]))+m,y0=Math.min(...pts.map(p=>p[1]))-m,y1=Math.max(...pts.map(p=>p[1]))+m;
  const [coast,a,b,c]=trace(f,x0,y0,x1,y1,13,[.46,.78,1.12,1.42]),tone=subj(g.k).tone,loose=g.k==LOOSE,r=rnd(q+3);
  let dots='',low=-1e9;for(let n=0;n<pts.length*120;n++){const x=x0+r()*(x1-x0),y=y0+r()*(y1-y0);if(f(x,y)>.53)dots+=`M${x.toFixed(0)} ${y.toFixed(0)}h.1`}
  for(let y=y1;y>y0;y-=8)if(f(g.x,y)>.46){low=y;break}
  g.low=low>-1e8?low:g.y+g.r;
  const ln=(d,o)=>s('path',{d,fill:'none',stroke:mix(tone,'#ece6d8',.3),'stroke-width':1.1,opacity:o,'vector-effect':'non-scaling-stroke'});
  if(loose)lands.append(s('g',{class:'land','data-k':g.k},s('path',{d:coast,fill:'#101412',stroke:'#4a524b','stroke-width':1.4,'stroke-dasharray':'2 7','stroke-linecap':'round','vector-effect':'non-scaling-stroke'})));
  else lands.append(s('g',{class:'land','data-k':g.k},s('path',{d:coast,fill:mix(tone,'#000000',.45),transform:'translate(0 13)'}),s('path',{d:coast,fill:tone}),ln(a,.5),ln(b,.4),ln(c,.34),
   s('path',{d:dots,stroke:mix(tone,'#ece6d8',.26),'stroke-width':2.2,'stroke-linecap':'round',opacity:.55})));
  if(!g.it.length&&D.subjects[g.k]?.mark?.length)lands.lastChild.append(s('g',{transform:`translate(${g.x} ${g.y}) scale(.74)`,opacity:.62},draw(D.subjects[g.k].mark)));
  const nm=wrap(subj(g.k).name,14);names.append(s('g',{'data-k':g.k,class:g.it.length?'':'bare',transform:`translate(${g.x} ${g.low+20})`},s('g',{class:'fix'},s('rect',{x:-80,y:-4,width:160,height:30+20*(nm.length-1),fill:'transparent'}),s('text',{},...nm.map((t,i)=>s('tspan',{x:0,y:16+i*20},t))))))}
 if(!all.length)return;const X=all.map(p=>p[0]),Y=all.map(p=>p[1]),b=[Math.min(...X)-420,Math.min(...Y)-420,Math.max(...X)+420,Math.max(...Y)+420];
 for(const d of trace((x,y)=>{let a=0;for(const p of all)a+=Math.exp(-((x-p[0])**2+(y-p[1])**2)/26000);return a+.03*Math.sin(x*.011)*Math.cos(y*.013)},...b,26,[.62,.3,.12]))sea.append(s('path',{d}));
}
function lines(){threads.replaceChildren();for(const p of pairs){const c=pos.map[p.id];for(const m of p.of){const a=pos.map[m];if(!a)continue;const dx=a[0]-c[0],dy=a[1]-c[1],d=Math.hypot(dx,dy)||1,bend=(num(p.id+m)%2?1:-1)*Math.min(70,d*.16),q=Math.max(0,1-46/d),z=16/d;
 threads.append(s('path',{class:'th','data-p':p.id,d:`M${c[0]+dx*z} ${c[1]+dy*z}Q${(c[0]+a[0])/2-dy/d*bend} ${(c[1]+a[1])/2+dx/d*bend} ${c[0]+dx*q} ${c[1]+dy*q}`}))}}}
const wrap=(t,m=13)=>{const o=[''];for(const w of t.split(' '))(o[o.length-1]+' '+w).trim().length>m&&o[o.length-1]?o.push(w):o[o.length-1]=(o[o.length-1]+' '+w).trim();return o};
const cap=(t,y)=>s('g',{class:'cap',transform:`translate(0 ${y})`},s('g',{class:'fix'},s('text',{},...wrap(t).map((w,i)=>s('tspan',{x:0,y:13+i*15},w)))));
const el={};
function paintNodes(){
 nodes.replaceChildren();seeds.replaceChildren();
 const put=(x,g,parent)=>{g.setAttribute('tabindex',0);g.setAttribute('role','button');g.setAttribute('aria-label',x.title);g.dataset.id=x.id;el[x.id]=g;parent.append(g)};
 for(const i of ideas){const g=s('g',{class:'node'},s('circle',{class:'patch',r:62,fill:subj(i.s).tone}),i.loose?'':s('ellipse',{cx:4,cy:43,rx:38,ry:7,fill:'#000',opacity:.28}),i.loose||!i.pic.length?s('g',{transform:'scale(1.7)',opacity:.85},plant('seed')):draw(i.pic),s('g',{class:'mk',transform:'translate(43 34) scale(.95)'}),cap(i.short||i.title,54),s('circle',{class:'hit',r:58}));put(i,g,nodes)}
 for(const p of pairs)put(p,s('g',{class:'seed'},kernel(),s('g',{class:'mk',transform:'translate(20 6) scale(.8)'}),cap(p.title,20),s('circle',{class:'hit',r:24})),seeds);
 growth()}
function growth(){for(const x of [...ideas,...pairs]){const g=el[x.id],st=stage(x);g.classList.toggle('gone',st=='gone');const m=g.querySelector('.mk');if(m.dataset.st!=st){m.dataset.st=st;m.replaceChildren(...(st=='seed'||x.loose?[]:[plant(st)]))}}
 tally()}
function tally(){$('count').textContent=!hushed&&ideas.length?(matchMedia('(pointer:fine)').matches?'Click a drawing or a name. Scroll to go closer.':'Tap a drawing or a name. Pinch to go closer.'):counts()}
const counts=()=>{const l=ideas.filter(i=>i.loose).length,n=ideas.length-l;return (app?.unsent?app.unsent+' still on this phone only. ':'')+(n?n+(n==1?' idea':' ideas'):l?'':'Nothing here yet')+(l?(n?', ':'')+l+' waiting to be sorted':n?', '+pairs.length+' that could join up':'')};
const place=()=>{for(const id in now)el[id]?.setAttribute('transform',`translate(${now[id][0].toFixed(1)} ${now[id][1].toFixed(1)})`)};

// ---------- camera ----------
let raf=0,anim=null,vel=null,hushed=false;try{hushed=!!localStorage.getItem('ideabed-hint')}catch{}
const kick=()=>{if(!raf)raf=requestAnimationFrame(tick)};
function show(){world.setAttribute('transform',`translate(${(W/2-cam.x*cam.k).toFixed(2)} ${(H/2-cam.y*cam.k).toFixed(2)}) scale(${cam.k.toFixed(4)})`);map.style.setProperty('--i',(1/cam.k).toFixed(4));
 const near=view=='days'?cam.k>.5:cam.k>.86;map.classList.toggle('near',near);const f=fit[view];$('watch').hidden=view!='map'||!ideas.length||!!only;$('back').hidden=view=='you'||!!open&&W<760||!(only||cam.k>f.k*1.22);$('back').textContent=only?'Show all':view=='days'?'All days':'Whole map'}
function tick(t){raf=0;let more=false;
 if(anim){const q=Math.min(1,(t-(anim.t??=t))/anim.ms),e=q<.5?4*q*q*q:1-(-2*q+2)**3/2;
  if(anim.to){const a=anim.a,b=anim.to;cam.k=Math.exp(Math.log(a.k)+(Math.log(b.k)-Math.log(a.k))*e);cam.x=a.x+(b.x-a.x)*e;cam.y=a.y+(b.y-a.y)*e}
  if(anim.p){for(const id in anim.p){const a=anim.p[id],b=pos[view=='days'?'days':'map'][id];now[id]=[a[0]+(b[0]-a[0])*e,a[1]+(b[1]-a[1])*e]}place()}
  if(q<1)more=true;else anim=null}
 else if(vel){cam.x-=vel[0]/cam.k;cam.y-=vel[1]/cam.k;vel[0]*=.93;vel[1]*=.93;hold();if(Math.hypot(...vel)>.3)more=true;else vel=null}
 show();if(more)kick()}
const fly=(to,ms=650,p=null)=>{vel=null;if(!p&&anim?.p){p={};for(const id in now)p[id]=[...now[id]]}anim={a:{...cam},to:{...to},ms:calm?1:ms,p};kick()};
function hold(){const b=view=='days'?[-60,-20,pos.w+60,pos.h]:pos.box;if(!b)return;const mx=W/2/cam.k*.55,my=view=='days'?0:H/2/cam.k*.55;
 cam.x=Math.max(b[0]+Math.min(mx,(b[2]-b[0])/2),Math.min(b[2]-Math.min(mx,(b[2]-b[0])/2),cam.x));
 if(view=='days'){const top=b[1]+(H/2-dtop())/cam.k,bot=b[3]-(H/2-96)/cam.k;cam.y=bot<top?top:Math.max(top,Math.min(bot,cam.y))}
 else cam.y=Math.max(b[1]+Math.min(my,(b[3]-b[1])/2),Math.min(b[3]-Math.min(my,(b[3]-b[1])/2),cam.y))}
function frame(){
 let a=[1e9,1e9,-1e9,-1e9];for(const g of pos.groups)for(const i of g.it){const p=pos.map[i.id];a=[Math.min(a[0],p[0]-100,g.x-g.hw),Math.min(a[1],p[1]-96),Math.max(a[2],p[0]+100,g.x+g.hw),Math.max(a[3],g.low+g.hh*2)]}
 for(const g of pos.groups)if(!g.it.length)a=[Math.min(a[0],g.x-84,g.x-g.hw),Math.min(a[1],g.y-80),Math.max(a[2],g.x+84,g.x+g.hw),Math.max(a[3],g.low+g.hh*2)];
 if(!pos.groups.length)a=[-300,-300,300,300];
 pos.box=a;const top=66,bot=150,sx=(W-16)/(a[2]-a[0]),sy=(H-top-bot)/(a[3]-a[1]),k=Math.min(sx,sy,1.1);
 fit.map={k,x:(a[0]+a[2])/2,y:(a[1]+a[3])/2-(top-bot)/2/k};
 const dk=Math.min(1,(W-24)/(pos.w+150));fit.days={k:dk,x:pos.w/2,y:-20+(H/2-dtop())/dk}}
const dtop=()=>$('add').hidden?86:146;
function build(first){arrange();paintLand();lines();paintNodes();frame();now={};const src=pos[view=='days'?'days':'map'];for(const id in src)now[id]=[...src[id]];place();map.style.setProperty('--ls',W<760?'17px':'20px');
 if(first||!open)Object.assign(cam,fit[view]||fit.map);show();paint();if(open)look(open)}

// ---------- hands ----------
const pts=new Map;let pinch=null,moved=0,hist=[],down=null;
const at=(x,y)=>[cam.x+(x-W/2)/cam.k,cam.y+(y-H/2)/cam.k];
// a tap goes to the closest thing, so small drawings and seeds never steal each other's taps
const ground=t=>{const k=view=='map'&&t.closest?.('[data-k]')?.dataset.k;return k&&k!=LOOSE?'#'+k:null};
function nearest(x,y){let best=null,q=1;for(const id in now){const seed=!!by[id].of;if(seed&&view=='days')continue;const p=now[id],d=Math.hypot(W/2+(p[0]-cam.x)*cam.k-x,H/2+(p[1]-cam.y)*cam.k-y)/Math.max(seed?22:26,(seed?24:60)*cam.k);if(d<q){q=d;best=id}}return best}
const kmin=()=>fit[view=='days'?'days':'map'].k*.8;
function zoom(x,y,f){const k=Math.max(kmin(),Math.min(3,cam.k*f)),a=at(x,y);cam.k=k;cam.x=a[0]-(x-W/2)/k;cam.y=a[1]-(y-H/2)/k;hold();anim=null;vel=null;kick();hush()}
map.addEventListener('pointerdown',e=>{if(e.button)return;pts.set(e.pointerId,[e.clientX,e.clientY]);if(anim&&!anim.p)anim=null;vel=null;if(pts.size==1){moved=0;hist=[[e.timeStamp,e.clientX,e.clientY]];down=nearest(e.clientX,e.clientY)||ground(e.target)}
 else if(pts.size==2){const [a,b]=[...pts.values()];pinch=Math.hypot(a[0]-b[0],a[1]-b[1]);moved=99}});
map.addEventListener('pointermove',e=>{const o=pts.get(e.pointerId);if(!o)return;const p=[e.clientX,e.clientY];
 if(pts.size==1){moved+=Math.hypot(p[0]-o[0],p[1]-o[1]);if(moved>7){if(!map.classList.contains('drag')){map.classList.add('drag');try{map.setPointerCapture(e.pointerId)}catch{}}cam.x-=(p[0]-o[0])/cam.k;cam.y-=(p[1]-o[1])/cam.k;hold();kick();hist.push([e.timeStamp,...p]);if(hist.length>6)hist.shift();hush()}pts.set(e.pointerId,p)}
 else if(pts.size==2){const c0=[...pts.values()],m0=[(c0[0][0]+c0[1][0])/2,(c0[0][1]+c0[1][1])/2];pts.set(e.pointerId,p);const c=[...pts.values()],m=[(c[0][0]+c[1][0])/2,(c[0][1]+c[1][1])/2],d=Math.hypot(c[0][0]-c[1][0],c[0][1]-c[1][1]);cam.x-=(m[0]-m0[0])/cam.k;cam.y-=(m[1]-m0[1])/cam.k;zoom(m[0],m[1],d/(pinch||d));pinch=d}});
const up=e=>{if(!pts.delete(e.pointerId))return;if(pts.size)return;map.classList.remove('drag');if(e.type!='pointerup')return;
 if(moved<=7){down&&!(open&&down==open)?pickOne(down):open?close():0;return}
 const a=hist[0],b=hist[hist.length-1];if(!calm&&a&&b&&e.timeStamp-b[0]<60&&b[0]-a[0]>8){const q=16/(b[0]-a[0]);vel=[(b[1]-a[1])*q,(b[2]-a[2])*q];kick()}};
map.addEventListener('pointerup',up);map.addEventListener('pointercancel',up);
map.addEventListener('wheel',e=>{e.preventDefault();const u=e.deltaMode?18:1;if(view=='days'&&!e.ctrlKey){cam.x+=e.deltaX*u/cam.k;cam.y+=e.deltaY*u/cam.k;anim=null;hold();kick()}else zoom(e.clientX,e.clientY,Math.exp(-e.deltaY*u*(e.ctrlKey?.01:.0016)))},{passive:false});
map.addEventListener('keydown',e=>{const id=e.target.dataset?.id;if((e.key=='Enter'||e.key==' ')&&id){e.preventDefault();pickOne(id)}});
addEventListener('keydown',e=>{if(e.key=='Escape'){open?close():only&&(only=null,paint(),show())}
 if(view!='you'&&(e.key=='+'||e.key=='='))zoom(W/2,H/2,1.3);if(view!='you'&&e.key=='-')zoom(W/2,H/2,1/1.3)});
const hush=()=>{if(hushed)return;hushed=true;tally();try{localStorage.setItem('ideabed-hint','1')}catch{}};

// ---------- opening things ----------
function paint(){const on=new Set,S0=open?.[0]=='#'&&open.slice(1);if(S0)ideas.filter(i=>i.s==S0||i.also?.includes(S0)).forEach(i=>on.add(i.id));else if(open){on.add(open);const x=by[open];if(x.of)x.of.forEach(m=>on.add(m));else pairs.filter(p=>p.of.includes(open)).forEach(p=>on.add(p.id))}
 else if(only)ideas.concat(pairs).filter(only.f).forEach(x=>on.add(x.id));
 map.classList.toggle('pick',!!(open||only));document.body.classList.toggle('side',!!open);for(const id in el)el[id].classList.toggle('on',on.has(id));for(const g of [...names.children,...lands.children])g.classList.toggle('on',!!S0&&g.dataset.k==S0);for(const t of threads.children)t.classList.toggle('on',!!open&&!S0&&(t.dataset.p==open||by[t.dataset.p].of.includes(open)))}
function look(id){if(id[0]=='#'){const k=id.slice(1),g=pos.groups.find(g=>g.k==k),P=g?.it.length?g.it.map(i=>pos.map[i.id]):g?[[g.x,g.y],[g.x,g.y+110]]:[];if(P.length)frameOn(P);return}const x=by[id],src=pos[view=='days'?'days':'map'],set=x.of&&view=='map'?[id,...x.of]:[id],P=set.map(i=>src[i]).filter(Boolean);frameOn(P)}
function frameOn(P){const wide=W>=760,cw=wide?Math.min(392,W*.46):0,vw=W-cw,vh=wide?H-90:H*.38,X=P.map(p=>p[0]),Y=P.map(p=>p[1]),a=[Math.min(...X),Math.min(...Y),Math.max(...X),Math.max(...Y)];
 const k=Math.max(fit.map.k*.8,Math.min(wide?1.5:1.35,(vw-30)/(a[2]-a[0]+150),(vh-(wide?70:46))/(a[3]-a[1]+128)));
 fly({k,x:(a[0]+a[2])/2+cw/2/k,y:(a[1]+a[3])/2+(wide?0:(H/2-vh/2-14)/k)})}
function pickOne(id){hush();const sub=id[0]=='#';if(sub?!subj(id.slice(1)):!by[id])return;if(view=='you'||((sub||by[id].of)&&view=='days'))go('map',true);open=id;sub?subjectCard(id.slice(1)):card(by[id]);paint();look(id)}
function close(){open=null;$('card').classList.remove('up');paint();const f=fit[view];if(f&&W<760)fly({...cam,y:cam.y-H*.2/cam.k},420);show()}
function go(v,quiet){if(v==view&&!quiet){if(v!='you'){only=null;if(open)close();paint();fly(fit[v])}return}
 const was=view;view=v;if(open&&!quiet){open=null;$('card').classList.remove('up')}if(v!='map')only=null;
 for(const k of['map','days','you'])$('v-'+k).setAttribute('aria-pressed',k==v);$('you').hidden=v!='you';$('top').hidden=v=='you';document.body.dataset.v=v;$('add').hidden=!(v=='days'&&document.body.dataset.key);if(v=='days')frame();
 if(v=='you'){you();$('you').scrollTop=0;show();return}
 map.classList.toggle('days',v=='days');paint();const from={};for(const id in now)from[id]=[...now[id]];fly(quiet?cam:fit[v],was=='you'?1:800,from)}
$('v-map').onclick=()=>go('map');$('v-days').onclick=()=>go('days');$('v-you').onclick=()=>go('you');
$('back').onclick=()=>{only=null;if(open)close();paint();fly(fit[view])};

function setStage(x,st){marks[x.id]={st,at:Date.now()};growth();if(open==x.id)card(x,true);app.mark(x.id,marks[x.id])}
const when=i=>i.at?new Date(i.at).toLocaleString('en-GB',{weekday:'long',day:'numeric',month:'long',hour:'numeric',minute:'2-digit',hour12:true}).replace(' at ',', '):'Sent as a link before the app';
const chips=(ks,lead)=>h('div',{class:'chips'},lead?h('span',{},lead):null,...ks.filter(k=>D.subjects[k]).map(k=>h('button',{style:`--c:${mix(subj(k).tone,'#ece6d8',.2)}`,onclick:()=>pickOne('#'+k)},subj(k).name)));
// what can be watched: everything with a link, newest first; a subject's own, or what leans on it when nothing lives there yet
const items=k=>{const l=ideas.filter(i=>/^https?:\/\//.test(i.url||'')),own=k?l.filter(i=>i.s==k):l;return (k&&!own.length?l.filter(i=>i.also?.includes(k)):own).sort((a,b)=>(b.at||0)-(a.at||0))};
const watch=k=>{const n=items(k).length;if(!n)return null;const b=h('button',{class:'watch',onclick:()=>Feed.enter(k)},$('watch').firstElementChild.cloneNode(true),'Watch '+n+(n==1?' reel':' reels'));return b};
$('watch').onclick=()=>Feed.enter('');
function subjectCard(k){const c=$('card'),x=D.subjects[k],own=ideas.filter(i=>i.s==k),near=ideas.filter(i=>i.also?.includes(k)),kin={};for(const i of [...own,...near])for(const o of [i.s,...(i.also||[])])if(o!=k)kin[o]=(kin[o]||0)+1;
 const row=(t,l)=>l.length?h('div',{class:'have'},h('p',{},t),h('div',{},...l.map(i=>h('button',{'aria-label':i.title,onclick:()=>pickOne(i.id)},i.pic.length?box(draw(i.pic)):box(plant('seed'),'-24 -26 48 48'),i.short)))):null;
 c.replaceChildren(...[h('button',{class:'x','aria-label':'Close',onclick:close},'×'),h('p',{class:'meta'},!own.length&&!near.length?'You named this one. Nothing saved here yet.':own.length+near.length==1?'One idea so far':`A subject. ${own.length} of your ideas live here${near.length?`, ${near.length} more lean on it`:''}.`),h('h2',{},x.name),h('p',{class:'big'},x.line),watch(k),x.what?h('p',{class:'more'},x.what):null,
  x.first.length?h('h3',{},'What sits under all of it'):null,x.first.length?h('ul',{class:'truths'},...x.first.map(t=>h('li',{},t))):null,
  x.now||x.gap?h('h3',{},'Where it is, and where it has to go'):null,x.now?h('p',{class:'more flat'},x.now):null,x.gap?h('p',{class:'more'},h('b',{},'Still missing. '),x.gap):null,
  x.next?h('div',{class:'next'},h('small',{},'Understand this next'),x.next):null,
  x.make.length?h('h3',{},'If you want to make something'):null,x.make.length?h('dl',{class:'make'},...x.make.map(m=>h('div',{},h('dt',{},m[0]),h('dd',{},m[1])))):null,x.who?h('h3',{},'Who you would bring in'):null,x.who?h('p',{class:'more flat'},x.who):null,
  row('Lives here',own),row('Leans on it',near),Object.keys(kin).length?chips(Object.keys(kin).sort((a,b)=>kin[b]-kin[a]).slice(0,4),'Tangled up with'):null,x.links?.length?h('div',{class:'src'},...x.links.map(l=>h('a',{href:l[1],target:'_blank',rel:'noopener noreferrer'},l[0]))):null].filter(Boolean));c.scrollTop=0;c.classList.add('up')}
function looseCard(x){const c=$('card');c.replaceChildren(h('button',{class:'x','aria-label':'Close',onclick:close},'×'),h('p',{class:'meta'},'Not sorted yet'),h('h2',{},x.title),x.note?h('p',{class:'big'},x.note):'',h('p',{class:'more'},'I look at these once a week, find the subject each one belongs to and draw it onto the map.'),h('div',{},x.url?h('a',{class:'open',href:x.url,target:'_blank',rel:'noopener noreferrer'},'Open it'):'',h('button',{class:'open drop',onclick:()=>{close();app.remove(x.share)}},'Remove it')),h('p',{class:'saw'},when(x)+(x.n>1?`. Shared ${x.n} times.`:'.')));c.scrollTop=0;c.classList.add('up')}
function card(x,same){if(x.loose)return looseCard(x);const c=$('card'),top=c.scrollTop,two=(a,b)=>b?h('div',{},h('dt',{},a),h('dd',{},b)):null;
 const grow=h('div',{class:'grow',role:'group','aria-label':'How this idea is doing'},...STAGES.map(([k,n])=>h('button',{'aria-pressed':String(stage(x)==k),onclick:()=>setStage(x,k)},box(plant(k),'-24 -34 48 62'),n)));
 const kids=[h('button',{class:'x','aria-label':'Close',onclick:close},'×')];
 if(x.of){const sum=h('div',{class:'sum'});x.of.forEach((m,i)=>{if(i)sum.append(h('span',{'aria-hidden':'true'},'+'));sum.append(h('button',{onclick:()=>pickOne(m)},box(draw(by[m].pic)),by[m].short))});
  kids.push(h('p',{class:'meta'},x.of.length==2?'Two ideas that could be one':'Three ideas that could be one'),h('h2',{},x.title),sum,h('p',{class:'big'},x.what),h('dl',{},two('Why they fit',x.why),two('First small step',x.first),two(REACH[x.reach][0],x.how)),grow)}
 else{const ps=pairs.filter(p=>p.of.includes(x.id));
  kids.push(chips([x.s,...(x.also||[])]),h('h2',{},x.title),h('p',{class:'big'},x.what),h('dl',{},two('Take from it',x.take),two('Try',x.try),two(REACH[x.reach][0],x.how)),
   ps.length?h('div',{class:'pairs'},...ps.map(p=>h('button',{onclick:()=>pickOne(p.id)},box(kernel(),'-20 -20 40 40'),h('span',{},h('small',{},'Could become'),p.title)))):null,grow,
   h('div',{},/^https:\/\//.test(x.url)?h('a',{class:'open',href:x.url,target:'_blank',rel:'noopener'},x.url.includes('/p/')?'Open the post':'Open the reel'):null,x.link&&/^https:\/\//.test(x.link[1])?h('a',{class:'open',href:x.link[1],target:'_blank',rel:'noopener'},'Open '+x.link[0]):null),
   h('p',{class:'saw'},when(x)+'. '+(x.saw=='film'?'I watched the picture, without sound.':x.saw=='post'?'I read the caption and saw the cover, not the whole film.':'I could not open this one.')))}
 c.replaceChildren(...kids.filter(Boolean));c.scrollTop=same?top:0;c.classList.add('up')}
// swipe the card down to close it
{let y0=null;const c=$('card');c.addEventListener('touchstart',e=>{y0=c.scrollTop<=0?e.touches[0].clientY:null},{passive:true});c.addEventListener('touchmove',e=>{if(y0!=null&&W<760&&e.touches[0].clientY-y0>70){y0=null;close()}},{passive:true})}

// ---------- about you: the words come from the book, which is rewritten every week ----------
function you(){const Y=D.you||{},only1=(name,f)=>{go('map');only={name,f};paint();fly(fit.map)},all=[...ideas.filter(i=>!i.loose),...pairs],st=k=>all.filter(x=>stage(x)==k),f=(b,p)=>h('div',{},h('b',{},b),h('p',{},p)),pic=x=>x.of?x.of.slice(0,3).map(m=>box(draw(by[m].pic))):[box(draw(x.pic))];
 const cnt=k=>[ideas.filter(i=>i.s==k),ideas.filter(i=>i.also?.includes(k))],ks=Object.keys(D.subjects).map(k=>[k,...cnt(k)]).filter(a=>a[1].length).sort((a,b)=>b[1].length+b[2].length-a[1].length-a[2].length);
 const open0=Object.keys(D.subjects).filter(k=>D.subjects[k].want&&!ideas.some(i=>i.s==k||i.also?.includes(k)));
 const L=Y.learn&&D.subjects[Y.learn.s]?Y.learn:null,picks=(Y.picks||[]).filter(p=>by[p[0]]),w=(D.weeks||[])[0];
 $('you').firstChild.replaceChildren(...[
  h('div',{class:'hero'},h('div',{},h('h2',{},Y.title||'Nothing to say yet'),h('p',{class:'lead'},Y.lead||'Once your shares are sorted, this is where I tell you what they say about you.')),
   h('div',{class:'rows'},...ks.map(([k,own,near])=>h('button',{'aria-label':`${subj(k).name}: ${own.length} live here, ${near.length} lean on it`,onclick:()=>pickOne('#'+k)},h('span',{},subj(k).name),h('span',{class:'bar',style:`--c:${mix(subj(k).tone,'#ece6d8',.52)}`},...own.map(i=>h('i',{class:stage(i)})),...near.map(()=>h('i',{class:'also'}))))),ks.length?h('p',{class:'key'},h('i',{}),' lives there  ',h('i',{class:'also'}),' leans on it'):null,open0.length?chips(open0,'You named these too. Nothing saved there yet.'):null)),
  L?h('button',{class:'learn',onclick:()=>pickOne('#'+L.s)},h('b',{},L.title),h('span',{},L.why),h('u',{},'Go there')):null,
  Y.finds?.length?h('h3',{},'What I notice'):null,Y.finds?.length?h('div',{class:'find'},...Y.finds.map(a=>f(a[0],a[1]))):null,
  picks.length?h('h3',{},'If you want one to begin with'):null,picks.length?h('div',{class:'start'},...picks.map(p=>h('button',{onclick:()=>pickOne(p[0])},...pic(by[p[0]]),h('b',{},by[p[0]].title),h('small',{},p[1])))):null,
  all.length?h('h3',{},'What is in reach'):null,
  h('div',{class:'reach'},...Object.keys(REACH).map(k=>[k,all.filter(x=>x.reach==k).length]).filter(a=>a[1]).map(([k,c])=>h('button',{onclick:()=>only1(REACH[k][0],x=>x.reach==k)},h('b',{},String(c)),h('span',{},REACH[k][0],h('small',{},REACH[k][1]))))),
  all.length?h('h3',{},'What is growing'):null,
  h('div',{class:'reach'},...STAGES.map(([k,name])=>[k,name,st(k).length]).filter(a=>a[2]).map(([k,name,c])=>h('button',{onclick:()=>only1(name,x=>!x.loose&&stage(x)==k)},h('b',{},String(c)),h('span',{},{seed:'Seeds',sprout:'Sprouts',rooted:'Rooted',gone:'Let go'}[k],h('small',{},{seed:'Just saved. Maybe nothing, and that is fine.',sprout:'You came back to it, or you said it is alive.',rooted:'You have started making something from it.',gone:'Faded on the map, never deleted.'}[k]))))),
  w?h('p',{class:'foot'},'Last sorted on '+new Date(w.at).toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'})+'. '+w.text):null].filter(Boolean))}

// ---------- start: the app hands over the book, the loose shares and what was marked ----------
const kind=u=>/instagram/.test(u)?'Instagram reel':/youtu/.test(u)?'YouTube':/spotify/.test(u)?'Spotify':/(twitter|x)\.com/.test(u)?'X post':/reddit|redd\.it/.test(u)?'Reddit':/pin(terest|\.it)/.test(u)?'Pinterest':u.replace(/^https?:\/\/(www\.)?([^/]+).*$/,'$2');
const key=u=>{const m=/instagram\.com\/(?:[\w.]+\/)?(?:reel|reels|p|tv)\/([\w-]+)/i.exec(u||'');return m?'ig:'+m[1]:(u||'').replace(/[#?].*$/,'').replace(/\/$/,'').toLowerCase()};
let was='',t0;
function give(a){app=a;const b=a.book||{subjects:{},ideas:[],pairs:[]},sh=a.shares||[];D=b;marks=a.marks||{};
 const url=new Map(b.ideas.filter(i=>i.url).map(i=>[key(i.url),i])),from=new Map(b.ideas.filter(i=>i.from).map(i=>[i.from,i])),filed=new Map(b.ideas.map(i=>[i.id,{...i,n:1}])),loose=[];
 for(const x of sh){const f=from.get(x.id)||(x.url&&url.get(key(x.url)));if(f){filed.get(f.id).n=Math.max(1,x.n||1);if(!f.at)filed.get(f.id).at=0}else{const nm=x.url?kind(x.url):x.note;loose.push({id:'new-'+x.id,share:x.id,loose:true,s:LOOSE,also:[],at:x.at,n:x.n||1,title:nm.slice(0,90),short:nm.slice(0,24),note:x.url?x.note:'',url:x.url,pic:[],stage:'seed'})}}
 ideas=[...filed.values(),...loose.sort((p,q)=>q.at-p.at).slice(0,40)];pairs=b.pairs.filter(p=>p.of.every(o=>filed.has(o)));by={};for(const x of [...ideas,...pairs])by[x.id]=x;
 const sig=b.rev+'|'+ideas.map(i=>i.id).join()+'|'+W+'x'+H;
 if(sig!=was){const first=!was;was=sig;if(open&&open[0]!='#'&&!by[open]){open=null;$('card').classList.remove('up')}const v=view;if(v=='you')view='map';build(first);view=v}
 growth();if(view=='you')you();else if(open)refresh()}
const refresh=()=>{if(open[0]!='#'&&by[open]&&!by[open].loose)card(by[open],true)};
addEventListener('resize',()=>{clearTimeout(t0);t0=setTimeout(()=>{if(!app||(W==innerWidth&&Math.abs(H-innerHeight)<2))return;const kb=W==innerWidth&&document.activeElement?.tagName=='INPUT';if(kb)return;W=innerWidth;H=innerHeight;give(app)},160)});
window.Bed={give,go,tally,items,name:k=>subj(k).name,tone:k=>mix(subj(k).tone,'#ece6d8',.2),pic:x=>x.pic.length?box(draw(x.pic)):box(plant('seed'),'-24 -26 48 48')};
}
