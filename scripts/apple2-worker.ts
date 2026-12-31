import { Apple2 } from './js/apple2';
import DiskII from './js/cards/disk2';

let machine: Apple2, drive: DiskII;
let audio=false, pending=false, visible=true;
const keys:Record<string,number>={Enter:13,NumpadEnter:13,Escape:27,Space:32,Tab:9,
 ArrowLeft:8,ArrowRight:21,ArrowUp:11,ArrowDown:10,Backspace:127,Delete:127,
 Comma:44,Period:46,Slash:47,Minus:45,Equal:61,Semicolon:59,Quote:39};
const held=new Set<string>();
function key(code:string,on:boolean){
 const io=machine.getIO();
 if(on)held.add(code);else held.delete(code);
 io.buttonDown(0,held.has('KeyZ'));
 io.buttonDown(1,held.has('KeyX'));
 io.paddle(0,held.has('ArrowLeft')?0:held.has('ArrowRight')?1:.5);
 io.paddle(1,held.has('ArrowUp')?0:held.has('ArrowDown')?1:.5);
 if(!on){io.keyUp();return}
 const ascii=keys[code]??(/^(Key[A-Z]|Digit\d|Numpad\d)$/.test(code)?code.slice(-1).charCodeAt(0):undefined);
 if(ascii!==undefined)io.keyDown(held.has('ControlLeft')||held.has('ControlRight')?ascii&31:ascii);
}
async function boot(item){
 const screen=new OffscreenCanvas(560,384);
 const ctx=screen.getContext('2d',{willReadFrequently:true})!;
 machine=new Apple2({canvas:screen,e:true,enhanced:true,gl:false,tick(){
  if(pending||!visible)return;
  const rgba=ctx.getImageData(0,0,560,384).data;
  pending=true;
  self.postMessage({type:'screen',width:560,height:384,rgba},[rgba.buffer]);
 }});
 await machine.ready;
 const io=machine.getIO();
 io.sampleRate(44100,1024);
 io.addSampleListener(data=>{
  if(!audio||!visible)return;
  const samples=new Int16Array(data.length*2);
  data.forEach((v,i)=>samples[2*i]=samples[2*i+1]=v*16000);
  self.postMessage({type:'audio',sampleRate:44100,samples},[samples.buffer]);
 });
 drive=new DiskII(io,{driveLight(){},dirty(){},label(){}});
 io.setSlot(6,drive);
 await drive.setBinary(1,item.filename,item.format,item.bytes.slice().buffer);
 machine.getMMU()?.reset();
 machine.reset();
 if(visible)machine.run();
 self.postMessage({type:'ready'});
}
let started=false;
self.onmessage=async({data:m})=>{
 try{
  if(m.type==='init'){audio=m.audioEnabled;await boot(m.item);started=true;return}
  if(m.type==='visible'){visible=m.visible;if(started)visible?machine.run():machine.stop()}
  if(!started)return;
  switch(m.type){
   case 'screenAck':pending=false;break;
   case 'audio':audio=m.enabled;break;
   case 'key':key(m.key,m.on);break;
   case 'release':for(const k of held)key(k,false);break;
   case 'tap':
    if(m.char){machine.getIO().keyDown(m.char.charCodeAt(0)&(m.ctrl?31:127));machine.getIO().keyUp()}
    else {key(m.code,true);key(m.code,false)}
    break;
   case 'text':machine.getIO().setKeyBuffer(m.text.replace(/\n/g,'\r'));break;
   case 'saveDisk':{
    const disk=await drive.getBinary(1);
    if(!disk||disk.data.byteLength!==143360)throw Error('Invalid disk');
    self.postMessage({type:'disk-saved',bytes:new Uint8Array(disk.data)},[disk.data]);
   }
  }
 }catch(e){self.postMessage({type:m.type==='saveDisk'?'disk-save-error':'error',message:e.stack})}
};
