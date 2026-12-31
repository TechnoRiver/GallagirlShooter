const worlds=["Rainforest river","Dune sea","Tidal islands","Basalt gorge","Volcanic caldera","Glacial peaks","Cedar highlands","Salt canyons"];
const glPrelude=`#version 300 es
precision highp float;
in vec2 uv;
out vec4 color;
uniform float tier;
float sat(float x){return clamp(x,0.,1.);}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
float hash(vec3 p){
 p=fract(p*vec3(.1031,.11369,.13787));p+=dot(p,p.yzx+19.19);return fract((p.x+p.y)*p.z);
}
float noise3(vec3 x){
 vec3 p=floor(x),t=fract(x);t=t*t*(3.-2.*t);
 vec2 o=vec2(0,1);
 return mix(mix(mix(hash(p),hash(p+o.yxx),t.x),mix(hash(p+o.xyx),hash(p+o.yyx),t.x),t.y),
 mix(mix(hash(p+o.xxy),hash(p+o.yxy),t.x),mix(hash(p+o.xyy),hash(p+1.),t.x),t.y),t.z);
}
float fb(vec3 p){
 float a=.54,v=0.;
 for(int i=0;i<5;i++){v+=a*noise3(p);p.xy=rot(.71)*p.xy;p=p*2.14+7.;a*=.48;}
 return v;
}
`;

// Heights in pixels. Y wraps for continuous flight. Multiple frequency bands
// are shared by drainage, relief, rock breakup and the density of the canopy.
function ground(zone,seed,w){
 const h=w*3, N=w*h, S=w/700, tau=2*Math.PI;
 let state=773+zone*7919+seed*4363;
 const rand=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);

 // Periodic value-noise fBm with noninteger lacunarity.
 // Seed each field independently so changing resolution preserves the geography.
 function field(freq,octaves,persistence,salt){
  const a=new Float32Array(N);
  let amp=1,v=seed*1357+zone*779+salt*7927;
  for(let level=0;level<octaves;level++){
   const n=Math.round(freq*2.01**level),m=n*3,t=n+1,grid=new Float32Array(t*m);
   for(let i=0;i<grid.length;i++)grid[i]=((v=Math.imul(1664525,v)+1013904223>>>0)/4294967296-.5)*amp;
   const xs=new Float32Array(w),ix=new Uint16Array(w);
   for(let x=0;x<w;x++){
    let u=x*n/w;ix[x]=u;u-=ix[x];xs[x]=u*u*(3-2*u)
   }
   for(let y=0;y<h;y++){
    const j=y*m/h|0,b=t*j,d=t*((j+1)%m);
    let f=y*m/h-j;f=f*f*(3-2*f);
    for(let x=0,i=y*w;x<w;x++,i++){
     const k=b+ix[x],l=d+ix[x],u=xs[x];
     a[i]+=(grid[k]+u*(grid[k+1]-grid[k]))*(1-f)+(grid[l]+u*(grid[l+1]-grid[l]))*f
    }
   }
   amp*=persistence
  }
  return a
 }
 const wrap=i=>i>=N?i-N:i<0?i+N:i;
 const base=field(3,zone===1?3:6,.51,1),ridge=field(6,zone===1?4:7,.53,2),grain=field(33,5,.57,3);
 const Z=new Float32Array(N),cover=new Float32Array(N),kind=new Uint8Array(N),current=new Uint8Array(h);
 const palettes=[ // mineral base, weathered surfaces, foliage, water
 [[49,63,43],[157,146,111],[91,124,69],[52,105,121]],
 [[120,79,54],[225,190,140],[155,119,86],[63,109,122]],
 [[88,107,85],[220,205,167],[91,131,87],[42,129,141]],
 [[59,62,67],[162,155,145],[104,112,92],[54,105,119]],
 [[65,50,48],[147,123,104],[121,95,78],[229,101,41]],
 [[72,95,115],[227,235,239],[150,173,188],[81,143,161]],
 [[78,89,64],[174,157,113],[66,103,78],[65,108,127]],
 [[113,68,54],[200,158,116],[152,118,105],[108,151,152]]
 ][zone];
 const woods=zone===0||zone===6||zone===2;
 for(let y=0;y<h;y++){
  let t=tau*y/h,u=.51+.197*Math.sin(2*t+seed)+.095*Math.cos(5*t)+.029*Math.sin(9*t);
  const slope=tau/3*(.394*Math.cos(2*t+seed)-.475*Math.sin(5*t)+.261*Math.cos(9*t));
  current[y]=Math.round(128+117*slope/Math.hypot(1,slope));
  for(let x=0,i=y*w;x<w;x++,i++){
   let a=base[i],b=ridge[i],g=grain[i],f=x/w;
   // Erode the drainage line and fold fine ridges onto the large landforms.
   const j=wrap(((y+Math.round((a+b)*S*39))*w)+clamp(x+Math.round((b*38+g*4)*S),0,w-1));
   const fissure=1-Math.abs(ridge[j]*2.2+g*.095);
   let d=Math.abs(f-u+.127*b+.017*g),edge=d-.067-.039*a,z;
   switch(zone){
    case 0:z=Math.min(1,edge*6.3)*(39+39*a)+3.3*g;break;
    case 1:{
     let q=t*13+f*19+a*6+b*1.8+.022*g;
     const stone=Math.max(0,b-.243);
     z=34+25*a+13*Math.sin(q+.77*Math.sin(q))+.46*g+stone*(68+23*fissure+14*g)
       +.16*Math.sin(q*13+g*1.22);break
    }
    case 2:z=(a+.31*b-.048)*76+1.55*g;break;
    case 3:z=19+45*fissure+63*a+7*g-Math.exp(-d*13)*83;break;
    case 4:{
     const r=Math.hypot(f-.5,((y%w)/w-.5))+.092*b+.024*g;
     z=4+7*g+25*a+72*Math.exp(-Math.pow((r-.215)*11,2))-Math.max(0,.17-r)*310+Math.abs(b)*33+6*fissure;break
    }
    case 5:{
     const glacier=clamp(.55+a*2.7+b*.38);
     z=39+100*a+mix(55*fissure+5*g,17*(1-Math.abs(2*b))+.92*g,glacier)-8*Math.abs(b);break
    }
    case 6:z=Math.min(1,edge*5)*(46+61*a+28*fissure)+4.4*g;break;
    default:{
     const r=edge*241+40*a+18*b+3*g;
     z=Math.min(79+g*3,r)+3.8*Math.tanh(2.6*Math.sin(r*.33+g*.71))+2*g+4*fissure;break
    }
   }
   cover[i]=clamp(.47+a*.76+b*.37+g*.22+z*.002);
   if(z<=0){
    kind[i]=2;cover[i]=clamp(1+z*.051+g*.074);
    z=0
   }else if(zone===5)cover[i]=clamp((z-37)*.021+g*.36);
   Z[i]=z*S
  }
 }
 // Cluster foliage into multiple asymmetric lobes. A hard split between
 // planar facets replaces the round pebbles on rocky outcrops.
 const fine=field(139,3,.61,4);
 function stamp(x,y,r,H,z,tone,tree){
  const c=Math.ceil(r),tilt=(rand()-.5)*.82,squash=.8+.7*rand();
  for(let j=-c;j<=c;j++){
   let row=((y+j+h)%h)*w;
   for(let k=Math.max(-c,-x);k<=Math.min(c,w-x-1);k++){
    let p=row+x+k,dx=k/r,dy=j/r,profile;
    if(tree){
     const rr=dx*dx+dy*dy*squash+.16*dx*dy;
     profile=1-rr+fine[p]*.39+grain[p]*.22;
     if(profile<=0)continue;
     profile=zone===6?profile*profile:Math.sqrt(profile)
    }else{
     let v=dy+tilt*dx;
     profile=Math.min(1-.82*Math.abs(dx)-.47*Math.abs(v),
        .95-Math.abs(v)*squash,.73+tilt*dx+.14*dy,.82-.27*dx-.74*v)+fine[p]*.19;
     if(profile<=0)continue
    }
    let top=z+H*profile;
    if(top>Z[p]){
     Z[p]=top;kind[p]=tree?1:3;cover[p]=tone+grain[p]*.21+fine[p]*.19
    }
   }
  }
 }
 for(let n=0;n<(woods?17200:7200);n++){
  let x=rand()*w|0,y=rand()*h|0,i=y*w+x;
  if(kind[i]===1||kind[i]===3)continue;
  let wet=kind[i]===2;
  if(wet&&cover[i]<.81)continue;
  let tree=woods&&!wet&&Z[i]>1.75*S&&Z[i]<S*83&&base[i]+ridge[i]*.51>-.34&&grain[i]>-.4;
  if(!tree&&rand()>(wet?.28:zone===1?.094:woods?.44:.31))continue;
  let r=tree?(zone===6?3+rand()*7:4+rand()**1.6*14):1+rand()**3*(wet?5:12);
  r*=S;
  const z=Z[i],tone=.29+rand()*.69,H=r*(tree?(zone===6?2.65:1.34):1.09);
  stamp(x,y,r,H,z,tone,tree);
  let count=tree?(zone===6?0:5):4;
  for(let j=0;j<count;j++){
   let a=rand()*tau,v=r*(tree?.62:1.13+rand()*.41);
   const px=x+Math.round(Math.cos(a)*v),py=y+Math.round(Math.sin(a)*v);
   if(px<0||px>=w)continue;
   const ratio=tree?.34+rand()*.3:.19+rand()*.36;
   stamp(px,py,ratio*r,ratio*H,z+(tree?.45*H:0),tone+rand()*.23-.12,tree)
  }
 }
 // First visible intersection in an inclined orthographic projection.
 const tile=typeof document==='undefined'?new OffscreenCanvas(w,h):document.createElement('canvas');
 tile.width=w;tile.height=h;
 const ctx=tile.getContext('2d'),im=ctx.createImageData(w,h),dst=im.data;
 const info=new Uint8Array(4*N);
 const reach=[1,2,3,5,8,12,17,23,30,39,50,63,79,98,120,147].map(v=>Math.max(1,Math.round(v*S)));
 const aoStep=w*Math.max(1,Math.round(4*S));
 const horizon=new Int32Array(w);horizon.fill(h);
 for(let y=h+Math.ceil(64*S);y>=0;y--){
  const row=(y%h)*w;
  for(let x=0;x<w;x++){
   const i=row+x,z=Z[i],stop=Math.max(0,Math.round(y-z*.28));
   if(stop>=horizon[x])continue;
   const dx=(Z[i-(x>0?1:0)]-Z[i+(x<w-1?1:0)])*.5,dy=(Z[wrap(i-w)]-Z[wrap(i+w)])*.5;
   let inv=1/Math.sqrt(1+dx*dx+dy*dy),sun=Math.max(0,(.59-.72*dx-.35*dy)*inv),shadow=1;
   for(let l=0;l<reach.length;l++){
    const d=reach[l];if(d>x)break;
    let gap=z+.78*d-Z[wrap(i-d-(d>>1)*w)];
    shadow=Math.min(shadow,clamp(.56+gap/(1.4+.17*d)));if(!shadow)break
   }
   let ao=clamp(1-.039*(Z[wrap(i-aoStep)]+Z[wrap(i+aoStep)]+Z[i-Math.min(5,x)]+Z[i+Math.min(w-1-x,5)]-4*z)/S,.42,1);
   let k=kind[i],wet=k===2,c=cover[i],p=palettes[k===1?2:0],q=palettes[k===1?2:1];
   let albedo=k===1?.57+.69*c:k===3?.82:1;
   if(zone===5&&!wet)c=clamp(c*(.53+inv)+.08);
   if(wet){p=q=palettes[3];albedo=.53+.68*c}
   let lit=albedo*ao*(.26+.094*inv+.93*sun*(.05+.95*shadow))*(zone===5?.81:zone===1?1.05:1);
   if(k===1)lit+=.08*shadow;
   if(zone===4&&wet)lit=.89+.19*grain[i];
   let r=lit*mix(p[0],q[0],c),g=lit*mix(p[1],q[1],c),b=lit*mix(p[2],q[2],c);
   const micro=fine[i]*(wet?2:zone===1?11:15);
   const haze=.047*(r+g+b)+micro;
   for(let j=stop;j<horizon[x];j++){
    const o=4*(x+j*w),rough=(horizon[x]-stop>1?fine[x+j*w]*15:0);
    dst[o]=7+.67*r+haze+rough;dst[o+1]=13+.67*g+haze+rough;dst[o+2]=19+.69*b+haze+rough;dst[o+3]=255;
    // Packed elevation, sunlight, depth-coded water mask and current direction.
    info[o]=Math.min(255,z/S*1.65);
    info[o+1]=shadow*255;
    info[o+2]=wet?64+c*191:0;
    info[o+3]=wet?clamp(current[y%h]+grain[i]*27,0,255):128
   }
   horizon[x]=stop
  }
 }
 ctx.putImageData(im,0,0);tile.relief=info;return tile
}

// A closed circle in noise space prevents a seam in the drifting mist.
const skySource=glPrelude+`
void main(){
 float a=uv.y*6.2831853;
 vec3 q=vec3(uv.x*3.4,cos(a),sin(a));
 float T=1.;vec3 L=vec3(0.);
 for(int i=0;i<10;i++){
  float z=(float(i)+.5)*.1;
  vec3 p=q+z*vec3(.58,.45,.72);
  float d=smoothstep(.44,.75,fb(p+2.9))*sin(z*3.14159);
  float A=1.-exp(-.15*d);
  L+=T*A*mix(vec3(.28,.36,.45),vec3(.94,.96,1.),1.-z);
  T*=1.-A;
 }
 color=vec4(L,1.-T);
}`;


// Prelight just the next sector off the main thread. The synchronous path
// also handles editor jumps and browsers without workers on local files.
let ahead=null;
function primeTerrain(w){
 if(mode!=='play'||state!=='live'||testing||stage+1>=project.stages.length)return;
 const next=stage+1,zone=project.stages[next].zone,key=[zone,next,w].join('/');
 if(ahead?.key===key||!window.OffscreenCanvas||!window.Worker)return;
 ahead?.worker?.terminate();
 const item=ahead={key};
 const code='const clamp='+clamp+',mix='+mix+';\n'+ground+
 ';onmessage=e=>{const t=ground(...e.data),im=t.transferToImageBitmap(),relief=t.relief;postMessage({im,relief},[im,relief.buffer])}';
 const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
 try{
  const worker=item.worker=new Worker(url);
  worker.onmessage=e=>{item.tile=e.data.im;item.relief=e.data.relief;worker.terminate();item.worker=null};
  worker.onerror=()=>{worker.terminate();item.worker=null};
  worker.postMessage([zone,next+1,w]);
 }catch(e){console.warn('Next terrain will be generated on demand',e)}
 finally{URL.revokeObjectURL(url)}
}
