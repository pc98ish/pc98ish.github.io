import {machine} from './machine.js?v=0.1.87';
let emu,timer,visible=true,audio=false,pending=false;
async function read(name){
 const r=await fetch(new URL(name+'?v=0.1.87',import.meta.url));
 if(!r.ok)throw Error(name+' を取得できません');
 return new Uint8Array(await r.arrayBuffer());
}
function fail(e){clearInterval(timer);postMessage({type:'error',message:e.message})}
function tick(){
 if(!visible)return;
 try{
  const samples=audio?new Int16Array(800):null;
  let pixels=emu.step(samples);
  // Fast-forward byte transfer while the BASIC cassette motor is running.
  for(let n=1;n<8&&emu.p.sub?.tapeReadMode;n++)pixels=emu.step();
  if(samples)postMessage({type:'audio',samples,sampleRate:24000},[samples.buffer]);
  if(!pending){
   pending=true;
   const rgba=new Uint8ClampedArray(pixels.buffer.slice(0));
   postMessage({type:'screen',width:emu.width,height:emu.height,rgba},[rgba.buffer]);
  }
 }catch(e){fail(e)}
}
self.onmessage=async({data:m})=>{
 try{
  switch(m.type){
   case 'init':
    emu=await machine(m.item,read);
    postMessage({type:'ready'});timer=setInterval(tick,1000/60);break;
   case 'visible':visible=m.visible;break;
   case 'audio':audio=m.enabled;break;
   case 'screenAck':pending=false;break;
   case 'key':emu?.key(m.key,m.on);break;
   case 'release':emu?.release();break;
   case 'tap':emu?.queue.push(m);break;
   case 'text':for(const char of m.text)emu?.queue.push({char});break;
  }
 }catch(e){fail(e)}
};
