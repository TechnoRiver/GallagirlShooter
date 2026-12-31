'use strict';
let land={},surface,sculpt,quality=2,look=0,auto=true,scale=1,skyZone=-1;
const resolutions=[540,720,1080,1440,2160],canvas=$('screen'),ctx=canvas.getContext('2d',{alpha:false});
const pigments=['#92eaff','#ffbe39','#ff5076','#bc8bff','#57ffbf','#ff64d9'];
const stars=Array.from({length:219},()=>[Math.random()*700,Math.random()*900,Math.random(),Math.random()*TAU]);
function resize(){
 let width=Math.round(resolutions[quality]*scale);
 canvas.width=width;canvas.height=Math.round(width*9/7);
 let zone=project.stages[stage].zone;
 sculpt?.configure(quality);skyZone=zone;
 const w=[560,768,1080,1260,1344][quality];
 if(surface===undefined&&sculpt?.gl){
  try{surface=new Surface(sculpt)}
  catch(err){surface=null;console.warn('Using static lighting',err)}
 }
 if(zone!==land.zone||land.stage!==stage||land.w!==w){
  const key=[zone,stage,w].join('/');
  const cached=ahead?.key===key&&ahead.tile;
  const tile=cached||ground(zone,stage+1,w);
  land={zone,stage,w,tile,relief:cached?ahead.relief:tile.relief};
 }
 primeTerrain(w);
 $('info').textContent=['SDF','VECTOR','PIXEL'][look]+'  /  '+width+' × '+canvas.height;
 const m=$('map');
 if(m&&land.tile){
  let s=land.tile,c=m.getContext('2d');c.drawImage(s,0,s.height*.43,s.width,s.height*.43,0,0,m.width,m.height)
 }
}
function pathLine(c,pts,col,w=2,fill=false){
 c.beginPath();for(let [x,y] of pts)c.lineTo(x,y);c.lineWidth=w;c.strokeStyle=col;
 if(fill){c.closePath();c.fillStyle=col;c.fill()}else c.stroke()
}
function circle(c,x,y,r,col,outline=0){
 c.beginPath();c.arc(x,y,r,0,TAU);if(outline){c.lineWidth=outline;c.strokeStyle=col;c.stroke()}else{c.fillStyle=col;c.fill()}
}
const glows=new Map();
function glow(c,x,y,r,col,a=1){
 if(!glows.has(col)){
  let im=document.createElement('canvas');im.width=im.height=128;
  let b=im.getContext('2d',{willReadFrequently:true});let g=b.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,col);g.addColorStop(1,col+'00');b.fillStyle=g;b.fillRect(0,0,128,128);
  glows.set(col,im)
 }
 c.save();c.globalAlpha*=a;c.globalCompositeOperation='lighter';c.drawImage(glows.get(col),x-r,y-r,r*2,r*2);c.restore()
}
function textAt(c,s,x,y,f='17px DM',col='#ffffff',align='center'){
 c.fillStyle=col;c.font=f;c.textAlign=align;c.fillText(s,x,y)
}
const wingScale={pilot:116,swarm:121,mist:24,clouds:75};
function scrollStrip(c,img,speed,height,offset=0){
 let y=(time*speed+offset)%height;
 const px=canvas.height/900;
 y=Math.round(y*px)/px;
 // One pixel of overdraw seals the gutter between copies at fractional scales.
 c.drawImage(img,0,y-height,700,height+.75/px);
 c.drawImage(img,0,y,700,height+.75/px)
}
function backdrop(c){
 c.save();
 const speed=skyZone===1?86:67;
 if(surface)surface.draw(c,land,time*speed+wave*873);
 else scrollStrip(c,land.tile,speed,2100,wave*873);
 if(sculpt?.mist&&wingScale.mist){
  c.globalAlpha=wingScale.mist*.01;
  scrollStrip(c,sculpt.mist,104,1400);
  c.globalAlpha=1
 }
 let shade=c.createRadialGradient(347,378,104,350,450,596);
 shade.addColorStop(0,'#01081a08');shade.addColorStop(1,'#01091c78');
 c.fillStyle=shade;c.fillRect(0,0,700,900);
 if(look===0){
  for(let f of flashes){
   let life=f.kind==='self'?.5:.29;
   if(f.age<life)glow(c,f.x+9,f.y+16,(f.kind==='self'?205:118)*(1+f.age),'#ff751f',.76*(1-f.age/life)**2)
  }
  for(let i=0;i<44;i++){
   let [x,y,r,p]=stars[i];circle(c,x+8*Math.sin(time+p),(y+time*(115+r*20))%900,.3+1.1*r,'#ffecd660')
  }
 }
 c.restore()
}
function craft(c,k,x,y,a=0,bank=0,r=33,phase=0,flash=0){
 const pilot=k===0,dart=pilot||k===3,casting=c===surface?.cast,screen=casting||c===ctx;
 if(screen)r*=(pilot?wingScale.pilot:wingScale.swarm)*.01;
 const col=pigments[k],pulse=time*(dart?32:k>=4?9:12)+phase*7;
 const span=(dart?.88:.78)+(dart?.108:.22)*Math.sin(pulse);
 c.save();c.translate(x,y);
 c.rotate(a);c.scale(r/100,r/100);
 if(look===0&&sculpt?.atlas){
  if(!casting&&pilot)glow(c,0,1,104,'#04bdff',.31);
  else if(!casting)glow(c,0,0,85,col,.14);
  for(let side of [-1,1]){
   c.save();c.scale(side,1);
   // Jointed legs, tarsi and antennae.
   for(let j=0;j<3;j++){
    let t=j-1,m=3*Math.cos(pulse*.41+t);
    let pts=[[6,-8],[18,16*t-4],[29+m,t*31-7],[k===3?50:27+m,t*(k===3?66:44)-5]];
    pathLine(c,pts,'#160e17',3);pathLine(c,pts,'#ecc294',.82)
   }
   if(!dart){
    let p=new Path2D('M5 -27 Q15 -54 37 -64');
    c.strokeStyle='#180d17';c.lineWidth=3;c.stroke(p);c.lineWidth=.85;c.strokeStyle='#dbb778';c.stroke(p);
    circle(c,37,-64,2.6,'#2c1818')
   }
   for(let j=1;j>=0;j--){
    c.save();c.translate(6,j?1:-7);
    c.rotate((j?.048:-.022)+.079*Math.cos(pulse-j*.76)+side*bank*.115);
    c.scale((span+.044*Math.cos(pulse-j))*(1-Math.max(0,side*bank)*.32),1);
    c.drawImage(sculpt.wings,360*k,540*j,360,540,0,-85,120,180);
    c.restore()
   }
   c.restore()
  }
  let s=sculpt.size;
  c.scale(1.15-.19*Math.abs(bank),1);
  c.drawImage(sculpt.atlas,k*s,0,s,s,-100,-100,200,200);
  if(pilot&&!casting){
   glow(c,0,-25,30,'#4dfaff',.14);
   circle(c,0,-4,5,'#deffff')
  }
  if(!casting&&flash>0)glow(c,0,0,100,'#ffffff',flash*12);
 }else if(look===2){
  let pix=pilot?['00011000','10111101','01122110','10011001','01111110','00011000','00011000','00011000']:['01000010','10100101','11111111','12111121','01111110','01211210','01100110'];
  c.scale(21*span,17);for(let i=0;i<pix.length;i++)for(let j=0;j<8;j++)if(+pix[i][j]){c.fillStyle=pix[i][j]==='1'?col:'#fff';c.fillRect(j-4,i-3,1.04,1.04)}
 }else{
  c.shadowColor=col;c.shadowBlur=6;
  for(let side of [-1,1]){
   c.save();c.scale(side*span,1);
   pathLine(c,[[4,-4],[86,-50],[94,dart?-32:-15],[8,-2],[77,4],[64,dart?21:46],[5,3]],col,5);
   pathLine(c,[[0,-34],[7,0],[0,dart?83:47]],'#eaeaff',6);
   circle(c,9,-28,9,col);c.restore()
  }
 }
 c.restore()
}
function drawFoe(c,e){
 if(e.hide)return;
 if(c===ctx&&e.trail?.length>1)for(let i=1;i<e.trail.length;i++){
  c.globalAlpha=.54*i/e.trail.length;pathLine(c,[e.trail[i-1],e.trail[i]],pigments[e.type],3*i/e.trail.length)
 }
 c.globalAlpha=1;
 if(c===ctx&&e.phase==='snare'&&e.prog>.77){
  c.save();c.translate(e.x,e.y);
  let g=c.createLinearGradient(0,0,0,391);
  g.addColorStop(0,'#87fffdaa');g.addColorStop(1,'#3bafff22');
  pathLine(c,[[-12,0],[-90,398],[90,398],[12,0]],g,1,true);
  for(let j=0;j<9;j++){
    let t=(time*1.2+j/9)%1;c.strokeStyle='#98ffffa0';c.lineWidth=2;c.beginPath();c.ellipse(0,t*398,12+78*t,4+6*t,0,0,TAU);c.stroke()
  }
  c.restore()
 }
 if(e.captive)craft(c,0,e.x+36*Math.cos(clock*2),e.y+32*Math.sin(clock*2),Math.PI,0,22);
 craft(c,e.type===4&&e.hp===1?5:e.type,e.x,e.y,e.angle,e.bank,e.type===4?42:e.type===1?34:36,e.id*.41,e.flash)
}
// Shadow casters use the exact same wing angles, banking and sprite alpha.
// Exclude weapons, particles and the UI from the projection.
function projectSwarm(c){
 if(mode==='paths'){previewFlight(c);return}
 if(mode==='stages'){
  for(let [id,s] of slots(fleet()).entries())drawFoe(c,{...s,...station(s,fleet(),time),id});
  craft(c,0,350,817,0,0,48);return
 }
 for(let e of foes)drawFoe(c,e);
 if(state==='over'||player.respawn>0)return;
 if(twin){const m=wingman();craft(c,0,m.x,m.y,.22*Math.cos(clock*2.15),-player.bank,28)}
 craft(c,0,player.x,player.y,player.bank*.11,player.bank,48)
}
function paint(){
 let c=ctx;c.setTransform(canvas.width/700,0,0,canvas.height/900,0,0);backdrop(c);
 if(mode==='paths')drawPaths(c);
 else if(mode==='stages'){
  for(let [id,s] of slots(fleet()).entries())drawFoe(c,{...s,...station(s,fleet(),time),id});
  craft(c,0,350,817,0,0,48);textAt(c,'FORMATION PREVIEW',350,60,'18px DM','#80f8dc')
 }else{
  for(let e of foes)drawFoe(c,e);
  // Transient bounce light on ships in the impact radius.
  if(look===0)for(let f of flashes)if(f.age<.26){
   for(let e of foes){
    if(e.hide)continue;
    let d=distance(e,f);if(d>146)continue;
    glow(c,mix(e.x,f.x,.14),mix(e.y,f.y,.14),40,f.tint,(.26-f.age)*2.4*(1.-d/146))
   }
  }
  if(state!=='over'&&player.respawn<=0&&player.shield>0){
   glow(c,player.x,player.y,76,'#3ce8ff',.28);
   circle(c,player.x,player.y,48+Math.sin(time*9)*3,'#61edff8a',2)
  }
  if(state!=='over'&&player.respawn<=0){
   if(twin){const m=wingman();pathLine(c,[[player.x,player.y],[m.x,m.y]],'#80ffef62',1.7);craft(c,0,m.x,m.y,.22*Math.cos(clock*2.15),-player.bank,28)}
   craft(c,0,player.x,player.y,player.bank*.11,player.bank,48)
  }
  fx(c);
  if(state==='live'&&notice>0)textAt(c,memo,350,646,'bold 24px Space','#b4fff2');
  if(state==='ready'){
   const grd=c.createLinearGradient(0,553,0,797);grd.addColorStop(0,'#08081700');grd.addColorStop(.5,'#050919aa');grd.addColorStop(1,'#06081700');
   c.fillStyle=grd;c.fillRect(0,553,700,244);
   c.save();c.shadowColor='#7655ff';c.shadowBlur=27;
   c.font='108px Speed';
   const split=350+.5*(c.measureText('GALLA').width-c.measureText('GIRL').width);
   textAt(c,'GALLA',split,687,'108px Speed','#ffffff','right');textAt(c,'GIRL',split-1,687,'108px Speed','#76ffe0','left');c.restore();
   textAt(c,'S H O O T E R',350,731,'bold 29px Space','#ecfaff');
   for(const dir of [-1,1])pathLine(c,[[350+dir*111,721],[350+dir*192,721]],'#76ffe0b3',1.8);
  }
  if(state==='paused'||(state==='over'&&!flashes.some(f=>f.kind==='self'&&f.age<.87))||state==='won'){
   c.fillStyle='#02041ab0';c.fillRect(0,0,700,900);
   textAt(c,({paused:'PAUSED',over:'GAME OVER',won:testing?'TEST CLEAR':'MISSION CLEAR'})[state],350,443,'72px Speed');
   textAt(c,'SCORE   '+String(score).padStart(6,'0'),350,492,'23px DM','#7affdf')
  }
  if(innerWidth<=980&&state!=='ready'){
   textAt(c,String(score).padStart(6,'0'),26,40,'23px DM','#aaffdc','left');textAt(c,'× '+lives,673,40,'23px DM','#aaffdc','right')
  }
  if($('ship')){
   const h=$('ship').getContext('2d');h.clearRect(0,0,420,240);
   circle(h,210,120,104,'#938bf332',1.6);circle(h,210,120,84,'#938bf332',1.6);
   craft(h,0,210,106,.31+.14*Math.sin(time*.91),.34*Math.sin(time),133)
  }
 }
}

