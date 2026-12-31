import {probe68} from './m68k-boot.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import {writeThumbnail} from './thumbnail-image.mjs';
import {PC98} from '../public/engine/dist/index.js';
import {makeFat12} from '../site/fat.js';
import {probeAppleDisk} from './apple2-boot.mjs';
import {bundled,startupCommand} from '../site/bundled.js';
const root=new URL('../public/bundled/',import.meta.url);
const read=name=>new Uint8Array(readFileSync(new URL(name,root)));
const result={};
for(const id of Object.keys(bundled)){
 const spec=bundled[id]; let pc,screen='',stage=0,after=0;
 if(['amiga','x68000'].includes(spec.engine)){
  const screen=await probe68(spec,read(spec.disk),readFileSync(new URL('../m68k/cpu.wasm',root)));
  result[id]=writeThumbnail(id,screen);
  continue;
 }
 if(spec.engine==='apple2'){
  const screen=probeAppleDisk(read(spec.disk),spec.title);
  result[id]=writeThumbnail(id,screen);
  continue;
 }
 try{
  pc=await PC98.create({config:{cpu:'i286',clockMultiple:4}});
  pc.insertDisk('fdd',0,spec.disk,read(spec.disk));
  if(id==='freedos')pc.insertDisk('fdd',1,'work-data.hdm',makeFat12([]));
  if(spec.data)pc.insertDisk('fdd',1,'microef.hdm',makeFat12([{name:'MICROEF.BAS',data:read(spec.data)}]));
  pc.reset();
  for(let i=0;i<4200;i+=30){
   pc.runFrames(30);pc.drainAudio();screen=pc.textScreen();
   if(id==='freedos'&&/VZ Editor/.test(screen)&&/[A-Z]:\\>/i.test(screen)||id==='starchase'&&/STAR CHASE/i.test(screen)||id==='numberdash'&&/NUMBER DASH/i.test(screen)||id==='hello98'&&/Hello world/i.test(screen)||id==='elks'&&/login:/i.test(screen)||id==='basic'&&/ELKS BASIC/i.test(screen)||id==='microef'&&/MICRO E-FOREST/i.test(screen)){
    if(id==='starchase'||id==='numberdash'){
     pc.runFrames(20);const before=pc.textScreen();pc.pressKey('RIGHT');pc.runFrames(30);screen=pc.textScreen();
     result[id]=id==='starchase'?screen.lastIndexOf('@')===before.lastIndexOf('@')+1:/YOUR NUMBER:\s*01/.test(screen);
    }else result[id]=true;break;}
   if(spec.startup&&pc.frames>=after){const cmd=startupCommand(spec.startup,stage,screen);if(cmd){console.log(id,'step',stage,JSON.stringify(cmd));pc.typeText(cmd);stage++;after=pc.frames+cmd.length*12+180}}
  }
  result[id]??=false;
  if(result[id])writeThumbnail(id,pc.screen());
  console.log(id,result[id]?'booted':'boot not confirmed',screen.slice(-1500));
 }catch(e){result[id]=false;console.log(id,e.message)}
}
writeFileSync(new URL('boot-status.json',root),JSON.stringify(result));

// These original bundled games must be playable, not merely reach their title.
if(!result.starchase||!result.numberdash)throw Error('Bundled game input check failed');
