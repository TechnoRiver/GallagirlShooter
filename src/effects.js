'use strict';
function flare(c,x,y,w,h,col,alpha){
 c.save();c.translate(x,y);c.scale(w,h);glow(c,0,0,1,col,clamp(alpha));c.restore()
}
function volume(c,x,y,r,t,a){
 if(t>=1||t<0||r<.2)return;
 c.save();c.translate(x,y);c.rotate(a);
 if(sculpt?.plume){
  const n=sculpt.fireSide,frame=t*35,idx=Math.floor(frame),k=frame-idx;
  function tile(j,opacity){
   c.globalAlpha=opacity;
   c.drawImage(sculpt.plume,j%6*n+1,Math.floor(j/6)*n+1,n-2,n-2,-r,-r,r*2,r*2)
  }
  tile(idx,1-k*k);tile(idx+1,k)
 }else{
  const rad=r*(.12+.61*(1-Math.exp(-4*t)));
  c.globalAlpha=(1-t)**.73;
  for(let i=0;i<9;i++){
   const x=.53*rad*Math.sin(2.4*i),y=.46*rad*Math.cos(2.4*i);
   circle(c,x,y,rad*(.44+.12*Math.sin(3*i)),t>.5?'#352c38':'#a02d12');
   if(t<.69)glow(c,x,y,rad*.7,'#ff8c22',1-t)
  }
  glow(c,0,0,rad,t<.4?'#fff5ce':'#ed4b11',1-t)
 }
 c.restore()
}
function blast(c,f){
 const {x,y,r,age,rot,major,minor,kind}=f, t=age/f.duration;
 const blue=kind==='self'||kind==='shield'||kind==='escort';
 const flash=Math.exp(-age*(major?10:18)), burn=(1-clamp(t*1.65))**2;
 c.save();c.translate(x,y);
 if(!minor&&t<.44){
  let life=t/.44,rad=r*(.18+1.21*Math.sqrt(life));
  c.save();c.scale(1,.91);c.globalCompositeOperation='lighter';
  for(let i=0;i<8;i++){
   c.beginPath();c.arc(0,0,rad,rot+i*.785,rot+(i+1)*.785);
   c.strokeStyle=blue?'#9cecff':'#ffc488';c.globalAlpha=(1-life)**2*(.28+.1*Math.cos(i*9));
   c.lineWidth=1.2+5*life;c.stroke();
   c.lineWidth=.85;c.globalAlpha*=2;c.stroke()
  }
  c.restore()
 }
 if(burn>.001)glow(c,0,0,1.55*r,blue?'#1177ff':'#fa420a',.49*burn);
 if(kind!=='shield'){
  for(let l of f.lobes){
   const q=(t-l.delay)/(1-l.delay);
   if(q<0)continue;
   const spread=1-Math.exp(-8*q);
   volume(c,l.x*spread,l.y*spread,l.size*r,q,l.a)
  }
 }
 if(burn>.001){
  glow(c,0,0,r*.71,'#ff6d14',.54*burn);
  glow(c,0,0,r*.47,blue?'#9dfcff':'#fff6b6',1.5*flash);
  flare(c,0,0,r*(major?1.94:1.46),r*.067,blue?'#79dfff':'#ffbd7f',flash*1.2);
  flare(c,0,0,r*.71,r*.031,'#ffffff',flash*2);
  if(blue)circle(c,0,0,r*(.18+.93*Math.sqrt(t)),'#9bdfff',flash*2.3)
 }
 c.restore()
}
function fragments(c){
 c.save();c.lineCap='round';
 for(let d of debris){
  let a=d.age/d.life,fade=1-a*a;
  c.globalAlpha=fade;
  if(d.shard){
   c.globalCompositeOperation='source-over';c.save();c.translate(d.x,d.y);c.rotate(d.rot);
   let z=d.size*(1-.48*a);c.scale(z,z*(.28+.72*Math.abs(Math.cos(d.age*d.spin))));
   pathLine(c,[[-1,-.38],[-.23,-.73],[.89,-.22],[.44,.42],[-.48,.64]],'#312635',1,true);
   pathLine(c,[[-1,-.38],[-.23,-.73],[.89,-.22],[-.15,.17]],a<.31?'#ffe1a2':d.tint,1,true);
   pathLine(c,[[.89,-.22],[.44,.42],[-.48,.64]],a<.6?'#ff6614':'#7a5663',.19);
   c.restore()
  }else{
   c.globalCompositeOperation='lighter';
   let x=d.x,y=d.y,m=Math.min(.052,d.age)*(.8+.36*d.size)*(1-a);
   let w=d.size*(1-.54*a);
   c.globalAlpha=.33*fade;
   pathLine(c,[[x-d.vx*m*1.6,y-d.vy*m*1.6],[x,y]],d.cold?'#3caaff':'#fa4707',w*2.3);
   c.globalAlpha=fade;
   pathLine(c,[[x-d.vx*m,y-d.vy*m],[x,y]],d.cold?'#b4ffff':a>.59?'#ff7732':'#ffdf87',w);
   if(d.size>1.39)circle(c,x,y,w*.82,'#fff8dd')
  }
 }
 c.restore()
}
function pulse(c,b){
 const a=b.age||0,l=Math.min(69,16+a*690),s=b.escort?.76:1;
 c.save();c.translate(b.x,b.y);c.rotate(Math.atan2(b.vx,-b.vy));c.scale(s,s);
 const color=b.escort?'#9990ff':'#03dfff';
 const g=c.createLinearGradient(0,-6,0,l);
 g.addColorStop(0,'#e3ffff');g.addColorStop(.15,color);g.addColorStop(.6,'#2856fe99');g.addColorStop(1,'#3633f900');
 flare(c,0,16,15,48,color,.52);flare(c,0,3,25,27,'#0943ff',.53);
 c.globalCompositeOperation='lighter';
 pathLine(c,[[0,-7],[4,1],[2.2,l*.54],[0,l],[-2.2,l*.54],[-4,1]],g,1,true);
 for(let sign of [-1,1]){
  c.globalAlpha=.67;let pts=[];
  for(let i=0;i<=13;i++){
   const t=i/13;
   pts.push([sign*(3.7+2.4*Math.sin(t*9-a*49))*(1-t*.7),l*t])
  }
  pathLine(c,pts,g,1.24)
 }
 c.globalAlpha=1;
 pathLine(c,[[0,-6],[1.86,1],[0,l*.66],[-1.86,1]],'#fbffff',1,true);
 flare(c,0,1,12,2.3,'#89ffff',.8);circle(c,0,0,2,'#ffffff');c.restore()
}
// The shell points along the tangent, and exhaust follows the bomb's previous positions.
function bomb(c,b){
 const u=b.age||0,trail=b.tail||[],a=u*7+b.x*.002;
 c.save();
 for(let i=0;i<trail.length;i++){
  let w=(i+1)/trail.length,[x,y]=trail[i];
  c.globalAlpha=.38*w;circle(c,x,y,3+7*(1-w),i%2?'#733449':'#ba4e37');
  c.globalAlpha=.92*w*w;glow(c,x,y,4+7*w,'#ff4b0a');
  if(i%2)circle(c,x+Math.sin(i*13+u*6)*5,y,1.3*w,'#ffd06b')
 }
 c.globalAlpha=1;c.translate(b.x,b.y);
 c.rotate(Math.atan2(b.vx+(b.drift||0)*Math.sin(u*7.3),-b.vy));
 const heat=.87+.12*Math.sin(a*4);
 glow(c,0,0,25,'#ff2d11',.8*heat);flare(c,0,9,8,22,'#ff6418',.98);
 pathLine(c,[[-3.4,4],[0,15+3*Math.sin(a*4)],[3.4,4]],'#fff3a8',1,true);
 for(let k of [-1,1]){
  pathLine(c,[[k*4,-2],[k*9,7],[k*4,5]],'#d74d2f',1,true);
  pathLine(c,[[k*4,-2],[k*9,7]],'#ffb557',1.1)
 }
 let g=c.createRadialGradient(-2,-2,.2,0,0,7.5);
 g.addColorStop(0,'#fffcdb');g.addColorStop(.34,'#ffbf50');g.addColorStop(.66,'#f13c10');g.addColorStop(.79,'#551027');g.addColorStop(1,'#171322');
 circle(c,0,0,7.6,g);circle(c,0,0,7.5,'#ff8562',1.13);
 c.lineCap='round';c.lineWidth=1.95;
 for(let i=0;i<3;i++){
  c.beginPath();c.arc(0,0,6.1,a+2.094*i,a+2.094*i+1.36);
  c.strokeStyle='#362739';c.stroke();
  c.lineWidth=.81;c.strokeStyle='#ffb373';c.stroke();c.lineWidth=1.95
 }
 circle(c,-1,-2,2.4,'#ffffc9');c.restore()
}
function fx(c){
 for(let f of flashes)blast(c,f);
 fragments(c);
 if(player.cd>.084&&player.respawn<=0&&state!=='over'){
  let f=(player.cd-.084)/.069;
  glow(c,player.x,player.y-33,26,'#42eaff',f);
  flare(c,player.x,player.y-32,35,3.7,'#78ffff',f)
 }
 // Hazards are always composited last for readability.
 for(let b of shots)if(!b.dead&&!b.enemy)pulse(c,b);
 for(let b of shots)if(!b.dead&&b.enemy)bomb(c,b)
}
