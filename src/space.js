// Six SDF specimens. Reuse the raymarched parts beneath the moving wings.
const hullSource=glPrelude+`
float k;bool dart;
float ell(vec3 p,vec3 r){return (length(p/r)-1.)*min(min(r.x,r.y),r.z);}
vec2 nearPart(vec2 a,float d,float m){return d<a.x?vec2(d,m):a;}
vec2 creature(vec3 p){
 p.x=abs(p.x);
 float stepSize=dart?.089:.071;
 float t=clamp(round((-p.y-.16)/stepSize),0.,dart?8.:5.);
 float rad=dart?.058-.0023*t:.087-.008*t;
 float d=ell(p+vec3(0.,.16+stepSize*t,.014),vec3(rad,stepSize*.77,rad));
 vec2 res=vec2(d,0.);
 res=nearPart(res,ell(p-vec3(0,.04,0),vec3(.133,.216,.135)),1.);
 res=nearPart(res,ell(p-vec3(0,.259,0),vec3(.119,.103,.105)),2.);
 res=nearPart(res,ell(p-vec3(dart?.095:.081,.30,.026),vec3(dart?.086:.055,dart?.099:.069,.081)),3.);
 return res;
}
void main(){
 k=floor(uv.x*6.);dart=k==0.||k==3.;
 vec2 q=2.*vec2(fract(uv.x*6.),uv.y)-1.;
 if(abs(q.x)>.19||q.y>.41||q.y<-.97){color=vec4(0);return;}
 vec3 p=vec3(q,.19);vec2 h;
 for(int i=0;i<42;i++){
  h=creature(p);
  if(h.x<.00065||p.z<-.03)break;
  p.z-=h.x;
 }
 if(h.x>.001){color=vec4(0);return;}
 vec2 e=vec2(.001,0);
 vec3 n=normalize(vec3(creature(p+e.xyy).x-creature(p-e.xyy).x,
   creature(p+e.yxy).x-creature(p-e.yxy).x,creature(p+e.yyx).x-creature(p-e.yyx).x));
 vec3 sun=normalize(vec3(-.76,.53,.6)),H=normalize(sun+vec3(0,0,1));
 float f=fb(p*55.),nl=dot(n,sun),nh=sat(dot(n,H)),fr=pow(1.-sat(n.z),3.);
 float band=fract((-p.y-.16)/(dart?.089:.071)+.5);
 vec3 c=k==0.?vec3(.04,.89,1.):k==1.?vec3(.83,.44,.13):k==2.?vec3(.98,.74,.45):k==3.?vec3(.68,.57,.98):k==4.?vec3(.23,.98,.67):vec3(.97,.24,.32);
 float plate=h.y==0.?smoothstep(.14,.25,band)*(1.-smoothstep(.72,.84,band)):
  h.y==1.?smoothstep(.14,.48,sin(abs(q.x)*55.+q.y*14.+f*2.)):0.;
 vec3 base=mix(vec3(.055,.038,.045),c,plate*(dart?.95:.62));
 if(h.y==3.)base=c*(.3+.18*cos(253.*q.x)*sin(q.y*281.));
 float thickness=0.;
 for(int j=1;j<=12;j++)thickness+=.023*(1.-smoothstep(-.006,.006,creature(p+sun*.023*float(j)).x));
 vec3 through=exp(-thickness*vec3(8.,13.,17.));
 float cavity=sat(creature(p+n*.048).x/.048);
 vec3 rgb=base*(.43+.69*sat(nl)+.28*f)+through*c*.32*(1.-sat(nl));
 rgb*=.55+.45*cavity;
 rgb+=(.46*pow(nh,12.)+.83*pow(nh,85.)+.25*fr)*vec3(.9,.97,1.);
 rgb+=vec3(.43,.66,.87)*pow(sat(dot(n,normalize(vec3(.84,-.2,.49)))),7.);
 if(k==0.)rgb+=vec3(.05,.24,.35)*(.21+plate);
 color=vec4(rgb,1.);
}`;
class Sculpt {
 constructor(){
  this.canvas=document.createElement('canvas');
  const g=this.gl=this.canvas.getContext('webgl2',{alpha:true,preserveDrawingBuffer:true,antialias:false});
  if(!g)return;
  this.space=this.program(skySource);this.hull=this.program(hullSource);
 }
 program(src){
  const g=this.gl,p=g.createProgram();
  for(const [type,code] of [[g.VERTEX_SHADER,`#version 300 es
  out vec2 uv;void main(){uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(uv*2.-1.,0.,1.);}`],[g.FRAGMENT_SHADER,src]]){
   const s=g.createShader(type);g.shaderSource(s,code);g.compileShader(s);
   if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s));
   g.attachShader(p,s);g.deleteShader(s);
  }
  g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p));return p
 }
 paint(p,w,h,args){
  const g=this.gl,im=document.createElement('canvas');
  this.canvas.width=im.width=w;this.canvas.height=im.height=h;
  g.viewport(0,0,w,h);g.useProgram(p);
  for(const [k,v] of Object.entries(args))g.uniform1f(g.getUniformLocation(p,k),v);
  g.drawArrays(g.TRIANGLES,0,3);im.getContext('2d',{willReadFrequently:true}).drawImage(this.canvas,0,0);return im
 }
 configure(tier){
  if(!this.gl||tier===this.tier)return;
  if(!this.atlas){
   const g=this.gl,tex=g.createTexture();
   g.bindTexture(g.TEXTURE_2D,tex);
   g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);
   g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);
   const im=membranes(3);
   g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,im);
   const tissue=this.program(tissueSource);
   this.wings=this.paint(tissue,im.width,im.height,{tier});
   g.deleteTexture(tex);g.deleteProgram(tissue);
   this.size=384;
   this.atlas=this.paint(this.hull,this.size*6,this.size,{tier});
   this.mist=this.paint(this.space,230,460,{tier});
  }
  this.tier=tier;
 }
}
