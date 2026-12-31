'use strict';
let editScale=.78,snap=false;
let pathIndex=0,progress=.31,playing=false,selected=-1,grabbing=false,atlas=[],past=[],future=[],toastTimer,zoneBefore=0;
const active=()=>project.paths[pathIndex];
const fmt=n=>String(n).padStart(2,'0');
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function toast(s){$('toast').textContent=s;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').textContent='',3100)}
function save(){try{localStorage.opalsData=JSON.stringify(project)}catch{toast('Browser storage unavailable. Export a JSON copy.')}}
function stash(){past.push(JSON.stringify([project,pathIndex,stage,wave]));if(past.length>45)past.shift();future=[]}
function undo(from,to){
 if(!from.length)return;to.push(JSON.stringify([project,pathIndex,stage,wave]));
 [project,pathIndex,stage,wave]=JSON.parse(from.pop());selected=-1;save();refresh()
}
function select(id,list,n,label){
 return '<label>'+label+'<select id="'+id+'">'+list.map((s,i)=>'<option value="'+i+'" '+(i===n?'selected':'')+'>'+esc(s)+'</option>').join('')+'</select></label>'
}
function slider(id,title,v,a,b,step=1,s=''){
 return '<label><div class="line">'+title+'<output id="'+id+'O">'+v+s+'</output></div><input type="range" id="'+id+'" min="'+a+'" max="'+b+'" step="'+step+'" value="'+v+'"></label>'
}
function bind(id,fn){$(id).onclick=fn}
function choose(id,fn){$(id).onchange=()=>fn(+$(id).value)}
function edit(id,fn){choose(id,x=>{stash();fn(x);save();refresh()})}
function slide(id,obj,key,s=''){
 const el=$(id);el.onpointerdown=stash;el.onkeydown=ev=>{if(!ev.repeat)stash()};
 el.oninput=()=>{obj[key]=+el.value;$(id+'O').textContent=el.value+s;
 if(mode==='paths')rebuild();
 save()}
}
function action(s){
 if(s==='live'){state='paused';audio.stop();keys.clear();touchX=touchY=null}
 else if(s==='paused'){state='live';audio.unlock()}
 else{startGame(testing);return}
 refresh()
}
function ready(){
 state='ready';testing=twin=false;score=0;lives=3;wave=0;audio.stop();keys.clear();touchX=touchY=null;assemble(true)
}
function menu(target){
 if(target===mode)return;
 if(mode==='play'){zoneBefore=stage;if(state==='live'){state='paused';audio.stop()}}
 mode=target;playing=false;selected=-1;keys.clear();touchX=touchY=null;
 if(mode==='play'){stage=clamp(zoneBefore,0,project.stages.length-1);ready()}
 refresh()
}
const labels={ready:'Start game',live:'Pause',paused:'Resume',won:'Play again',over:'Retry'};
function arcade(){
 const a=project.stages[stage],w=fleet();
 $('left').innerHTML=`<section><h2>Run data</h2><div class="cap">Score</div><div id="score"></div>
 <div class="line"><small>Best score</small><span id="best" class="mono"></span></div><hr>
 <div class="line"><small>Lives</small><span id="ships"></span></div></section>
 <section id="sector"><canvas width="512" height="220" id="map"></canvas><div class="cap purple">Sector ${fmt(stage+1)} / ${fmt(project.stages.length)}</div><h3>${esc(a.name)}</h3><small>${worlds[a.zone]}</small>
 <p class="lit tight">${esc(w.name)}</p><div class="line pad"><small>Wave ${fmt(wave+1)} / ${fmt(a.waves.length)}</small><span class="mono lit" id="remaining"></span></div>
 ${state==='ready'?select('jump',project.stages.map((v,i)=>fmt(i+1)+' · '+v.name),stage,'Start sector'):''}</section>
 <button id="go" class="primary"><svg width="15" height="15" viewBox="0 0 16 16" fill="currentColor" style="vertical-align:-1px"><path d="${state==='live'?'M3 1h4v14H3zM10 1h4v14h-4z':'M2 1L15 8L2 15Z'}"/></svg> &nbsp;${labels[state]}</button>
 ${testing?'<button id="back">Back to stages</button>':state!=='ready'?'<button id="quit">End run</button>':''}
 `;
 $('right').innerHTML=`<section id="shipPanel"><h2>Pilot</h2><canvas width="420" height="240" id="ship"></canvas><div class="line"><strong>Dragonfly</strong><span class="mono lit">${twin?'ESCORT':'AZURE'}</span></div></section>
 <section><h2>Display</h2>${select('view',['Cinematic 3D','Neon vector','Pixel arcade'],look,'Art style')}${select('quality',['540p · Performance','720p · Balanced','1080p · Cinematic','1440p · Ultra','2160p · Extreme'],quality,'Resolution')}
 <label class="line">Adaptive resolution<input id="auto" type="checkbox" ${auto?'checked':''}></label></section>
 <section><h2>Flight visuals</h2>${slider('pilot','Dragonfly',wingScale.pilot,75,155,1,'%')}${slider('swarm','Enemy size',wingScale.swarm,75,155,1,'%')}${slider('clouds','Clouds',wingScale.clouds,0,100,1,'%')}${slider('mist','Mist',wingScale.mist,0,100,1,'%')}</section>
 <section class="tips"><h2>Controls</h2><div class="line">Move <span><kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd></span></div><div class="line">Fire <kbd>Space</kbd></div>
 <div class="line">Pause <kbd>P</kbd></div><div class="line">Mute <kbd>M</kbd></div><p class="pad">Drag on the field to steer and fire.</p></section>`;
 $('mobile').innerHTML='<button class="primary" id="tap">'+labels[state]+'</button>';
 for(const id of Object.keys(wingScale))$(id).oninput=()=>{wingScale[id]=+$(id).value;$(id+'O').textContent=$(id).value+'%'};
 bind('tap',()=>action(state));bind('go',()=>action(state));
 if($('quit'))bind('quit',()=>{ready();refresh()});
 if($('back'))bind('back',()=>{state='ready';menu('stages')});
 if($('jump'))choose('jump',v=>{stage=v;ready();refresh()});
 choose('view',v=>{look=v;if(!v&&!sculpt?.atlas){look=1;toast('WebGL 2 unavailable. Using vectors.');$('view').value=1}resize()});
 choose('quality',v=>{quality=v;scale=1;resize()});$('auto').onchange=()=>{auto=$('auto').checked;scale=1;resize()};
 updateHUD()
}
let oldLives=-1;
function updateHUD(){
 let put=(id,s)=>{if($(id).textContent!==s)$(id).textContent=s};
 put('score',String(score).padStart(6,'0'));put('best',String(record).padStart(6,'0'));
 put('remaining',fleet().objective===2?Math.max(0,30-Math.floor(state==='ready'?0:clock))+' s':fleet().objective===1&&carrierGoal?foes.filter(e=>e.type===4).length+' bosses':foes.length+' left');
 if(oldLives!==lives||!$('ships').innerHTML){
  oldLives=lives;
  $('ships').innerHTML=lives>5?'× '+lives:lives===0?'0':'<svg viewBox="0 0 24 24"><path d="M12 2 Q16 2 14 7 Q25 1 24 6 L14 10 Q25 11 23 15 L14 12 L12 23 L10 12 L1 15 Q0 11 10 10 L0 6 Q-1 1 10 7 Q8 2 12 2"/></svg>'.repeat(lives)
 }
}
function projectBtns(){
 return '<section><h2>Project</h2><div class="pair"><button id="undo">Undo</button><button id="redo">Redo</button></div><div class="pair tight"><button id="load">Import</button><button id="export">Export</button></div><p class="tight">Save all paths and stages as JSON.</p></section>'
}
function projectHooks(){
 bind('undo',()=>undo(past,future));bind('redo',()=>undo(future,past));
 bind('load',()=>$('import').click());
 bind('export',()=>{
  let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(project,null,2)],{type:'application/json'}));a.download='Gallagirl-Shooter-flight-project.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
 })
}
$('import').onchange=async ev=>{
 let f=ev.target.files[0];ev.target.value='';if(!f)return;
 try{
  if(f.size>1200000)throw Error();
  const data=checkProject(JSON.parse(await f.text()));stash();project=data;pathIndex=stage=wave=zoneBefore=0;selected=-1;save();refresh();toast('Project loaded')
 }catch(e){toast('Invalid project. Your current design is unchanged.')}
};
function rebuild(){
 if(!grabbing)editScale=Math.min(.78,.94/Math.max(...active().points.flat().map(u=>2*Math.abs(u-.5))));
 atlas=Array.from({length:active().count},(_,i)=>route(active(),false,i?Math.sin(i*7)*active().random:0))}
function paths(){
 const p=active(),types=['Catmull','Bézier','B-spline','Line'];
 const control=(k,t,step=1,s='')=>slider(k,t,p[k],...bounds[k],step,s);
 $('left').innerHTML=`<section><h2>Flight paths</h2>
 ${select('pick',project.paths.map((v,i)=>fmt(i+1)+' · '+v.name),pathIndex,'Active path')}
 <div class="pair tight"><button id="new">+ New</button><button id="copy">Duplicate</button></div>
 <label>Name<input maxlength="42" id="name" value="${esc(p.name)}"></label>
 ${select('curve',['Catmull–Rom','Bézier','B-spline','Straight lines'],types.indexOf(p.curve),'Interpolation')}
 <label class="line">Mirror horizontally<input type="checkbox" id="mirror" ${p.mirror?'checked':''}></label>
 <label class="line">Snap to grid<input type="checkbox" id="snap" ${snap?'checked':''}></label>
 <div class="pair pad"><button id="flipY">Flip vertical</button><button id="closeLoop">Close loop</button></div>
 <hr><p>The inner frame marks the playfield. Drag a point to move it. Click a curve to insert a point or empty space to extend it.</p>
 <button class="wide tight" id="remove">Delete point</button></section>${projectBtns()}`;
 $('right').innerHTML=`<section><h2>Test flight</h2>
 <button id="test" class="primary wide">${playing?'Pause preview':'Play preview'}</button>
 ${slider('time','Timeline',Math.round(progress*100),0,100,1,'%')}
 ${control('duration','Duration',.1,' s')}${control('speed','Speed',.05,'×')}${control('bank','Bank limit',1,'°')}
 ${control('count','Flight size')}${control('interval','Launch gap',.05,' s')}${control('random','Path variation',1,'%')}</section>
 <section><h2>Attack cues</h2>${select('act',['Fire','Burst','Accelerate','Track player'],0,'At playhead')}<button id="addCue" class="wide tight">+ Add cue</button>
 ${p.events.map((e,i)=>'<div class="line tight"><button data-jump="'+i+'">'+Math.round(e.progress*100)+'% · '+e.action+'</button><button data-remove="'+i+'" aria-label="Remove cue">×</button></div>').join('')}</section>`;
 projectHooks();rebuild();
 choose('pick',v=>{pathIndex=v;selected=-1;progress=0;playing=false;refresh()});
 for(let id of ['new','copy'])bind(id,()=>{
  if(project.paths.length>=96)return toast('96 paths maximum');
  stash();const x=id==='new'?path('New path',[[.22,.13],[.46,.44],[.76,.73]]):copy(p);
  if(id==='copy')x.name=x.name.slice(0,36)+' copy';project.paths.push(x);pathIndex=project.paths.length-1;selected=-1;progress=0;save();refresh()
 });
 $('name').onchange=()=>{stash();p.name=$('name').value.trim()||'Path';save();refresh()};
 edit('curve',i=>p.curve=types[i]);$('mirror').onchange=()=>{stash();p.mirror=!p.mirror;rebuild();save()};
 $('snap').onchange=()=>snap=$('snap').checked;
 bind('flipY',()=>{stash();p.points.forEach(a=>a[1]=+(1-a[1]).toFixed(5));save();rebuild()});
 bind('closeLoop',()=>{
  const a=p.points,b=a[a.length-1];
  if(a.length>=96||a[0].every((v,i)=>v===b[i]))return toast('Loop already closed or point limit reached');
  stash();a.push(a[0].slice());save();rebuild()
 });
 bind('remove',removePoint);
 for(let k in bounds)slide(k,p,k,({duration:' s',speed:'×',bank:'°',interval:' s',random:'%'})[k]||'');
 bind('test',()=>{playing=!playing;$('test').textContent=playing?'Pause preview':'Play preview'});
 $('time').oninput=()=>{playing=false;progress=+$('time').value/100;$('test').textContent='Play preview';$('timeO').textContent=$('time').value+'%'};
 bind('addCue',()=>{if(p.events.length>=30)return;stash();p.events.push({progress,action:['fire','burst','accelerate','track'][+$('act').value]});save();refresh()});
 document.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{stash();p.events.splice(+b.dataset.remove,1);save();refresh()});
 document.querySelectorAll('[data-jump]').forEach(b=>b.onclick=()=>{playing=false;progress=p.events[+b.dataset.jump].progress;refresh()})
}
function removePoint(){
 const p=active();if(selected<0)return toast('Select a point first');if(p.points.length<=2)return toast('A path needs two points');
 stash();p.points.splice(selected,1);selected=-1;rebuild();save()
}
function drawPaths(c){
 const p=active(),r=atlas[0];c.fillStyle='#05092277';c.fillRect(0,0,700,900);
 c.save();c.translate(350,450);c.scale(editScale,editScale);c.translate(-350,-450);
 c.strokeStyle='#8c94c4';c.lineWidth=2;c.strokeRect(0,0,700,900);
 for(let i=0;i<=900;i+=50){pathLine(c,[[0,i],[700,i]],'#b4dbff1e',1);pathLine(c,[[i,0],[i,900]],'#b4dbff1e',1)}
 let nodes=p.points.map(([x,y])=>[(p.mirror?1-x:x)*700,y*900]);
 c.setLineDash([6,8]);pathLine(c,nodes,'#ceccff88',1.4);c.setLineDash([]);
 pathLine(c,r.pts,'#091631',7);pathLine(c,r.pts,'#74f6d7',3.3);
 for(let i=0;i<nodes.length;i++){
  let [x,y]=nodes[i];circle(c,x,y,13,i===selected?'#ffbc61':'#171839');circle(c,x,y,13,'#c4baff',2);
  textAt(c,i+1,x,y+5,'14px DM',i===selected?'#15131b':'white')
 }
 for(let e of p.events){
  let [x,y]=r.at(e.progress);circle(c,x,y,6,'#ffc969');
  textAt(c,e.action,clamp(x,45,655),y-17,'16px DM','#ffdc9f')
 }
 previewFlight(c,true);
 c.restore();textAt(c,'PATH  '+fmt(pathIndex+1)+'   /   '+p.points.length+' NODES',350,43,'17px DM','#baffee');
}

function stages(){
 const a=project.stages[stage],w=fleet(),names=project.paths.map(p=>p.name);
 const control=(k,t,step=1,s='')=>slider(k,t,w[k],...waveBounds[k],step,s);
 $('left').innerHTML=`<section><h2>Stage design</h2>${select('stage',project.stages.map((s,i)=>fmt(i+1)+' · '+s.name),stage,'Stage')}
 <div class="pair tight"><button id="addStage">+ Stage</button><button id="delStage">Remove</button></div>
 <label>Name<input id="name" maxlength="42" value="${esc(a.name)}"></label>
 ${select('world',worlds,a.zone,'Terrain')}${select('wave',a.waves.map((v,i)=>fmt(i+1)+' · '+v.name),wave,'Wave')}
 <label>Wave name<input id="waveName" maxlength="42" value="${esc(w.name)}"></label><div class="pair tight"><button id="addWave">+ Wave</button><button id="delWave">Remove</button></div>
 ${select('objective',['Clear formation','Destroy swallowtails','Survive 30 seconds'],w.objective,'Objective')}
 <button id="trial" class="primary wide pad">Test wave</button></section>${projectBtns()}`;
 $('right').innerHTML=`<section><h2>Formation</h2>${select('type',['Mixed swarm',...hulls.slice(1,5)],w.type,'Enemy')}
 ${select('layout',layouts,layouts.indexOf(w.layout),'Layout')}${control('count','Insects')}${control('cols','Formation tempo')}${control('hp','Hull strength')}</section>
 <section><h2>Behavior</h2>${select('entry',names,w.entry,'Entrance')}${select('attack',names,w.attack,'Attack path')}
 ${select('follow',['Repeat primary',...names],w.follow+1,'Alternate attack')}
 ${select('pattern',['As drawn','Mirror every other dive','Pincer pairs'],w.pattern,'Direction')}
 ${control('pace','Speed',.05,'×')}${control('delay','Dive interval',.1,' s')}${control('fire','Shot interval',.1,' s')}
 <label class="line">Predictive aim<input type="checkbox" id="aim" ${w.aim?'checked':''}></label>
 <label class="line">Tractor beam<input type="checkbox" id="tractor" ${w.tractor?'checked':''}></label></section>`;
 projectHooks();choose('stage',i=>{stage=i;wave=0;refresh()});choose('wave',i=>{wave=i;refresh()});
 $('name').onchange=()=>{stash();a.name=$('name').value.trim()||'Stage';save();refresh()};
 $('waveName').onchange=()=>{stash();w.name=$('waveName').value.trim()||w.name;save();refresh()};
 edit('follow',i=>w.follow=i-1);
 for(let k of ['aim','tractor'])$(k).onchange=()=>{stash();w[k]=!w[k];save()};
 for(let k of ['entry','attack','type','pattern','objective'])edit(k,i=>w[k]=i);edit('world',i=>a.zone=i);edit('layout',i=>w.layout=layouts[i]);
 for(let k in waveBounds)if(k!=='type')slide(k,w,k,({pace:'×',delay:' s',fire:' s'})[k]||'');
 for(let type of ['Stage','Wave']){
  let list=type==='Stage'?project.stages:a.waves;
  $('del'+type).disabled=list.length<=1;$('add'+type).disabled=list.length>=(type==='Stage'?36:12);
  bind('del'+type,()=>{stash();list.splice(type==='Stage'?stage:wave,1);if(type==='Stage')stage=0;wave=0;save();refresh()});
  bind('add'+type,()=>{stash();if(type==='Stage'){list.push({...copy(a),name:'Aurora Relay '+fmt(list.length+1)});stage=list.length-1;wave=0}
    else{list.push({...copy(w),name:'Zephyr Run '+fmt(list.length+1),seed:stage*12+list.length+16});wave=list.length-1}save();refresh()})
 }
 bind('trial',()=>{mode='play';startGame(true);scrollTo(0,0)})
}
function refresh(){
 $('mobile').innerHTML='';
 document.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===mode));
 if(mode==='play')arcade();else if(mode==='paths')paths();else stages();
 resize()
}
function point(ev){let r=canvas.getBoundingClientRect(),k=mode==='paths'?editScale:1;return [350+((ev.clientX-r.left)*700/r.width-350)/k,450+((ev.clientY-r.top)*900/r.height-450)/k]}
function editPoint(x,y,p){
 if(snap){x=Math.round(x/50)*50;y=Math.round(y/50)*50}
 return [clamp(p.mirror?1-x/700:x/700,-.5,1.5),clamp(y/900,-.5,1.5)]
}
canvas.onpointerdown=ev=>{
 let [x,y]=point(ev);canvas.setPointerCapture(ev.pointerId);
 if(mode==='paths'){
  const p=active(),px=[clamp(p.mirror?1-x/700:x/700,-.5,1.5),clamp(y/900,-.5,1.5)];
  let near=24/editScale;selected=-1;
  p.points.forEach(([u,v],i)=>{let d=Math.hypot((px[0]-u)*700,(px[1]-v)*900);if(d<near){near=d;selected=i}});
  stash();grabbing=true;
  if(selected===-1){
   if(p.points.length>=96){grabbing=false;return toast('96 points maximum')}
   let j=-1;atlas[0].pts.forEach(([u,v],i)=>{let d=Math.hypot(x-u,y-v);if(d<near){near=d;j=i}});
   selected=j<0?p.points.length:clamp(Math.ceil(j/(atlas[0].pts.length-1)*(p.points.length-1)),1,p.points.length-1);
   p.points.splice(selected,0,editPoint(x,y,p));rebuild();save()
  }
 }else if(mode==='play'){
  if(state==='ready'||state==='over'||state==='won'){action(state);return}
  if(state==='live'){touchX=x;touchY=y}
 }
};
canvas.onpointermove=ev=>{
 const [x,y]=point(ev);
 if(mode==='paths'&&grabbing){
  let p=active();p.points[selected]=editPoint(x,y,p);rebuild()
 }else if(touchX!==null){touchX=x;touchY=y}
};
canvas.onlostpointercapture=()=>{if(grabbing){grabbing=false;save();rebuild()}touchX=touchY=null};
const binds={KeyW:'up',ArrowUp:'up',KeyS:'down',ArrowDown:'down',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',Space:'fire',KeyZ:'fire'};
window.onkeydown=e=>{
 if(/INPUT|SELECT/.test(e.target.tagName))return;
 let k=e.code;
 if(mode!=='play'&&k==='KeyZ'&&(e.ctrlKey||e.metaKey)){e.preventDefault();$(e.shiftKey?'redo':'undo').click();return}
 if(k==='KeyM'&&!e.repeat)$('sound').click();
 if(mode==='paths'){
  if(k==='Delete'||k==='Backspace'){e.preventDefault();removePoint()}
  if(k==='Space'&&!e.repeat){e.preventDefault();$('test').click()}return
 }
 if(mode!=='play')return;
 if(k==='Enter'&&e.target.tagName==='BUTTON'&&e.target.id!=='go'&&e.target.id!=='tap')return;
 if(k==='Enter'||k==='KeyP'||k==='Escape'){
  if(k!=='Enter'&&!['paused','live'].includes(state))return;
  e.preventDefault();if(!e.repeat)action(state);return
 }
 if(binds[k]){e.preventDefault();keys.add(binds[k]);if(k==='Space'&&state==='ready')action(state)}
};
window.onkeyup=e=>keys.delete(binds[e.code]);
window.onblur=()=>{keys.clear();touchX=touchY=null;if(state==='live')action(state)};
window.addEventListener('pointerdown',()=>audio.unlock(),{once:true});
function speaker(){
 $('sound').innerHTML='<svg viewBox="0 0 24 24"><path d="M4 9h4l5-5v16l-5-5H4Z '+(audio.muted?'M17 9l5 6m0-6-5 6':'M16 9q3 3 0 6m3-9q6 6 0 12')+'"/></svg>';
 $('sound').title=audio.muted?'Unmute (M)':'Mute (M)'
}
bind('sound',()=>{audio.unlock();audio.muted=!audio.muted;audio.stop();speaker()});
if(!document.documentElement.requestFullscreen)$('full').hidden=true;
bind('full',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{toast('Fullscreen unavailable')}})
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{
 if(b.dataset.tab!==mode&&mode==='play'&&['paused','live'].includes(state)&&!testing&&!confirm('Leave this run and open the editor?'))return;
 menu(b.dataset.tab);scrollTo(0,0)
});
let prev=0,acc=0,frames=0,last=0,low=0;
function frame(ms){
 if(!prev){prev=last=ms}let dt=clamp((ms-prev)/1000,0,.24);prev=ms;
 if(mode==='play'){
  if(state==='live'||state==='ready'){
   acc+=dt;while(acc>=1/120){step(1/120);acc-=1/120;if(state!=='live'&&state!=='ready'){acc=0;break}}
  }
  if(state==='over'&&(flashes.length||debris.length))advanceEffects(dt);
  updateHUD()
 }else{
  time+=dt;
  if(mode==='paths'&&playing){
   let accel=atlas[0].events.some(e=>e.action==='accelerate'&&e.progress<=progress);progress=(progress+dt*(accel?1.52:1)/atlas[0].duration)%1;$('time').value=progress*100;$('timeO').textContent=Math.round(progress*100)+'%'
  }
 }
 paint();frames++;
 if(ms-last>1220){
  let fps=frames*1000/(ms-last);$('perf').textContent=Math.max(1,Math.round(fps))+' FPS';last=ms;frames=0;
  if(auto&&mode==='play'&&state==='live'){
   low=fps<43?Math.min(4,low+1):fps>56?Math.max(-5,low-1):0;
   if(low>=3||low<=-5){
    let target=clamp(scale+(low>0?-.12:.06),540/resolutions[quality],1);
    if(target!==scale){scale=target;resize()}low=0
   }
  }
 }
 requestAnimationFrame(frame)
}
function boot(){
 try{sculpt=new Sculpt()}catch(e){console.error(e)}
 if(!sculpt?.gl){look=1;toast('WebGL 2 unavailable. Vector mode enabled.')}
 ready();speaker();refresh();if(sculpt)prepareFire(sculpt);$('loading').hidden=true;requestAnimationFrame(frame)
}
requestAnimationFrame(()=>requestAnimationFrame(boot));


function previewFlight(c,transformed=false){
 const p=active(),r=atlas[0];
 c.save();
 if(!transformed){c.translate(350,450);c.scale(editScale,editScale);c.translate(-350,-450)}
 for(let i=atlas.length-1;i>=0;i--){
  let a=atlas[i],t=progress-i*p.interval/r.duration;
  if(t<0)continue;
  let [x,y]=a.at(t),[u,v]=a.at(t+.019),[j,k]=a.at(t-.019);
  craft(c,2,x,y,Math.atan2(u-j,k-v),clamp((u-x-(x-j))*30,-1,1)*p.bank/30,35,i)
 }
 c.restore()
}
