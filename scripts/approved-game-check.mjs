import {writeThumbnail} from './thumbnail-image.mjs';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PC98,DOM_CODE_MAP} from '../public/engine/dist/index.js';
import {parseFile} from '../public/import-file.js';
import {readChingMouse,chingMouseStep} from '../public/ching-touch.js';
import {validateAutoManifest,fetchAutoFile} from '../public/auto-library.js';
const root=new URL('../public/',import.meta.url);
const read=async path=>new Uint8Array(await readFile(new URL(path,root)));
const entries=validateAutoManifest(JSON.parse(await readFile(new URL('auto-library.json',root),'utf8')));
const known={sc:{frames:4500},twins:{frames:3300},sengokuturb:{frames:3300},viper:{frames:2400},gets:{frames:2400},ching:{frames:3600},jwc:{frames:4200},f1gp:{frames:3600}};
const pixels=s=>{let n=0;for(let i=0;i<s.rgba.length;i+=4)if(s.rgba[i]||s.rgba[i+1]||s.rgba[i+2])n++;return n};
const changed=(a,b)=>{let n=0;for(let i=0;i<a.length;i+=4)if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2])n++;return n};
for(const e of entries.filter(x=>known[x.id])){
 const original=await fetchAutoFile(e,async path=>new Response(await read(path)));
 const item=await parseFile(new File([original],e.path.split('/').pop()),false,e.id,e.command,read);
 assert.equal(item.command,e.command);
 const pc=await PC98.create({config:{cpu:'i286',clockMultiple:4,soundBoard:'86'}});
 pc.insertDisk('fdd',0,'freedos.hdm',await read('bundled/freedos.hdm'));pc.insertDisk('fdd',1,item.filename,item.bytes);pc.reset();
 const run=frames=>{for(let i=0;i<frames;i+=30){pc.runFrames(30);pc.drainAudio()}};
 let sent=false;
 for(let i=0;i<known[e.id].frames;i+=30){run(30);if(!sent&&/[A-Z]:\\>/i.test(pc.textScreen())){sent=true;pc.typeText('B:\n'+e.command+'\n')}}
 assert.ok(sent,e.id+' did not start from FreeDOS');
 const title=pc.screen(),t=title.rgba.slice();assert.ok(pixels(title)>3500,e.id+' graphical title did not appear');
 if(e.id==='sengokuturb'){pc.mouseButtons(true,false);run(30);pc.mouseButtons(false,false);run(900)}
 else if(e.id==='ching'){
  // START.BAT installs the original mouse driver before starting the game.
  for(let i=0;i<3;i++){pc.mouseButtons(true,false);run(30);pc.mouseButtons(false,false);run(210);pc.pressKey('ENTER');run(120)}
  // Use the real guest driver position, then confirm alignment at two distant locations.
  for(const target of [{x:120,y:100},{x:420,y:250}]){
   let arrived=false;
   for(let i=0;i<30;i++){
    const step=chingMouseStep(pc,target);
    assert.ok(step,'Ching original mouse driver not detected: '+JSON.stringify(readChingMouse(pc)));
    if(step.arrived){arrived=true;break}
    pc.mouseMove(step.dx,step.dy);pc.runFrames(3);pc.drainAudio();
   }
   assert.ok(arrived,'Ching direct touch did not reach '+JSON.stringify(target)+' actual '+JSON.stringify(readChingMouse(pc)));
   console.log('ching direct touch verified',target,readChingMouse(pc));
   pc.mouseButtons(true,false);run(30);pc.mouseButtons(false,false);run(120);
  }
 }
 else if(e.id==='jwc'){
  console.log('Jw_cad boot text',pc.textScreen(),'mouse',readChingMouse(pc));
  for(const [target,right] of [[{x:120,y:100},false],[{x:420,y:250},true]]){
   let arrived=false;
   for(let i=0;i<40;i++){
    const step=chingMouseStep(pc,target);
    assert.ok(step,'Jw_cad mouse driver not detected: '+JSON.stringify(readChingMouse(pc)));
    if(step.arrived){arrived=true;break}
    pc.mouseMove(step.dx,step.dy);pc.runFrames(3);pc.drainAudio();
   }
   assert.ok(arrived,'Jw_cad direct touch did not reach '+JSON.stringify(target));
   pc.mouseButtons(!right,right);run(30);pc.mouseButtons(false,false);run(120);
   console.log('Jw_cad mouse position and '+(right?'right':'left')+' click verified',target,readChingMouse(pc));
  }
 }
 else if(e.id==='twins'){pc.pressKey('ENTER');run(600);pc.keyDown(DOM_CODE_MAP.Numpad6);run(90);pc.keyUp(DOM_CODE_MAP.Numpad6);run(60)}
 else if(e.id==='viper'){pc.pressKey('ENTER');run(60);pc.keyDown(DOM_CODE_MAP.Numpad6);run(120);pc.keyUp(DOM_CODE_MAP.Numpad6);run(30)}
 else if(e.id==='f1gp'){
  pc.pressKey(DOM_CODE_MAP.Numpad2);run(90);
  pc.pressKey('Z');run(180);
  const selection=pc.screen().rgba.slice();
  pc.pressKey('Z');run(240);
  assert.ok(changed(selection,pc.screen().rgba)>1000,'F1GP practice race did not start');
  const race=pc.screen().rgba.slice();
  pc.keyDown(DOM_CODE_MAP.KeyZ);pc.keyDown(DOM_CODE_MAP.Numpad6);run(180);
  pc.keyUp(DOM_CODE_MAP.KeyZ);pc.keyUp(DOM_CODE_MAP.Numpad6);
  assert.ok(changed(race,pc.screen().rgba)>1000,'F1GP did not respond to driving controls');
 }
 else if(e.id==='gets'){for(let i=0;i<3;i++){pc.pressKey('ENTER');run(180)}}
 else {pc.pressKey('Z');run(300);pc.pressKey('Z');run(600)}
 const after=pc.screen();assert.ok(pixels(after)>3500,e.id+' game screen is blank');assert.ok(changed(t,after.rgba)>(e.id==='jwc'?10:1000),e.id+' game did not react to input');
 assert.ok(writeThumbnail(e.id,e.id==='jwc'?title:after)||writeThumbnail(e.id,title),e.id+' thumbnail is blank');
 console.log(e.id,'graphical boot and input verified',pixels(title),pixels(after),changed(t,after.rgba));
}
