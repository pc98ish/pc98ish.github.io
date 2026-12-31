import {PC6001} from './core.js?v=0.1.87';
import {MSX} from './msx.js?v=0.1.87';

const matrix=[
 ...Array.from('0123456789',n=>'Digit'+n),'Minus','Equal','IntlYen','BracketLeft','BracketRight','Semicolon',
 'Quote','Backslash','Comma','Period','Slash','IntlRo',...Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ',c=>'Key'+c),
 'ShiftLeft','ControlLeft','AltLeft','CapsLock','KanaMode','F1','F2','F3',
 'F4','F5','Escape','Tab','Pause','Backspace','End','Enter',
 'Space','Home','Insert','Delete','ArrowLeft','ArrowUp','ArrowDown','ArrowRight'
];
const joy={ArrowUp:1,ArrowDown:2,ArrowLeft:4,ArrowRight:8,KeyZ:16,Space:16,KeyX:32};
const held={Space:128,ArrowLeft:32,ArrowRight:16,ArrowDown:8,ArrowUp:4,Escape:2,ShiftLeft:1};
const ascii={Space:32,ArrowLeft:29,ArrowRight:28,ArrowUp:30,ArrowDown:31,Enter:13,Escape:27,Backspace:8,Tab:9};
export async function machine(item,read){
 const msx=item.engine==='msx',tape=item.kind==='tape';
 const p=msx?new MSX(await read('cbios_main_msx1_jp.rom'),await read('cbios_logo_msx1.rom'),item.bytes):new PC6001();
 if(!msx){
  p.mem.basicRom.set(await read('BASICROM.60'));
  p.mem.cgRom.set(await read('CGROM.60'));
  if(!tape)p.mem.cartRom=item.bytes;
  p.reset();
  if(tape){
   Object.assign(p.tape,{bitQueue:item.bytes,playing:true,hasReadTape:true,
    readSegments:[{startByte:0,endByte:item.bytes.length,baud:1200,gapMs:300,dataStartSample:0,endSample:0}]});
   p.tape.resetReadCursor();
  }
 }
 const pressed=new Map(),queue=[];
 let frame=0,runAt=0;
 function type(s){for(const c of s)p.sub.enqueueKey(c.charCodeAt(0))}
 function key(k,on,char){
  k=k.replace(/^(Shift|Control)Right$/,'$1Left').replace(/^NumpadEnter$/,'Enter');
  if(!on){if(pressed.has(k))pressed.get(k).down=false;return}
  pressed.set(k,{down:true,until:frame+2});
  if(!msx){
   const code=char?.charCodeAt(0)||ascii[k]||(/^(Key[A-Z]|Digit\d)$/.test(k)?k.at(-1).charCodeAt(0):0);
   if(code&&code<256)p.sub.enqueueKey(code);
  }
 }
 function step(samples){
  if(tape){
   if(frame===45)type('2\r');
   if(frame===90)type('CLOAD\r');
   if(!runAt&&p.tape.bytePtr>=16&&!p.sub.tapeReadMode)runAt=frame+20;
   if(runAt&&frame===runAt)type('RUN\r');
  }
  if(queue.length&&frame%4===0){
   const {code,char}=queue.shift();
   const k=code||({' ':'Space','\r':'Enter','\n':'Enter'}[char]||(/\d/.test(char)?'Digit':'Key')+char.toUpperCase());
   key(k,true,char);key(k,false);
  }
  p.psg.joy=255;
  if(msx)p.keys.fill(255);else p.sub.held=0;
  for(const [k,state] of pressed){
   if(!state.down&&frame>=state.until){pressed.delete(k);continue}
   p.psg.joy&=~joy[k];
   const i=matrix.indexOf(k);
   if(msx&&i>=0)p.keys[i>>3]&=~(1<<(i&7));
   if(!msx)p.sub.held|=held[k];
  }
  frame++;
  const cycles=(msx?59736:66560)/400;
  for(let i=0;i<400;i++){
   p.stepCycles(cycles);
   const v=p.psg.step(cycles);
   if(samples)samples[i*2]=samples[i*2+1]=Math.min(32767,v*32767);
  }
  return msx?p.frame():p.vdg.buf32;
 }
 return {p,step,key,queue,release(){pressed.clear();queue.length=0},width:msx?256:320,height:msx?192:216};
}
