'use strict';
const $=id=>document.getElementById(id),TAU=Math.PI*2,clamp=(x,l=0,h=1)=>Math.min(h,Math.max(l,x)),mix=(a,b,t)=>a+(b-a)*t;
const copy=x=>JSON.parse(JSON.stringify(x)),lerp=(a,b,t)=>a.map((x,i)=>mix(x,b[i],t));
const hulls=['Dragonfly','Monarch','Silk moth','Damselfly','Swallowtail','Wounded'];
function path(name,points,curve='Catmull',duration=4){
 return {name,points,curve,duration,speed:1,bank:29,mirror:false,random:0,events:[{progress:.39,action:'fire'},{progress:.74,action:'fire'}],count:3,interval:.32}
}
// Control points authored in hundredths of the viewport. These are independent
// routes, with separate curves and clocks for each wave's arrival and sortie.
const campaign=[
 ['Opaline Drift','Rivet Waltz','Cobalt Split'],
 ['Vesper Foundry','Amber Loom','Kite Relay'],
 ['Nacre Veil','Velvet Fold','Glass Harpoon'],
 ['Cinder Archive','Fault Lantern','Quarry Helix'],
 ['Ember Orrery','Kiln Spark','Flare Shuttle'],
 ['Rime Cathedral','Mirror Flume','Winter Chord'],
 ['Viridian Chorus','Mantis Pulse','Verdant Stitch'],
 ['Umbra Loom','Void Petal','Midnight Prism']
];
const strikes=[
 [[23,17],[12,45],[44,53],[67,28],[87,46],[61,76],[29,66],[8,81]],
 [[72,16],[96,31],[62,61],[29,44],[18,66],[47,81],[82,59],[105,73]],
 [[12,32],[40,13],[89,35],[63,52],[19,48],[38,73],[77,76],[102,51]],
 [[58,9],[20,23],[36,54],[81,49],[69,77],[34,67],[18,91]],
 [[83,30],[60,22],[57,55],[13,69],[30,77],[52,67],[69,37],[93,62]],
 [[54,27],[24,34],[19,64],[44,71],[78,38],[85,66],[49,55],[22,89]],
 [[15,27],[51,43],[77,18],[93,37],[64,74],[28,53],[12,68],[41,88]],
 [[66,11],[78,37],[36,60],[13,35],[8,62],[57,72],[79,54],[93,87]],
 [[39,11],[70,25],[28,58],[63,71],[85,52],[49,42],[12,79]],
 [[15,18],[20,61],[69,49],[84,24],[54,15],[35,39],[70,86],[97,65]],
 [[82,24],[37,13],[15,32],[62,52],[29,78],[14,62],[48,38],[86,68]],
 [[24,19],[45,39],[81,26],[82,54],[47,66],[52,40],[17,54],[36,85]],
 [[62,10],[89,43],[49,37],[26,61],[58,81],[81,58],[54,47],[10,79]],
 [[37,29],[14,55],[53,65],[64,27],[81,44],[73,74],[33,82],[9,38]],
 [[87,14],[46,22],[63,56],[27,69],[16,43],[41,53],[72,83],[95,50]],
 [[21,31],[42,16],[85,37],[36,52],[22,77],[76,65],[68,42],[9,60],[45,90]]
];
const landings=[
 [[-9,38],[29,43],[49,29],[31,11],[13,21],[36,33]],
 [[64,-9],[80,26],[53,41],[16,31],[28,17],[63,26]],
 [[108,44],[64,35],[29,47],[11,29],[56,17]],
 [[-8,17],[16,34],[56,19],[79,47],[37,37]],
 [[21,-7],[13,39],[56,27],[86,44],[75,17],[39,31]],
 [[109,26],[69,45],[28,19],[14,37],[56,40]],
 [[32,-9],[70,29],[39,43],[27,27],[79,17]],
 [[-9,48],[45,31],[62,11],[85,28],[43,45],[23,19]],
 [[111,13],[62,27],[73,47],[40,42],[19,18]],
 [[84,-8],[54,32],[22,18],[17,39],[65,49],[86,32]],
 [[-9,21],[28,12],[35,48],[61,37],[81,17],[50,22]],
 [[49,-9],[29,38],[62,49],[90,25],[52,15],[14,36]],
 [[108,48],[67,25],[40,43],[13,18],[51,31]],
 [[-8,34],[39,17],[70,38],[52,49],[28,32]],
 [[18,-8],[66,20],[28,42],[13,31],[43,21],[83,37]],
 [[109,19],[57,39],[80,49],[51,25],[25,38],[12,17]]
];
const presets=[...strikes,...landings].map((pts,i)=>{
 const k=i%16,attack=i<16;
 const name=campaign[k>>1][1+k%2]+(attack?' · Sweep':' · Ingress');
 const p=path(name,pts.map(([x,y])=>[x/100,y/100]),['Catmull','B-spline','Catmull','Bézier'][i%4],
   +(attack?4.3+.13*(k%6):2.36+.11*(k%7)).toFixed(2));
 p.events=attack?[{progress:.28+.025*(k%5),action:['fire','accelerate','track','burst'][k%4]},
 {progress:.63+.03*(k%4),action:k%3?'fire':'burst'}]:[];
 p.count=2+(k%3);p.interval=+(.19+.04*(k%6)).toFixed(2);p.bank=23+k%11;p.random=3+k%7;
 return p
});

function raw(p,t){
 const a=p.points,n=a.length;
 if(p.curve==='Bézier'){
  const z=t*Math.ceil((n-1)/3),i=3*Math.min(Math.ceil((n-1)/3)-1,Math.floor(z));
  let b=a.slice(i,i+4);while(b.length>1)b=b.slice(1).map((x,j)=>lerp(b[j],x,z-i/3));return b[0];
 }
 let bs=p.curve==='B-spline',z=t*(bs?n+1:n-1),i=Math.min(Math.floor(z),bs?n:n-2),u=z-i;
 if(bs)i--;
 const [A,B,C,D]=[-1,0,1,2].map(j=>a[clamp(i+j,0,n-1)]);
 if(p.curve==='Line')return lerp(B,C,u);
 return B.map((b,k)=>{
  let x=A[k],y=C[k],w=D[k];
  return bs?((1-u)**3*x+(4-6*u*u+3*u**3)*b+(1+3*u+3*u*u-3*u**3)*y+u**3*w)/6:
   b+.5*u*(y-x+u*(2*x-5*b+4*y-w+u*(3*(b-y)+w-x)))
 })
}
// Tabulate distance in actual playfield units, independent of display DPI.
function route(p,flip=false,variation=0){
 const pts=[],lengths=[0],steps=Math.max(240,p.points.length*14);
 let L=0;
 for(let j=0;j<=steps;j++){
  let [x,y]=raw(p,j/steps);
  x+=variation*.002*Math.sin(3*Math.PI*j/steps);
  const a=[(p.mirror!==flip?1-x:x)*700,y*900];
  if(j){const b=pts[j-1];L+=Math.hypot(a[0]-b[0],a[1]-b[1]);lengths.push(L)}
  pts.push(a)
 }
 function at(t){
  let d=clamp(t)*L,i=0,k=steps;
  while(k>i+1){let j=(i+k)>>1;if(lengths[j]>d)k=j;else i=j}
  return lerp(pts[i],pts[k],(d-lengths[i])/(lengths[k]-lengths[i]||1))
 }
 return {at,duration:p.duration/p.speed,pts,bank:p.bank,events:copy(p.events).sort((a,b)=>a.progress-b.progress)}
}
const layouts=['Gyre twins','Three lanterns','Tidal braid','Tilted orrery','Crown shards','Eclipse chain','Prism sails','Spindle drift'];
// Each flier lives on an independently phased rail. Coefficients are in game
// space. Rail motion continues while the flier attacks and during its return.
function station(s,w,t){
 const {rail:i,slot:j,pop:n}=s,h=w.layout,k=layouts.indexOf(h);
 const v=t*(.20+w.cols*.028)*w.pace,hand=i%2?-1:1,phase=w.seed*.67;
 const a=TAU*j/n+hand*v+phase+i*.47;
 const breath=1+.038*Math.sin(2.1*v+i+phase);
 let x,y;
 if(k===0||k===1||k===5){
   const tri=k===1;
   const cx=tri?[157,350,543][i]:[188,512][i];
   const cy=tri?[176,346,176][i]:k===5?[169,333][i]:[235,235][i];
   const rx=tri?95:k===5?126:121,ry=tri?105:k===5?106:151;
   const r=breath+(k===5?.08*Math.sin(3*a):.035*Math.cos(4*a));
   x=cx+r*rx*Math.cos(a);y=cy+r*ry*Math.sin(a);
 }else if(k===3){
   x=350+(i?142:282)*Math.cos(a)*breath;
   y=253+(i?73:171)*Math.sin(a)*breath+.16*(x-350);
 }else{
   const u=(j+.5)/n,theta=v*hand+u*TAU+phase;
   x=56+588*u+14*Math.sin(theta);
   const lambda=phase+v+u*(k===2?7:4.8);
   y=142+122*i+38*Math.sin(lambda)+10*Math.cos(theta*2.1);
   if(k===4)y+=26*Math.abs(Math.sin(2.7*lambda))-.115*(x-350);
   if(k===6){x+=19*Math.cos(3*u+v+i);y+=30*Math.cos(5*u+phase)}
   if(k===7){x+=9*Math.sin(lambda*1.7);y+=29*Math.sin(3*u+v)}
 }
 x+=8*Math.sin(v*1.8+phase);y+=8*Math.cos(1.55*v+phase);
 return {x,y,angle:Math.PI+.41*Math.sin(a+.47*v),bank:.53*Math.cos(a-.32*v)}
}
function slots(w){
 const list=[],k=layouts.indexOf(w.layout),rails=[2,3,3,2,3,2,3,3][k];
 const outer=Math.min(w.count,Math.ceil(w.count*.65));
 for(let id=0;id<w.count;id++){
  let rail=id%rails,slot=Math.floor(id/rails),pop=Math.ceil((w.count-rail)/rails);
  if(k===3){rail=+(id>=outer);slot=id-outer*rail;pop=rail?w.count-outer:outer}
  const type=w.type||(id===0||id===Math.ceil(w.count*.54)?4:1+(slot+rail+w.seed)%3);
  const s={rail,slot,pop,type};list.push({...s,...station(s,w,0)})
 }
 return list
}
function defaults(){
 return {paths:copy(presets),stages:campaign.map(([name,...names],i)=>({name,zone:i,waves:names.map((label,k)=>{
  const id=i*2+k,layout=[0,2,1,3,4,5,6,7,3,1,2,6,5,0,7,4][id];
  return {name:label,seed:id,layout:layouts[layout],count:[20,18,21,23,21,18,21,21,24,18,23,21,19,19,20,24][id],
    cols:3+(id*3)%8,type:0,entry:16+id,attack:id,follow:k?(id+7)%16:-1,pattern:(i+k)%3,
    objective:[0,1,0,2,1,0,2,0,0,1,0,2,0,1,2,0][id],aim:i>=3,tractor:true,
    hp:1+(i>5?1:0),pace:+(.92+i*.064).toFixed(2),fire:+(4.7-.33*i).toFixed(1),delay:+(3.45-i*.21).toFixed(1)}
 })}))}
}

const bounds={duration:[.5,16],speed:[.25,3],bank:[0,50],random:[0,35],count:[1,6],interval:[.05,1.5]};
const waveBounds={count:[1,45],cols:[3,10],type:[0,4],hp:[1,6],pace:[.5,2],fire:[.4,15],delay:[.6,10]};
function checkProject(d){
 const check=(v,msg='Invalid flight project')=>{if(!v)throw Error(msg)};
 const num=(x,a,b)=>Number.isFinite(x)&&x>=a&&x<=b, label=s=>typeof s==='string'&&s.trim()&&s.length<=42;
 check(d.paths.length>=1&&d.paths.length<=96&&d.stages.length>=1&&d.stages.length<=36);
 for(let p of d.paths){
  check(label(p.name)&&['Catmull','Bézier','B-spline','Line'].includes(p.curve)&&typeof p.mirror==='boolean');
  check(p.points.length>=2&&p.points.length<=96&&p.points.every(q=>q.length===2&&q.every(v=>num(v,-.5,1.5))));
  for(let k in bounds)check(num(p[k],...bounds[k]));
  check(Number.isInteger(p.count)&&p.events.length<=30&&p.events.every(e=>num(e.progress,0,1)&&['fire','burst','accelerate','track'].includes(e.action)));
 }
 for(let s of d.stages){
  check(label(s.name)&&Number.isInteger(s.zone)&&num(s.zone,0,7)&&s.waves.length&&s.waves.length<=12);
  for(let w of s.waves){
   check(label(w.name)&&Number.isInteger(w.seed)&&num(w.seed,0,9999));
   check(layouts.includes(w.layout));
   for(let k in waveBounds)check(num(w[k],...waveBounds[k]));
   for(let k of ['entry','attack','count','cols','type','hp'])check(Number.isInteger(w[k]));
   w.pattern??=0;w.objective??=0;w.follow??=-1;w.aim??=false;w.tractor??=true;
   check([0,1,2].includes(w.pattern)&&[0,1,2].includes(w.objective)&&Number.isInteger(w.follow)&&(w.follow===-1||d.paths[w.follow])&&typeof w.aim==='boolean'&&typeof w.tractor==='boolean');
   check(d.paths[w.entry]&&d.paths[w.attack]&&w.count<=45,'Invalid route or fleet size')
  }
 }
 return d
}

