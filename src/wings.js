// Paint membrane pigmentation in local wing coordinates. Each cell contains
// one right wing. Mirroring at the hinge preserves bilateral patterning.
function membranes(scale){
 const out=document.createElement('canvas');out.width=720*scale;out.height=360*scale;
 const c=out.getContext('2d');
 let s=1833;const R=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);
 function dot(x,y,r,col){
  c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()
 }
 function line(d,col,w){
  c.lineWidth=w;c.strokeStyle=col;c.stroke(typeof d==='string'?new Path2D(d):d)
 }
 for(let k=0;k<6;k++)for(let hind=0;hind<=1;hind++){
  c.save();c.scale(scale,scale);c.translate(120*k,hind*180+85);
  const thin=k===0||k===3,moth=k===2,tail=k>=4;
  const d=thin?(hind?'M3 -2 Q38 -5 84 13 C125 30 99 43 75 40 Q42 35 3 3Z':'M2 0 C20 -13 87 -44 108 -32 C124 -19 82 -7 59 -5 Q24 -4 2 3Z'):
   hind?(tail?'M2 0 Q97 -17 79 30 L72 41 Q60 39 74 84 Q68 94 52 53 Q41 65 34 57 Q15 57 2 0Z':
    'M3 -2 Q48 -17 80 1 Q87 14 82 21 Q83 32 76 36 Q74 44 66 45 Q62 53 54 52 Q46 60 40 56 Q29 59 22 50 Q12 46 3 0Z'):
    moth?'M2 2 Q39 -47 97 -65 C122 -70 102 -29 97 -20 Q88 8 70 16 Q39 20 2 2Z':
    'M2 3 C12 -20 61 -68 96 -69 C117 -67 101 -26 93 -16 Q91 -7 85 -6 Q82 2 77 3 Q64 17 2 3Z';
  const path=new Path2D(d);
  c.save();c.clip(path);
  const pal=[['#1981a5','#50ccff','#bfecff'],['#812605','#fe8414','#ffbc41'],['#704528','#f6cc83','#ffedd2'],['#7877b8','#b1a6ff','#ebe0ff'],['#004a56','#23e1ac','#ceff99'],['#760b2a','#f53652','#ffc7a1']][k];
  const ink='#1c1217',g=c.createRadialGradient(1,0,0,1,0,115);
  g.addColorStop(0,pal[0]);g.addColorStop(.49,pal[1]);g.addColorStop(1,pal[2]);
  c.globalAlpha=thin?.49:1;c.fillStyle=g;c.fillRect(0,-85,120,180);c.globalAlpha=1;
  if(thin){
   for(let j=0;j<7;j++){
    const p=hind?(j*7-2):(-j*6+2);
    line('M3 0 Q45 '+(p*.23+(hind?-4:-6))+' 116 '+p,'#0a203c9d',.88);
    line('M3 1 Q45 '+(p*.23+(hind?-3:-5))+' 116 '+(p+1),'#ecfcffb5',.48)
   }
   for(let i=9;i<117;i+=3.8+R()*2){
    let p=new Path2D();p.moveTo(i-6,-42);
    for(let j=-40;j<47;j+=4)p.lineTo(i+j*.28+R()*1.7,j);
    line(p,'#1c244991',.55);c.translate(.55,0);line(p,'#c7ffffab',.45);c.translate(-.55,0)
   }
   for(let j=0;j<124;j++)dot(8+R()*104,R()*44*(hind?1:-1),R()*.94,'#f3fdffcc');
   line(hind?'M0 0 Q56 -8 108 25':'M2 0 Q65 -37 110 -33','#f8ffff',2.1);
   line(hind?'M77 13 L87 17':'M85 -32 L96 -33','#17283f',3.3);
  }else{
   // Cellular border follows the scalloping of the outer edge.
   line(path,ink,tail?29:moth?21:17);
   line(path,pal[1],tail?19:moth?12:.8);
   line(path,ink,tail?12:moth?8:.4);
   let arc=hind?'M63 -12 Q78 30 22 48':'M76 -72 Q93 -24 54 16';
   if(moth||tail){
    line(arc,ink,9);line(arc,pal[2],3);
    line(hind?'M40 0 Q49 23 10 31':'M54 -64 Q66 -27 31 10',ink,5)
   }
   for(let j=0;j<=8;j++){
    const a=hind?-.06+j*.154:-.82+j*.118;
    let X=Math.cos(a),Y=Math.sin(a),p=new Path2D();
    p.moveTo(2,0);p.bezierCurveTo(X*28,Y*22+(hind?9:-7),X*53,Y*60,X*110,Y*115);
    line(p,'#3012177d',4.3);line(p,ink,1.7);
    if(j%2===0)line('M'+(X*55)+' '+(Y*58)+' q11 5 '+(X*39)+' '+(Y*34+10),ink,1.1)
   }
   if(!hind){
    line('M6 0 Q42 -36 61 -27 Q65 -13 6 0',ink,2.6);
    line('M54 -53 Q86 -57 102 -28',ink,moth?12:9);
    for(let j=0;j<5;j++)dot(67+j*7,-51+j*j*1.1,2.45+j%2,'#fff2cf')
   }
   let guide=document.createElementNS('http://www.w3.org/2000/svg','path');guide.setAttribute('d',d);
   let len=guide.getTotalLength();
   for(let j=7;j<len-7;j+=5.4){
    const p=guide.getPointAtLength(j),q=guide.getPointAtLength(j+.1);
    if(p.x<19||(!hind&&j<93))continue;
    const a=Math.atan2(q.y-p.y,q.x-p.x),r=2+R()*2;
    dot(p.x-r*Math.sin(a),p.y+r*Math.cos(a),.7+R()*1.12,'#fff0cf');
   }
   if((moth||tail)&&hind){
    dot(49,32,9,ink);dot(49,32,6,tail?'#ffa733':'#cc5729');dot(48,31,4,ink);dot(46,30,1.65,'white')
   }
   for(let j=0;j<1850;j++)dot(R()*110,R()*146-70,.1+.68*R(),R()<.5?'#0800183f':'#fffac245')
  }
  c.restore();line(path,thin?'#d3f4ffeb':'#221a18',thin?1.28:2.2);
  line(path,'#ffefc390',.65);c.restore()
 }
 return out
}

// Local diffusion across membrane pigments plus Beer-Lambert transmission
// through thin tissue. RGB diffusion lengths differ for warm and blue light.
const tissueSource=glPrelude+`
uniform sampler2D pigment;
void main(){
 vec2 v=vec2(uv.x,1.-uv.y);
 vec4 dye=texture(pigment,v);
 if(dye.a<.003){color=vec4(0.);return;}
 vec2 p=fract(v*vec2(6,2));
 float thick=.15+.8*dye.a+.4*(1.-p.x);
 vec3 scatter=vec3(0.);
 for(int i=0;i<8;i++){
  vec2 dir=vec2(cos(float(i)*.7854),sin(float(i)*.7854))/vec2(720,360);
  scatter+=texture(pigment,v+dir*2.1).rgb*vec3(.065,.037,.024)
          +texture(pigment,v+dir*.85).rgb*vec3(.06,.088,.101);
 }
 vec3 pass=exp(-thick*vec3(1.05,1.32,1.59));
 float fold=.5+.5*cos(atan((p.y-.472)*1.5,p.x)*46.+p.x*1.7);
 vec3 pigmentLit=mix(dye.rgb,scatter,.18)*(.81+fold*.16+.09*p.x)+pass*dye.rgb*.38;
 vec3 opal=mix(vec3(.16,.36,.55),vec3(.52,.31,.56),.5+.5*cos(p.x*10.+p.y*17.));
 float sheen=pow(.5+.5*cos(p.x*9.-p.y*4.),6.);
 pigmentLit+=opal*(.12+.48*sheen)*(1.-dye.a*.76);
 color=vec4(min(pigmentLit,vec3(1.))*dye.a,dye.a);
}`;
