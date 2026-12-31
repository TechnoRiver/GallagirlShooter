'use strict';
const audio={
 muted:false, buffers:{}, active:new Set(), last:{},
 unlock(){
  if(this.ctx){if(!this.muted)this.ctx.resume();return}
  if(!window.AudioContext)return;
  const c=this.ctx=new AudioContext(),lim=c.createDynamicsCompressor();
  this.vol=c.createGain();this.vol.gain.value=.47;this.vol.connect(lim).connect(c.destination);
  for(let [k,data] of Object.entries(clips)){
   const buf=Uint8Array.from(atob(data),v=>v.charCodeAt(0));
   c.decodeAudioData(buf.buffer).then(b=>this.buffers[k]=b).catch(console.warn)
  }
 },
 play(k,gain=.72){
  let c=this.ctx;if(!c||this.muted||!this.buffers[k]||c.currentTime-(this.last[k]??-1)<.046)return;
  this.last[k]=c.currentTime;
  let s=c.createBufferSource(),v=c.createGain();v.gain.value=gain;s.buffer=this.buffers[k];
  s.connect(v).connect(this.vol);s.start();this.active.add(s);s.onended=()=>this.active.delete(s);
 },
 stop(){for(let s of this.active)s.stop();this.active.clear()}
};
const rand=(a,b)=>mix(a,b,Math.random()),distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
let mode='play',state='ready',time=0,stage=0,wave=0,score=0,lives=3,record=0,project=defaults(),twin=false,testing=false;
try{record=+localStorage.opalsBest||0;if(localStorage.opalsData)project=checkProject(JSON.parse(localStorage.opalsData))}catch{}
const fleet=()=>project.stages[stage].waves[wave],keys=new Set();
let carrierGoal=false,volley=0,touchX=null,touchY=null,player,foes,shots,debris,flashes,memo='',notice=0,clock=0,nextDive,nextShot,ending=0,streak=0,chain=0,bonus=15000;
function message(s,t=1.4){memo=s;notice=t}
function addScore(n){
 score+=n;
 if(!testing&&score>record){record=score;try{localStorage.opalsBest=score}catch{}}
 if(score>=bonus){bonus+=15000;lives++;message('EXTRA LIFE');audio.play('extra_life')}
}
function assemble(demo=false){
 const w=fleet();foes=[];shots=[];debris=[];flashes=[];clock=0;ending=0;notice=0;
 volley=0;nextShot=3.4;nextDive=3.71+.21*Math.sin(w.seed);player={x:350,y:817,respawn:0,vx:0,vy:0,type:0,angle:0,bank:0,shield:demo?0:2,cd:0};
 const group=project.paths[w.entry];carrierGoal=slots(w).some(e=>e.type===4);
 slots(w).forEach((a,i)=>{
  const start=-(.157*a.slot+.206*a.rail+.048*Math.sin(i*1.7)**2)*group.speed/group.duration;
  const e={...a,ax:a.x,ay:a.y,id:i,hp:w.hp+(a.type===4?2:0),bank:0,angle:Math.PI,trail:[],flash:0,phase:'rank',cd:0};
  if(!demo){fly(e,group,'in',a.rail%2===1,start);e.hide=true}
  foes.push(e)
 });
 if(!demo){message(w.name.toUpperCase());audio.play(wave?'challenging_stage_start':'coin')}
}
function startGame(test=false){
 audio.unlock();testing=test;state='live';lives=3;score=0;bonus=15000;twin=false;streak=chain=0;
 if(!test)wave=0;
 assemble();refresh();
}
function fly(e,p,phase,mirror,t=0){
 e.path=route(p,mirror,rand(-p.random,p.random));e.phase=phase;e.prog=t;e.evt=0;e.factor=1;e.track=0;
 e.start=[e.x,e.y];e.trail=[];e.hide=t<0&&phase==='in'
}
// Rejoin the moving anchor by curving around the field instead of wrapping.
function wingman(){
 const a=clock*2.15;
 return {x:clamp(player.x+67*Math.cos(a),22,678),y:player.y-14+31*Math.sin(a)}
}
function returnHome(e){e.phase='home';e.start=[e.x,e.y];e.prog=0;e.track=0;e.trail=[];e.arc=(e.x>350?-1:1)*(77+24*Math.cos(e.id*1.12))}
function attack(){
 let w=fleet(),a=foes.filter(e=>e.phase==='rank'&&!e.captive).sort(()=>Math.random()-.5);
 if(!a.length)return;
 let carrier=a.find(e=>e.type===4&&!e.tried);
 if(w.tractor&&carrier&&!twin&&!foes.some(e=>e.captive||e.phase==='snare')&&player.shield<=0&&clock>6&&!carrier.tried){
  Object.assign(carrier,{phase:'snare',target:clamp(player.x,94,606),start:[carrier.x,carrier.y],prog:0,tried:true});audio.play('dive');return;
 }
 const odd=volley++%2===1;
 const p=project.paths[odd&&w.follow>=0?w.follow:w.attack],flip=w.pattern===1&&odd;
 a.slice(0,p.count).forEach((e,i)=>fly(e,p,'dive',w.pattern===2?i%2===1:flip,-i*p.interval*w.pace*p.speed/p.duration));
 audio.play('dive',.42)
}
function fire(e,spread=false){
 if(e.hide||e.y>player.y-23||e.x<0||e.x>700)return;
 const w=fleet(),aim=clamp(Math.atan2(player.x+(w.aim?(player.vx||0)*clamp((player.y-e.y)/620,0,.37):0)-e.x,player.y-e.y),-.76,.76),v=224*w.pace;
 for(let d of (spread?[-.31,0,.31]:[0]))shots.push({x:e.x,y:e.y+10,vx:v*Math.sin(aim+d),vy:v*Math.cos(aim+d),enemy:true,age:0,drift:(e.rail-1)*46+18*Math.sin(e.id)})
}

// Independent effect seed keeps the attack schedule independent of debris.
let fxSeed=2378197;
function fxRand(a,b){fxSeed=(Math.imul(1664525,fxSeed)+1013904223)>>>0;return mix(a,b,fxSeed/4294967296)}
function burst(e,kind='enemy'){
 const self=kind==='self',major=self||kind==='carrier',minor=['impact','shield','bomb'].includes(kind);
 const r=({self:141,carrier:116,enemy:77,impact:23,shield:27,bomb:39,escort:63})[kind];
 const duration=minor?.34:major?1.34:.93;
 const tint=['#98eaff','#ffc345','#ff705d','#c689ff','#58ffc9'][e.type]||'#ff763d';
 const rot=fxRand(0,TAU),vx=clamp((e.vx||0)*.13,-48,48),vy=clamp((e.vy||0)*.13,-35,35);
 let lobes=[{a:rot,delay:0,size:1,x:0,y:0}];
 for(let i=0;i<(minor?0:major?6:3);i++){
  let a=rot+i*2.4,d=r*fxRand(.26,.64);
  lobes.push({a:a+fxRand(-1,1),delay:.042+i*(major?.044:.033),size:fxRand(.32,.62),x:d*Math.sin(a),y:d*Math.cos(a)})
 }
 flashes.push({kind,tint,r,major,minor,x:e.x,y:e.y,age:0,duration,rot,lobes,vx,vy});
 if(flashes.length>18)flashes.shift();
 let count=minor?9:major?102:48;
 for(let i=0;i<count;i++){
  const a=fxRand(0,TAU),shard=!minor&&i%5===0,
        speed=fxRand(.8,1.18)*r*(shard?fxRand(.85,2.4):fxRand(1.45,6.4)),
        life=fxRand(.28,1)*duration*(shard?1.06:.68);
  debris.push({x:e.x,y:e.y,vx:vx+speed*Math.cos(a),vy:vy+speed*Math.sin(a),rot:a,
    spin:fxRand(-12,12),age:0,life,tint,shard,cold:(self||kind==='shield')&&i%3===1,
    size:shard?fxRand(2.2,major?9:6):fxRand(.6,1.97),drag:shard?1.1:fxRand(1.2,3.6)})
 }
 if(debris.length>900)debris.splice(0,debris.length-900)
}
function advanceEffects(dt){
 for(let d of debris){
  const decay=Math.exp(-dt*d.drag);
  d.x+=d.vx*dt;d.y+=d.vy*dt;d.vx*=decay;d.vy*=decay;d.age+=dt;d.rot+=dt*d.spin
 }
 debris=debris.filter(d=>d.age<d.life);
 for(let f of flashes){f.age+=dt;f.x+=dt*f.vx;f.y+=dt*f.vy}
 flashes=flashes.filter(f=>f.age<f.duration)
}
function hurt(capture){
 if(player.shield>0)return;
 const lostEscort=twin;
 if(capture){capture.captive=true;audio.play('fighter_captured');message('DRAGONFLY CAPTURED')}
 else{
  if(lostEscort)burst({...wingman(),type:0},'escort');else burst(player,'self');
  audio.play('player_death')
 }
 if(lostEscort){twin=false;refresh()}else lives--;
 streak=chain=0;player.shield=2.65;
 if(!lostEscort){
  player.respawn=capture?.34:.74;
  player.x=350;player.y=817;player.vx=player.vy=0;touchX=touchY=null
 }
 shots=shots.filter(s=>!s.enemy);
 if(lives<=0){state='over';notice=0;refresh()}
}
function moveEnemy(e,dt){
 let w=fleet(),s=w.pace*dt;
 const goal=station(e,w,clock),{x,y}=goal;
 let px=e.x,py=e.y,angle=goal.angle,bank=goal.bank;
 e.flash-=dt;
 if(e.phase==='rank'){e.x=x;e.y=y}
 else if(e.phase==='snare'){
  e.prog+=dt;
  let u=clamp(e.prog/1.03),hand=e.start[0]>350?-1:1;
  [e.x,e.y]=lerp(e.start,[e.target,460],u*u*(3-2*u));
  e.x=clamp(e.x+hand*94*Math.sin(Math.PI*u)+57*Math.sin((e.prog-1.03)*2.8)*u,82,618);
  e.y+=22*Math.sin(5*e.prog)*u;bank=.9*Math.cos(e.prog*3.2);angle=Math.PI+.23*bank;
  if(e.prog>.9&&!e.beaming){e.beaming=true;audio.play('tractor_beam')}
  if(e.prog>1.38&&e.prog<2.58&&Math.abs(player.x-e.x)<12+78*(player.y-e.y)/398&&player.shield<=0&&!twin){hurt(e);returnHome(e)}
  if(e.prog>2.66)returnHome(e)
 }else if(e.phase==='home'){
  e.prog+=s*.68;const f=clamp(e.prog);
  [e.x,e.y]=lerp(e.start,[x,y],f*f*(3-2*f));
  e.x+=Math.sin(f*Math.PI)**2*e.arc;e.y+=37*Math.sin(TAU*f)*Math.sin(Math.PI*f);
  if(f===1)e.phase='rank'
 }else{
  let p=e.path,entry=e.phase==='in';
  e.prog+=s*e.factor/p.duration;
  if(e.prog<0){if(!entry){e.x=x;e.y=y;e.start=[x,y]}return}
  let u=clamp(e.prog),q=p.at(u);
  if(e.hide){px=q[0];py=q[1];e.hide=false}
  if(entry){
   let f=clamp((u-.61)/.39);
   q[0]+=(e.rail-1)*42*Math.sin(Math.PI*u);
   q[1]+=24*Math.sin(TAU*u+e.id*.82);
   q=lerp(q,[x,y],f*f*(3-2*f))
  }
  else{let f=clamp(u/.18);q=lerp(e.start,q,f*f*(3-2*f))}
  if(e.track)e.offset=clamp((e.offset||0)+clamp(player.x-q[0]-(e.offset||0),-110*dt,110*dt),-155,155);
  [e.x,e.y]=q;if(e.track)e.x+=e.offset;
  while(e.evt<p.events.length&&p.events[e.evt].progress<=u){
   const {action}=p.events[e.evt++];
   if(action==='accelerate')e.factor=1.52;
   else if(action==='track'){e.track=1;e.offset=0}
   else fire(e,action==='burst')
  }
  if(u>=1){
   if(entry)e.phase='rank';
   else returnHome(e)
  }
 }
 if(e.phase!=='rank'&&e.phase!=='snare'&&Math.hypot(e.x-px,e.y-py)>.13){
  angle=Math.atan2(e.x-px,py-e.y);
  let turn=Math.atan2(Math.sin(angle-e.angle),Math.cos(angle-e.angle));
  bank=clamp(turn*3,-1,1)*(e.path?.bank??29)/30;
 }
 e.angle+=Math.atan2(Math.sin(angle-e.angle),Math.cos(angle-e.angle))*clamp(dt*17);
 e.bank=mix(e.bank,bank,clamp(dt*9));
 if(e.phase==='dive'&&e.prog>0){e.trail.push([e.x,e.y]);if(e.trail.length>19)e.trail.shift()}
}
function step(dt){
 time+=dt;clock+=dt;notice-=dt;
 if(state==='ready'){
  player.x=350+64*Math.sin(clock*.72);player.y=816+11*Math.sin(1.24*clock);
  player.bank=.42*Math.cos(clock*.72);
  for(let e of foes)Object.assign(e,station(e,fleet(),clock));
  return
 }
 const w=fleet();
 if(ending){player.shield=2}
 player.respawn=Math.max(0,player.respawn-dt);player.shield-=dt;player.cd-=dt;chain-=dt;if(chain<=0)streak=0;
 let dx=+keys.has('right')-keys.has('left');
 let dy=+keys.has('down')-keys.has('up');
 if(touchX!==null){dx=clamp((touchX-player.x)/48,-1,1);dy=clamp((clamp(touchY,620,844)-player.y)/40,-1,1)}
 if(player.respawn>0)dx=dy=0;
 // Inertial thrust in a two-dimensional defense strip.
 const thrust=1-Math.exp(-dt*15);
 player.vx=mix(player.vx,dx*427,thrust);player.vy=mix(player.vy,dy*338,thrust);
 player.x=clamp(player.x+player.vx*dt,33,667);
 player.y=clamp(player.y+player.vy*dt,620,844);
 player.bank=mix(player.bank,player.vx/456,dt*9);
 if((keys.has('fire')||touchX!==null)&&player.cd<=0&&player.respawn<=0){
  shots.push({x:player.x,y:player.y-31,vx:.13*player.vx,vy:-814,enemy:false,age:0});
  if(twin){let m=wingman();shots.push({x:m.x,y:m.y-17,vx:1.05*(player.x-m.x),vy:-728,enemy:false,age:0,escort:true})}
  player.cd=.153;audio.play('player_fire',.41)
 }
 if((nextDive-=dt)<=0){attack();nextDive=w.delay*(.92+.175*Math.cos(volley*2.38+w.seed))}
 if((nextShot-=dt)<=0){
  const pool=foes.filter(e=>e.phase==='rank');
  if(pool.length)fire(pool[Math.floor(Math.random()*pool.length)]);
  nextShot=w.fire
 }
 for(let e of foes){
  moveEnemy(e,dt);if(state==='over')return;
  if(!e.hide&&(distance(e,player)<32||twin&&distance(e,wingman())<26)&&player.shield<=0){hurt();if(state==='over')return;returnHome(e)}
 }
 for(let b of shots){
  b.age=(b.age||0)+dt;
  if(b.enemy){
   b.tail??=[];
   if(!b.tail.length||Math.hypot(b.x-b.tail.at(-1)[0],b.y-b.tail.at(-1)[1])>3.7){
    b.tail.push([b.x,b.y]);if(b.tail.length>10)b.tail.shift()
   }
   b.x+=b.drift*Math.sin(b.age*7.3)*dt
  }
  b.x+=b.vx*dt;b.y+=b.vy*dt;
  if(b.enemy){
   if((Math.abs(player.x-b.x)<17&&Math.abs(player.y-b.y)<21)||twin&&distance(b,wingman())<16){b.dead=true;burst(b,player.shield>0?'shield':'bomb');hurt();if(state==='over')return}
   continue
  }
  for(let e of foes){
   if(e.hide||e.dead||distance(e,b)>(e.type===4?33:25))continue;
   b.dead=true;e.flash=.1;
   if(--e.hp>0){burst(b,'impact');audio.play('boss_hit')}
   else{
    e.dead=true;burst(e,e.type===4?'carrier':'enemy');audio.play(e.type===1?'explosion_yellow_enemy':'explosion_red_enemy');
    streak++;chain=1.4;addScore((e.type===4?360:e.phase==='rank'?90:160)*Math.min(4,1+Math.floor(streak/4)));
    if(e.captive){twin=true;refresh();message('RESCUED   /   ORBITAL ESCORT');audio.play('rescue')}
   }
   break
  }
 }
 shots=shots.filter(b=>!b.dead&&b.y>-30&&b.y<930&&b.x>-12&&b.x<712);
 foes=foes.filter(e=>!e.dead);
 advanceEffects(dt);
 if((w.objective===1&&carrierGoal&&!foes.some(e=>e.type===4))||(w.objective===2&&clock>=30))foes.length=0;
 if(!foes.length){
  if(!ending){ending=1.65;shots=[];addScore(500);message('WAVE CLEAR   +500')}
  if((ending-=dt)<=0){
   if(testing){state='won';refresh();return}
   if(++wave>=project.stages[stage].waves.length){wave=0;if(stage+1===project.stages.length){state='won';refresh();return}stage++}
   assemble();refresh()
  }
 }
}

