// Test the exact relief generator without a display or GPU.
const fs = require('fs'), assert = require('node:assert/strict');
const source = ['sky','routes'].map(x=>fs.readFileSync(__dirname+'/../src/'+x+'.js','utf8')).join('\n');
class OffscreenCanvas {
 constructor(width,height){ Object.assign(this,{width,height}) }
 getContext(){ return this }
 createImageData(w,h){ return {data:new Uint8ClampedArray(4*w*h)} }
 putImageData(im){this.pixels=im.data}
}
const {ground,worlds,defaults}=new Function('OffscreenCanvas',source+'\nreturn {ground,worlds,defaults}')(OffscreenCanvas);
const {stages}=defaults();
assert.equal(new Set(stages.map(s=>s.zone)).size,worlds.length);
for(const [i,{zone}] of stages.entries()){
 const {pixels:p,width:w,height:h,relief:fields}=ground(zone,i+1,245);
 assert.equal(fields.length,4*w*h);
 let water=0,land=0,high=0,shade=0;
 let lo=255,hi=0,variation=0,seam=0;
 for(let j=0;j<p.length;j+=4){
  assert.equal(p[j+3],255);
  if(fields[j+2])water++;else land++;
  if(fields[j]>12)high++;
  if(fields[j+1]<128)shade++;
  lo=Math.min(lo,p[j+1]);hi=Math.max(hi,p[j+1]);
  const dy=Math.abs(p[j+1]-p[(j+4*w+1)%p.length]);
  variation+=dy;if(j>=p.length-4*w)seam+=dy
 }
 assert(land>500&&high>500&&shade>500);
 if([0,2,3,4,6,7].includes(zone))assert(water>500);
 assert(hi-lo>45&&seam/w<4*variation/(w*h)+1);
 console.log(worlds[zone],lo,hi,'mean vertical jump',(variation/(w*h)).toFixed(2),'wrap',(seam/w).toFixed(2))
}
