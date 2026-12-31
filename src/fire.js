// Premultiplied 6 x 6 animation atlas. Volumetric emission and absorption
// are integrated at startup. At runtime the compositor interpolates frames.
const fireSource=glPrelude+`
uniform float side;
vec3 hot(float x) {
 return mix(vec3(.89,.052,.012)*min(x*2.7,1.),vec3(1.,.48,.041),smoothstep(.24,.68,x))
        +vec3(.18,.58,.94)*smoothstep(.62,1.08,x);
}
void main(){
 vec2 cell=gl_FragCoord.xy/side;
 vec2 xy=2.*fract(cell)-1.;
 float frame=floor(cell.x)+6.*(5.-floor(cell.y));
 float u=frame/35.,t=u*(.57+.43*u);
 float size=.135+.76*(1.-exp(-5.2*t)),rad=length(xy);
 if(rad>size*1.25 || t>=1.){color=vec4(0.);return;}
 float zmax=sqrt(max(0.,size*size*1.47-rad*rad));
 float dz=zmax*2./24., jitter=hash(vec3(floor(fract(cell)*side),4.));
 vec3 outC=vec3(0);
 float trans=1.;
 for(int i=0;i<24;i++){
   vec3 p=vec3(xy,zmax-(float(i)+jitter)*dz)/size;
   float r=length(p);
   if(r>1.21)continue;
   vec3 q=p*2.14+vec3(3.11,-4.2,7.9);
   q.xy=rot(t*(.9-r)*.49)*q.xy;
   q+=.36*sin(p.zxy*4.1+vec3(1.,3.,5.)+t*4.)-p*t*.62;
   float pockets=noise3(q*1.64);
   float curl=fb(3.22*q+1.23*pockets+sin(q.yzx*3.+4.*t)*.28);
   float ridges=abs(curl-.49);
   float d=.694-r+.71*(pockets-.5)+.72*(curl-.47);
   float density=smoothstep(-.12,.16,d)*(.65+curl);
   if(density<.001)continue;
   float temp=1.32-2.12*t-.79*r+1.08*(pockets-.47)+2.03*(curl-.5)-.63*ridges;
   float a=1.-exp(-density*dz/size*(6.6-3.5*t)*(1.-smoothstep(.55,1.,t)));
   float edgeLight=sat(dot(p,vec3(-.5,.68,.5))+.32);
   vec3 soot=mix(vec3(.042,.029,.043),vec3(.39,.33,.34),edgeLight*(.43+curl));
   soot+=vec3(.5,.108,.016)*sat(.55-t)*(.76+curl);
   outC+=trans*a*mix(soot,hot(sat(temp)),smoothstep(.015,.36,temp));
   trans*=1.-a;
   if(trans<.015)break;
 }
 color=vec4(min(vec3(1.-trans),outC),1.-trans)*(1.-smoothstep(.6,1.,t));
}`;
function prepareFire(s){
 if(!s.gl)return;
 try{
  const n=s.fireSide=156,program=s.program(fireSource);
  s.plume=s.paint(program,n*6,n*6,{side:n,tier:2});
  s.gl.deleteProgram(program)
 }catch(err){console.warn('Using particle explosions',err)}
}
