'use strict';
// Tileable fBm for the animated weather and moving water. Retain intermediate
// octaves for the soft cloud umbra, with small capillary waves in blue.
function weatherNoise(){
 const n=512, count=n*n,field=new Float32Array(count),rgba=new Uint8Array(count*4);
 let state=2394;
 for(let k=0;k<8;k++){
  const m=3<<k,g=new Float32Array(m*m);
  for(let j=0;j<g.length;j++)g[j]=(state=Math.imul(1664525,state)+1013904223>>>0)/4294967296-.5;
  const amp=.61**k;
  for(let y=0;y<n;y++){
   let v=y*m/n,b=Math.floor(v),d=(b+1)%m;
   v-=b;v=v*v*(3-2*v);
   for(let x=0;x<n;x++){
    let u=x*m/n,i=x+n*y,l=Math.floor(u),r=(l+1)%m;
    u-=l;u=u*u*(3-2*u);
    const z=mix(mix(g[b*m+l],g[b*m+r],u),mix(g[d*m+l],g[d*m+r],u),v);
    field[i]+=amp*z;
    if(k===3)rgba[i*4+1]=255*clamp(.5+field[i]);
    if(k===7){
     rgba[i*4]=255*clamp(.5+field[i]);
     rgba[i*4+2]=255*clamp(.5+2.87*(field[i]-(rgba[i*4+1]/255-.5)));
     rgba[i*4+3]=255;
    }
   }
  }
 }
 return rgba
}

const flightSource=glPrelude+`
uniform sampler2D groundMap,relief,weather,umbra;
uniform float clockTime,scroll,zone,clouds;
const vec2 bounds=vec2(700.,900.);
const vec2 size=vec2(700.,2100.);

// Crossfade between two phases of advected wavelets. This avoids stretching
// at bends in the current and keeps the river banks stationary.
float wavelet(vec2 xy,vec2 velocity,float phase){
 vec2 p=xy-velocity*phase;
 vec3 a=textureLod(weather,p/vec2(220.,97.),0.).rgb;
 vec3 b=textureLod(weather,p.yx/vec2(177.,293.)+vec2(0.,.012*clockTime)+.021*a.r,0.).rgb;
 return .45*a.b+.31*b.b+.24*b.r;
}

vec3 stream(vec2 xy,vec3 col,vec4 field){
 float bank=sat((field.b-.25)*1.333);
 float side=clamp((field.a-.5)*2.1,-.96,.96);
 vec2 flow=vec2(side,sqrt(1.-side*side));
 if(zone==2.)flow=vec2(.57,.45);
 if(zone==4.)flow=vec2(.14,.24);
 if(zone==7.)flow*=.43;
 float t=fract(clockTime*.54),v=fract(t+.5);
 vec2 advect=flow*(88.-bank*48.);
 float curl=mix(wavelet(xy,advect,t),wavelet(xy,advect,v),abs(2.*t-1.));
 float glint=smoothstep(.63,.819,curl);
 float strand=smoothstep(.32,.64,curl);
 // Foam follows shallow shelves and the lees of submerged obstacles.
 float lee=textureLod(relief,(xy-flow*5.)/size,0.).b;
 float froth=(1.-smoothstep(.02,.22,lee))*.64+smoothstep(.60,.96,bank)*.74;
 vec3 reflection=vec3(.23,.36,.46)*(.49+.63*strand);
 if(zone==4.)return col*(.73+curl*.62)+vec3(.43,.14,.03)*glint;
 return mix(col,reflection,.26)+vec3(.54,.68,.74)*
  ((.23*glint+.48*glint*glint+.039*strand+froth*strand*.48)*(.35+.65*field.g))+
  vec3(.026,.086,.076)*bank;
}

void main(){
 vec2 p=vec2(uv.x,1.-uv.y)*bounds;
 vec2 world=vec2(p.x,p.y-scroll+2100.);
 vec2 tex=world/size;
 vec4 rec=texture(relief,tex);
 vec3 col=texture(groundMap,tex).rgb;
 if(rec.b>.15)col=stream(world,col,rec);

 // The cloud top and the shadow on its receiver share the same density field.
 // A second, faster octave breaks up the rim. Sun travels down and to the right.
 vec2 light=vec2(1.,.57);
 vec2 wind=vec2(21.,94.)*clockTime;
 vec2 q=(p-wind)/vec2(1090.,1400.)+zone*.147;
 vec2 curl=texture(weather,q*2.21-clockTime*.004).rg-.5;
 q+=.056*curl;
 vec2 low=q-light*(.099-.024*rec.r);
 vec2 cl=texture(weather,q).rg;
 float mass=smoothstep(.606,.967,cl.r+.08*curl.x);
 float shade=smoothstep(.56,.89,texture(weather,low).g+.06*curl.x);
 float overcast=shade*clouds;
 col*=1.-vec3(.39,.35,.28)*overcast;

 // Project a live opacity pass down the sun vector. Mip level controls
 // penumbra size. High surfaces receive a tighter, less displaced shadow.
 float height=sat(rec.r*1.34);
 float distanceToGround=1.-height*.63;
 vec2 shadowUV=(p-light*(44.*distanceToGround)+75.)/(bounds+150.);
 float lod=.19+distanceToGround*1.16;
 float occ=textureLod(umbra,shadowUV,lod).a;
 col*=1.-vec3(.75,.70,.61)*occ*(.36+.64*rec.g)*(1.-.67*overcast);
 float rim=cl.r-texture(weather,q-light*.012).r;
 vec3 mist=mix(vec3(.48,.58,.67),vec3(.98,.99,.99),sat(.55+2.8*rim+.35*curl.x));
 col=mix(col,mist,mass*.38*clouds);
 color=vec4(col,1.);
}`;

class Surface {
 constructor(s){
  this.s=s;
  const gl=s.gl,p=this.program=s.program(flightSource);
  this.mask=document.createElement('canvas');
  this.mask.width=425;this.mask.height=525;
  this.cast=this.mask.getContext('2d');
  gl.useProgram(p);
  this.tex=['groundMap','relief','weather','umbra'].map((id,i)=>{
   const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);
   gl.uniform1i(gl.getUniformLocation(p,id),i);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,i===2?gl.REPEAT:gl.CLAMP_TO_EDGE);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,i===3?gl.CLAMP_TO_EDGE:gl.REPEAT);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,i===3?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
   if(i===2)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,512,512,0,gl.RGBA,gl.UNSIGNED_BYTE,weatherNoise());
   return t
  });
  this.locations=['clockTime','scroll','zone','clouds'].map(k=>gl.getUniformLocation(p,k));
 }
 draw(c,land,offset){
  const s=this.s,g=s.gl,w=canvas.width,h=canvas.height;
  if(s.canvas.width!==w||s.canvas.height!==h){s.canvas.width=w;s.canvas.height=h}
  g.useProgram(this.program);g.viewport(0,0,w,h);
  if(this.last!==land.tile){
   this.last=land.tile;
   g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,this.tex[0]);
   g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,land.tile);
   g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,this.tex[1]);
   g.texImage2D(g.TEXTURE_2D,0,g.RGBA,land.w,land.w*3,0,g.RGBA,g.UNSIGNED_BYTE,land.relief);
  }
  const m=this.cast;
  m.setTransform(.5,0,0,.5,37.5,37.5);m.clearRect(-75,-75,850,1050);
  projectSwarm(m);
  g.activeTexture(g.TEXTURE3);g.bindTexture(g.TEXTURE_2D,this.tex[3]);
  g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,this.mask);
  g.generateMipmap(g.TEXTURE_2D);
  [time,offset,skyZone,wingScale.clouds*.01].forEach((v,j)=>g.uniform1f(this.locations[j],v));
  g.drawArrays(g.TRIANGLES,0,3);
  c.drawImage(s.canvas,0,0,700,900)
 }
}
