/* Map engine. All coordinates are British National Grid metres (EPSG:27700). */
(function(){
const {m:ROWS,p:PLACES,sky:SKY}=DATA, S=Object.assign({inset:4},STYLE);
const CAT=['Climbed together','Both climbed it, separately','Oliver only','Dad only','Neither yet'];
const HILLS=ROWS.map((r,i)=>({n:r[0],c:r[1],e:r[2],N:r[3],h:r[4],rank:ROWS.findIndex(q=>q[4]===r[4])+1,i})).sort((a,b)=>b.N-a.N);
const $=i=>document.getElementById(i), box=$('map'), cv=$('cv'), g=cv.getContext('2d'), card=$('card');
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const on=[1,1,1,1,1]; let sel=null, W=0,H=0,dpr=1, V={e:242000,n:826000,k:700}, raf=0, booted=false;
const LAY={rail:0,towns:0,names:1,grid:1};try{Object.assign(LAY,JSON.parse(localStorage.getItem('munro-layers')||'{}'))}catch(e){}
S.lay=STYLE.lay=LAY;const L_=window.LAYERS||{rail:[],stations:[],towns:[]};
const RAIL=L_.rail.map(a=>{let x0=1e9,x1=0,y0=1e9,y1=0;for(let i=0;i<a.length;i+=2){x0=Math.min(x0,a[i]);x1=Math.max(x1,a[i]);y0=Math.min(y0,a[i+1]);y1=Math.max(y1,a[i+1])}return{a,x0,x1,y0,y1}});
const TOWNS=L_.towns.map(t=>({n:t[0],e:t[1],N:t[2],r:4,k:'town'}));
function rail(e0,e1,n0,n1){const k=V.k,big=k<330;g.beginPath();for(const q of RAIL){if(q.x1<e0||q.x0>e1||q.y1<n0||q.y0>n1)continue;let px=1e9,py=1e9;const a=q.a;
    for(let i=0;i<a.length;i+=2){const x=X(a[i]),y=Y(a[i+1]);if(i&&i<a.length-2&&Math.abs(x-px)+Math.abs(y-py)<1.2)continue;i?g.lineTo(x,y):g.moveTo(x,y);px=x;py=y}}
  g.lineCap='butt';g.lineJoin='round';g.strokeStyle='rgba(255,253,244,.8)';g.lineWidth=big?5.4:3.4;g.stroke();g.strokeStyle='#16181d';g.lineWidth=big?3.4:1.6;g.stroke();
  if(big){g.strokeStyle='#fff';g.lineWidth=1.5;g.setLineDash([7,7]);g.stroke();g.setLineDash([])}}
function stations(e0,e1,n0,n1){if(V.k>330)return;const s=V.k<120?4.2:3;for(const q of L_.stations){if(q[1]<e0||q[1]>e1||q[2]<n0||q[2]>n1)continue;const x=X(q[1]),y=Y(q[2]);g.beginPath();g.arc(x,y,s,0,7);g.fillStyle='#fff';g.fill();g.lineWidth=2;g.strokeStyle='#16181d';g.stroke();
    if(V.k<130&&!named.has(q[0])){g.font=`600 12px ${S.font.town}`;g.textBaseline='middle';g.textAlign='left';const t=q[0]+' station',w=g.measureText(t).width;for(const[a,b]of[[x+8,y],[x-8-w,y],[x-w/2,y+15],[x-w/2,y-15]])if(a>S.inset&&a+w<W-S.inset&&free(a-1,b-7,a+w+1,b+7)){used.push([a-1,b-7,a+w+1,b+7]);text(t,a,b+.5,S.town,S.lhalo,3);break}}}}
const LV={b:{px:1024,m:50},c:{px:1536,m:25}}, have=new Set(TILES), img={};
function tile(id){let t=img[id];if(!t){t=img[id]=new Image();t.decoding='async';t.onload=()=>{t.ok=1;draw()};t.src='munros-assets/t/'+id+'.webp'}return t}
const X=e=>W/2+(e-V.e)/V.k, Y=n=>H/2-(n-V.n)/V.k;
const pad=()=>S.pad?S.pad(W,H):[16,16,16,16];           // top right bottom left
const maxK=()=>Math.min(346000/H, Math.max(380000/W,346000/H));
function clamp(){V.k=Math.min(maxK(),Math.max(7,V.k));
  const h=H/2*V.k;V.n=Math.max(652000+h,Math.min(998000-h,V.n));V.e=Math.max(90000,Math.min(395000,V.e))}
function fit(e0,n0,e1,n1){const p=pad(),w=W-p[1]-p[3],h=H-p[0]-p[2];const k=Math.max((e1-e0)/w,(n1-n0)/h);
  return{k,e:(e0+e1)/2+(p[1]-p[3])/2*k,n:(n0+n1)/2+(p[0]-p[2])/2*k}}
const home=()=>fit(139000,697000,347000,955000);
function gref(e,n){const L='ABCDEFGHJKLMNOPQRSTUVWXYZ',a=Math.floor(e/1e5),b=Math.floor(n/1e5);
  const l1=(19-b)-(19-b)%5+Math.floor((a+10)/5),l2=(19-b)*5%25+a%5,f=v=>String(Math.floor(v%1e5/100)).padStart(3,'0');return L[l1]+L[l2]+' '+f(e)+' '+f(n)}
const size=()=>{const z=Math.log2(900/V.k);return Math.max(8,Math.min(24,9+z*2.6))*(W<520?.92:1)};
function tri(x,y,s,c,o){ // centroid sits exactly on the summit
  const h=s*.92,t=y-h*2/3,b=y+h/3,P=()=>{g.beginPath();g.moveTo(x,t);g.lineTo(x+s/2,b);g.lineTo(x-s/2,b);g.closePath()};
  g.lineJoin='round';P();g.lineWidth=o.halo;g.strokeStyle=S.halo;g.stroke();
  if(c===1){g.fillStyle=S.cat[2];P();g.fill();g.beginPath();g.moveTo(x,t);g.lineTo(x+s/2,b);g.lineTo(x,b);g.closePath();g.fillStyle=S.cat[3];g.fill()}
  else{g.fillStyle=S.cat[c];P();g.fill()}
  P();g.lineWidth=o.line;g.strokeStyle=S.edges&&S.edges[c]||S.edge;g.stroke()}
let used=[],named=new Set();
const free=(a,b,c,d)=>{for(const u of used)if(a<u[2]&&c>u[0]&&b<u[3]&&d>u[1])return false;return true};
function text(s,x,y,col,halo,hw){g.lineJoin='round';if(hw){g.lineWidth=hw;g.strokeStyle=halo;g.strokeText(s,x,y)}g.fillStyle=col;g.fillText(s,x,y)}
function label(p){const k=V.k,x=X(p.e),y=Y(p.N),F=S.font;if(x<-80||y<-30||x>W+80||y>H+30)return;
  g.textBaseline='middle';
  if(p.k==='town'){const T=LAY.towns;if(p.r===1?k>950:p.r===2?k>(T?900:380):p.r===3?k>(T?520:170):k>330)return;const fs=p.r===1?13:12;g.font=`${p.r===1?600:500} ${fs}px ${F.town}`;const w=g.measureText(p.n).width;
    for(const side of[1,-1]){const a=side>0?x+6:x-6-w;if(free(a-2,y-8,a+w+2,y+8)&&a>S.inset&&a+w<W-S.inset){used.push([a-2,y-8,a+w+2,y+8]);g.fillStyle=S.town;g.beginPath();g.arc(x,y,p.r===1?3:2.4,0,7);g.fill();g.lineWidth=1.2;g.strokeStyle=S.lhalo;g.stroke();g.textAlign='left';text(p.n,a,y+.5,S.town,S.lhalo,3);named.add(p.n);return}}return}
  if(p.k==='loch'){const fs=p.r===1?13:12;g.font=`italic 500 ${fs}px ${F.water}`;const w=g.measureText(p.n).width;if(p.L/k<w*.8)return;
    const a=p.a*Math.PI/180,bw=Math.abs(Math.cos(a))*w/2+7,bh=Math.abs(Math.sin(a))*w/2+7;if(!free(x-bw,y-bh,x+bw,y+bh))return;used.push([x-bw,y-bh,x+bw,y+bh]);
    g.save();g.translate(x,y);g.rotate(a);g.textAlign='center';text(p.n,0,.5,S.water,S.whalo,3);g.restore();return}
  const sea=p.k==='sea';if(sea?(p.r===2?k>420:p.r===3&&k>220):(k>480||p.r===2&&k>300||p.r===3&&k>120||k<(p.r===1?90:p.r===2?45:22)))return;
  const fs=sea?(p.r===1?16:13):p.r===1?17:14;g.font=`${sea?'italic 500':S.areaW||600} ${fs}px ${sea?F.water:F.area}`;if('letterSpacing'in g)g.letterSpacing=(sea?1:2.5)+'px';
  const w=g.measureText(p.n).width;g.textAlign='center';if(x-w/2>S.inset&&x+w/2<W-S.inset&&free(x-w/2-4,y-11,x+w/2+4,y+11)&&(!sea||x-w/2>4&&x+w/2<W-4)){used.push([x-w/2-4,y-11,x+w/2+4,y+11]);text(p.n,x,y,sea?S.sea:S.area,sea?S.shalo:S.lhalo,sea?0:3.5)}
  if('letterSpacing'in g)g.letterSpacing='0px'}
function render(){raf=0;if(!W)return;clamp();g.setTransform(dpr,0,0,dpr,0,0);g.fillStyle=S.bg;g.fillRect(0,0,W,H);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
  const a=tile('a0-0');if(a.ok)g.drawImage(a,X(50000),Y(1000000),380000/V.k,350000/V.k);
  const e0=V.e-W/2*V.k,e1=V.e+W/2*V.k,n0=V.n-H/2*V.k,n1=V.n+H/2*V.k,r=V.k/dpr;
  for(const l of['b','c']){if(l==='b'&&r>150||l==='c'&&r>36)continue;const m=LV[l].px*LV[l].m;
    for(let R=Math.max(0,Math.floor((1e6-n1)/m));R<=(1e6-n0)/m;R++)for(let C=Math.max(0,Math.floor((e0-5e4)/m));C<=(e1-5e4)/m;C++){const id=l+C+'-'+R;if(!have.has(id))continue;const t=tile(id);if(!t.ok)continue;
      const x=Math.round(X(5e4+C*m)*dpr)/dpr,y=Math.round(Y(1e6-R*m)*dpr)/dpr,mm=LV[l].m,x2=Math.round(X(5e4+C*m+t.naturalWidth*mm)*dpr)/dpr,y2=Math.round(Y(1e6-R*m-t.naturalHeight*mm)*dpr)/dpr;g.drawImage(t,x,y,x2-x,y2-y)}}
  if(LAY.rail)rail(e0,e1,n0,n1);
  if(S.under)S.under(g,{X,Y,W,H,V,e0,e1,n0,n1});
  used=S.reserve?S.reserve(W,H):[];named.clear();const s=size(),vis=HILLS.filter(h=>on[h.c]);
  const at=vis.map(h=>[h,X(h.e),Y(h.N)]).filter(q=>q[1]>-20&&q[2]>-20&&q[1]<W+20&&q[2]<H+20);
  if(!card.hidden){const b=card.getBoundingClientRect(),o=box.getBoundingClientRect();used.push([b.left-o.left-4,b.top-o.top-4,b.right-o.left+4,b.bottom-o.top+4])}
  const names=V.k<150;for(const q of at)used.push([q[1]-s/2,q[2]-s*.62,q[1]+s/2,q[2]+s*.32]);
  if(LAY.names)PLACES.filter(p=>p.k==='town'&&p.r===1||p.k==='sea').forEach(label);
  const nm=[];if(names){g.font=`600 13px ${S.font.hill}`;for(const q of at.slice().sort((a,b)=>(b[0]===sel)-(a[0]===sel)||b[0].h-a[0].h)){const t=q[0].n.replace(/ \(.*\)/,'')+(V.k<55?'  '+q[0].h:''),w=g.measureText(t).width;
      for(const[dx,dy]of[[s/2+4,0],[-s/2-4-w,0],[-w/2,s*.32+10],[-w/2,-s*.62-9]]){const x=q[1]+dx,y=q[2]+dy;if(x>S.inset&&x+w<W-S.inset&&free(x-1,y-7,x+w+1,y+7)){used.push([x-1,y-7,x+w+1,y+7]);nm.push([t,x,y]);break}}}}
  if(LAY.names||LAY.towns)PLACES.filter(p=>p.k==='town'&&(p.r>1||!LAY.names)).sort((a,b)=>a.r-b.r).forEach(label);
  if(LAY.towns)TOWNS.forEach(label);
  if(LAY.rail)stations(e0,e1,n0,n1);
  if(LAY.names)PLACES.filter(p=>p.k==='loch'||p.k==='area').forEach(label);
  const o={halo:s>13?4:2.6,line:s>13?1.3:.9};for(const q of at)if(q[0]!==sel)tri(q[1],q[2],s,q[0].c,o);
  if(names){g.font=`600 13px ${S.font.hill}`;g.textAlign='left';g.textBaseline='middle';for(const[t,x,y]of nm)text(t,x,y+.5,S.hill,S.lhalo,3.4)}
  if(V.k<40){g.fillStyle=S.edge;for(const q of at){g.beginPath();g.arc(q[1],q[2],1.6,0,7);g.fill()}}
  if(sel){const x=X(sel.e),y=Y(sel.N);g.beginPath();g.arc(x,y-s*.1,s*1.15,0,7);g.lineWidth=5;g.strokeStyle=S.halo;g.stroke();g.lineWidth=2.4;g.strokeStyle=S.edge;g.stroke();tri(x,y,s*1.25,sel.c,o)}
  if(S.over)S.over(g,{X,Y,W,H,V,e0,e1,n0,n1});scale();if(window.sky)window.sky(e0,e1)}
const draw=()=>{raf=raf||requestAnimationFrame(render)};
function scale(){const el=$('scale');if(!el)return;const t=[1,2,5,10,20,50,100].filter(v=>v*1000/V.k<=110).pop()||1;el.style.width=t*1000/V.k+'px';el.textContent=t+' km'}
let an=0;function go(to,ms=520){cancelAnimationFrame(an);const f={...V},t0=performance.now();if(still||!ms){Object.assign(V,to);return draw()}
  const st=t=>{const u=Math.min(1,(t-t0)/ms),q=u<.5?4*u**3:1-(-2*u+2)**3/2;V.k=f.k*(to.k/f.k)**q;V.e=f.e+(to.e-f.e)*q;V.n=f.n+(to.n-f.n)*q;draw();if(u<1)an=requestAnimationFrame(st)};an=requestAnimationFrame(st)}
function zoom(f,x=W/2,y=H/2,ms){const k=Math.min(maxK(),Math.max(7,V.k*f)),e=V.e+(x-W/2)*V.k,n=V.n-(y-H/2)*V.k,to={k,e:e-(x-W/2)*k,n:n+(y-H/2)*k};go(to,ms)}
const ord=n=>n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th');
function pick(h,fly){sel=h;if(!h){card.hidden=true;return draw()}
  card.hidden=false;$('cn').textContent=h.n;$('cs').textContent=CAT[h.c];$('ci').innerHTML=svg(h.c,22);
  $('ch').textContent=h.h+' m';$('cf').textContent=Math.round(h.h/.3048).toLocaleString('en-GB')+' ft';$('cg').textContent=gref(h.e,h.N);$('cr').textContent=ord(h.rank)+' highest';
  if(fly)go({e:h.e,n:h.N-(W<600?H*.12:0)*60,k:Math.min(V.k,60)},700);else draw()}
function svg(c,s){const[a,b]=c===1?[S.cat[2],S.cat[3]]:[S.cat[c],S.cat[c]];return`<svg width="${s}" height="${s}" viewBox="0 0 22 22" aria-hidden="true"><path d="M11 2 2 20h9z" fill="${a}"/><path d="M11 2v18h9z" fill="${b}"/><path d="M11 2 20 20H2z" fill="none" stroke="${S.edge}" stroke-width="1.6" stroke-linejoin="round"/></svg>`}
const count=[0,0,0,0,0];HILLS.forEach(h=>count[h.c]++);
$('cats').innerHTML=['Together','Both, apart','Oliver only','Dad only','Neither'].map((t,i)=>`<button type="button" id="cat${i}" aria-pressed="true">${svg(i,20)}<b>${count[i]}</b><span>${t}</span></button>`).join('');
count.forEach((_,i)=>$('cat'+i).onclick=()=>{on[i]^=1;$('cat'+i).setAttribute('aria-pressed',!!on[i]);if(sel&&!on[sel.c])pick(null);draw()});
document.querySelectorAll('[data-n]').forEach(el=>{const v={done:282-count[4],left:count[4],oliver:count[0]+count[1]+count[2],dad:count[0]+count[1]+count[3]}[el.dataset.n];el.textContent=v});
$('zi').onclick=()=>zoom(.5,W/2,H/2,300);$('zo').onclick=()=>zoom(2,W/2,H/2,300);$('zh').onclick=()=>{pick(null);go(home())};$('cx').onclick=()=>pick(null);
for(const k in LAY){const c=$('l-'+k);if(!c)continue;c.checked=!!LAY[k];c.onchange=()=>{LAY[k]=+c.checked;try{localStorage.setItem('munro-layers',JSON.stringify(LAY))}catch(e){}draw()}}
const lb=$('zl');if(lb){const P=$('layers'),set=o=>{P.classList.toggle('open',o);lb.setAttribute('aria-expanded',o)};lb.onclick=()=>set(!P.classList.contains('open'));$('lx').onclick=()=>{set(false);lb.focus()};cv.addEventListener('pointerdown',()=>set(false));P.onkeydown=e=>{if(e.key==='Escape'){set(false);lb.focus()}}}
/* search */
const q=$('q'),res=$('res'),norm=s=>s.normalize('NFD').replace(/[^a-z]/gi,'').toLowerCase();let hits=[],hi=0;
function show(){const v=norm(q.value);hits=v?HILLS.filter(h=>norm(h.n).includes(v)).sort((a,b)=>norm(b.n).startsWith(v)-norm(a.n).startsWith(v)||b.h-a.h).slice(0,6):[];hi=0;paint()}
function paint(){res.hidden=!q.value;res.innerHTML=hits.length?hits.map((h,i)=>`<button type="button" role="option" aria-selected="${i===hi}" data-i="${i}">${svg(h.c,16)}<span>${h.n}</span><i>${h.h} m</i></button>`).join(''):'<p>No Munro by that name</p>'}
function take(h){if(!h)return;if(!on[h.c])$('cat'+h.c).click();q.value='';res.hidden=true;q.blur();pick(h,true)}
q.oninput=show;q.onkeydown=e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();hi=(hi+(e.key==='ArrowDown'?1:-1)+hits.length)%(hits.length||1);paint()}else if(e.key==='Enter'){e.preventDefault();take(hits[hi])}else if(e.key==='Escape'){q.value='';res.hidden=true}};
res.onpointerdown=e=>{const b=e.target.closest('[data-i]');if(b){e.preventDefault();take(hits[+b.dataset.i])}};q.onblur=()=>setTimeout(()=>res.hidden=true,150);
/* pointer, wheel and keyboard */
const P=new Map();let moved=0,last=null,tap=0;
const near=(x,y,r)=>{let b=null,d=r;for(const h of HILLS)if(on[h.c]){const t=Math.hypot(X(h.e)-x,Y(h.N)-size()*.1-y);if(t<d){d=t;b=h}}return b};
const xy=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
const state=()=>{const a=[...P.values()];return a.length>1?{x:(a[0][0]+a[1][0])/2,y:(a[0][1]+a[1][1])/2,d:Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1])}:{x:a[0][0],y:a[0][1],d:0}};
cv.onpointerdown=e=>{cancelAnimationFrame(an);cv.setPointerCapture(e.pointerId);P.set(e.pointerId,xy(e));if(P.size===1)moved=0;last=state()};
cv.onpointermove=e=>{if(!P.has(e.pointerId)){const h=e.pointerType==='mouse'&&near(...xy(e),12);cv.style.cursor=h?'pointer':'grab';cv.title=h?h.n:'';return}
  P.set(e.pointerId,xy(e));const s=state();moved+=Math.hypot(s.x-last.x,s.y-last.y)+Math.abs(s.d-last.d);if(moved<5)return;
  const e0=V.e+(last.x-W/2)*V.k,n0=V.n-(last.y-H/2)*V.k;if(s.d&&last.d)V.k=Math.min(maxK(),Math.max(7,V.k*last.d/s.d));V.e=e0-(s.x-W/2)*V.k;V.n=n0+(s.y-H/2)*V.k;last=s;cv.style.cursor='grabbing';draw()};
cv.onpointerup=cv.onpointercancel=e=>{const p=xy(e),one=P.size===1;P.delete(e.pointerId);if(P.size)last=state();
  if(e.type==='pointerup'&&one&&moved<5){const h=near(...p,e.pointerType==='mouse'?14:24),t=performance.now();if(h)pick(h);else if(t-tap<320){zoom(.45,...p,300);tap=0}else{tap=t;pick(null)}}};
cv.addEventListener('wheel',e=>{e.preventDefault();cancelAnimationFrame(an);zoom(Math.exp(Math.max(-60,Math.min(60,e.deltaY))*(e.ctrlKey?.012:.0045)),...xy(e),0)},{passive:false});
cv.onkeydown=e=>{const d=W*.15*V.k,m={ArrowLeft:[-d,0],ArrowRight:[d,0],ArrowUp:[0,d],ArrowDown:[0,-d]}[e.key];if(m){e.preventDefault();go({k:V.k,e:V.e+m[0],n:V.n+m[1]},180)}else if(e.key==='+'||e.key==='=')zoom(.6,W/2,H/2,200);else if(e.key==='-')zoom(1.7,W/2,H/2,200);else if(e.key==='Escape')pick(null)};
const size_=()=>{const w=box.clientWidth,h=box.clientHeight;if(!w||!h)return;const first=!booted;W=w;H=h;dpr=Math.min(3,devicePixelRatio||1);cv.width=W*dpr;cv.height=H*dpr;if(first){booted=true;Object.assign(V,home())}render()};
const ro=new ResizeObserver(size_);ro.observe(box);size_();if(document.fonts)document.fonts.ready.then(draw);
window.MAP={V,HILLS,go,pick,draw,home,X,Y,gref,SKY,on,S,render,get sel(){return sel}};
})();
