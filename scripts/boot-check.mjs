import {readFileSync,writeFileSync} from 'node:fs';
import {PC98} from '../public/engine/dist/index.js';
import {makeFat12} from '../site/fat.js';
import {bundled,startupCommand} from '../site/bundled.js';
const root=new URL('../public/bundled/',import.meta.url);
const read=name=>new Uint8Array(readFileSync(new URL(name,root)));
const result={};
for(const id of Object.keys(bundled)){
 const spec=bundled[id]; let pc,screen='',stage=0,after=0;
 try{
  pc=await PC98.create({config:{cpu:'i286',clockMultiple:4}});
  pc.insertDisk('fdd',0,spec.disk,read(spec.disk));
  if(spec.data)pc.insertDisk('fdd',1,'microef.hdm',makeFat12([{name:'MICROEF.BAS',data:read(spec.data)}]));
  pc.reset();
  for(let i=0;i<4200;i+=30){
   pc.runFrames(30);pc.drainAudio();screen=pc.textScreen();
   if(id==='hello98'&&/Hello world/i.test(screen)||id==='elks'&&/login:/i.test(screen)||id==='basic'&&/ELKS BASIC/i.test(screen)||id==='microef'&&/MICRO E-FOREST/i.test(screen)){result[id]=true;break;}
   if(spec.startup&&pc.frames>=after){const cmd=startupCommand(spec.startup,stage,screen);if(cmd){console.log(id,'step',stage,JSON.stringify(cmd));pc.typeText(cmd);stage++;after=pc.frames+cmd.length*12+180}}
  }
  result[id]??=false;
  console.log(id,result[id]?'booted':'boot not confirmed',screen.slice(-1500));
 }catch(e){result[id]=false;console.log(id,e.message)}
}
writeFileSync(new URL('boot-status.json',root),JSON.stringify(result));
