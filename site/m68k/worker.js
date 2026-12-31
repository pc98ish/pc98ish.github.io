import {machine} from './machine.js?v=0.1.88';
const keys=new Map(),bits={ArrowUp:1,ArrowDown:2,ArrowLeft:4,ArrowRight:8,KeyZ:16,KeyX:32,Enter:16,Space:16};
let game,timer,visible=true,audio=false,pending=false,frame=0,remaining=0,impact=false;
function sound(flags){
 if(flags&14){impact=!!(flags&8);remaining=impact?4200:flags&4?2200:1200}
 if(!remaining)return;
 const samples=new Int16Array(960);
 for(let i=0;i<480&&remaining;i++,remaining--){
  const wave=impact?Math.random()*2-1:Math.sin(remaining*remaining*0.00009);
  samples[i*2]=samples[i*2+1]=wave*Math.min(3000,remaining*4);
 }
 postMessage({type:'audio',samples,sampleRate:24000},[samples.buffer]);
}
function fail(e){clearInterval(timer);postMessage({type:'error',message:e.message})}
function tick(){
 if(!visible)return;
 try{
  let pad=0;
  for(const [key,state] of keys){
   if(!state.down&&state.until<=frame)keys.delete(key);
   else pad|=bits[key];
  }
  frame++;
  const screen=game.step(pad);
  if(audio)sound(screen.events);
  if(!pending){
   pending=true;
   postMessage({type:'screen',...screen},[screen.rgba.buffer]);
  }
 }catch(e){fail(e)}
}
self.onmessage=async({data:m})=>{
 try{
  if(m.type==='init'){
   const r=await fetch(new URL('./cpu.wasm?v=0.1.88',import.meta.url));
   if(!r.ok)throw Error('68000 CPU を取得できません');
   game=await machine(m.item,await r.arrayBuffer());
   postMessage({type:'ready'});timer=setInterval(tick,20);
  }else if(m.type==='key'){
   if(m.on)keys.set(m.key,{down:true,until:frame+2});
   else if(keys.has(m.key))keys.get(m.key).down=false;
  }else if(m.type==='release')keys.clear();
  else if(m.type==='screenAck')pending=false;
  else if(m.type==='audio')audio=m.enabled;
  else if(m.type==='visible')visible=m.visible;
 }catch(e){fail(e)}
};
