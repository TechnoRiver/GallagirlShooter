const fs=require('fs'),assert=require('assert');
const f=['sky','routes','game'].map(x=>fs.readFileSync(__dirname+'/../src/'+x+'.js','utf8')).join('\n');
const main=`
const localStorage={};function refresh(){}
audio.play=()=>{};audio.unlock=()=>{};
let seed=12345;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
project=checkProject(defaults());checkProject(JSON.parse(JSON.stringify(project)));
assert.deepStrictEqual(project,JSON.parse(fs.readFileSync(__dirname+'/../Default-flight-project.json','utf8')));
const waves=project.stages.flatMap(s=>s.waves);
assert.strictEqual(new Set([...project.stages,...waves].map(s=>s.name)).size,24);
assert.strictEqual(new Set(waves.flatMap(w=>[w.attack,w.entry])).size,32);
assert.strictEqual(new Set(waves.map(w=>w.layout)).size,8);
const signatures=new Set();
for(let w of waves){
 let ss=slots(w);
 for(let tick=0;tick<120;tick++){
  const pos=ss.map(s=>station(s,w,tick*.32));
  for(let i=0;i<pos.length;i++){
   const {x,y}=pos[i];assert(x>32&&x<668&&y>32&&y<540);
   for(let j=0;j<i;j++)assert(distance(pos[i],pos[j])>48);
  }
 }
}
for(let p of project.paths){
 let trace=Array.from({length:64},(_,i)=>i/63).map(t=>raw(p,t).map(n=>Math.round(n*1000)));
 let sig=JSON.stringify(trace);
 assert(!signatures.has(sig));signatures.add(sig);

 let r=route(p),q=route(p,true);
 for(let i=0;i<=100;i++){
  let a=r.at(i/100),b=q.at(i/100);
  assert(a.every(Number.isFinite)&&Math.abs(a[0]+b[0]-700)<1e-4)
 }
}
for(stage=0;stage<8;stage++)for(wave=0;wave<2;wave++){
 startGame(true);lives=500;let phases=new Set();
 for(let i=0;i<2400;i++){
  step(1/120);
  for(let e of foes){
   phases.add(e.phase);
   assert([e.x,e.y,e.angle,e.bank].every(Number.isFinite));
  }
  assert(shots.length<1000);
 }
 assert(phases.has("rank")&&phases.has("dive"));
 console.log(stage,wave,Array.from(phases).join(" "),lives)
}
stage=wave=0; startGame(true); player.shield=0;let e=foes.find(e=>e.type===4);
hurt(e);assert(lives===2&&e.captive);e.hp=1;e.hide=false;e.phase='rank';foes=[e];shots=[{x:e.x,y:e.y,vx:0,vy:0}];step(1/120);assert(twin===true&&foes.length===0);
for(let i=0;i<240;i++)step(1/120);assert(state==='won');
startGame(false);
for(let i=0;i<16;i++){
 foes=[];for(let j=0;j<201;j++)step(1/120)
}
assert(state==='won');console.log("all stages passed");
stage=wave=0;startGame(true);
player.shield=0;
player.x=214;player.y=700;
hurt();
assert.strictEqual(lives,2);assert.strictEqual(flashes[0].x,214);
assert.strictEqual(flashes[0].kind,'self');assert(flashes[0].lobes.length>3);
keys.add("fire");
for(let k=0;k<82;k++)step(1/120);
assert(player.respawn>0&&!shots.some(b=>!b.enemy));
for(let k=0;k<10;k++)step(1/120);
assert(player.respawn===0&&shots.some(b=>!b.enemy));
keys.clear();
player.shield=0;lives=1;hurt();
assert.strictEqual(state,"over");assert(flashes.some(f=>f.kind==="self"));
for(let i=0;i<240;i++)advanceEffects(1/120);
assert(!debris.length&&!flashes.length);
for(let i=0;i<25;i++)burst(player,"carrier");
assert(debris.length<=900&&flashes.length<=18);
console.log("effects, respawn and final hit passed");
`;eval(f+main);
