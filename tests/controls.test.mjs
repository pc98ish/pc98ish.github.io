import assert from 'node:assert/strict';
import test from 'node:test';
import {lateral,direction} from '../site/input.js';
import {makeFat12,SECTOR,ROOT_START,DATA_START,CAPACITY,dosName} from '../site/fat.js';
test('tilt maps landscape rotations and dead zone',()=>{
 assert.equal(lateral(14,8,90),14);assert.equal(lateral(14,8,270),-14);assert.equal(lateral(14,8,0),8);assert.equal(lateral(null,2,0),null);
 assert.equal(direction(11,0,10),1);assert.equal(direction(7,1,10),1);assert.equal(direction(5,1,10),0);assert.equal(direction(-12,1,10),-1);
});
test('FAT12 stores original bytes, both FATs, correct root and chain',()=>{
 const data=new Uint8Array(1400).map((_,i)=>i%251),im=makeFat12([{name:'TEST.EXE',data}]),view=new DataView(im.buffer);
 assert.equal(im.length,1261568);assert.equal(view.getUint16(11,true),1024);assert.equal(view.getUint16(19,true),1232);
 assert.equal(new TextDecoder().decode(im.subarray(ROOT_START*SECTOR,ROOT_START*SECTOR+11)),'TEST    EXE');
 assert.equal(view.getUint16(ROOT_START*SECTOR+26,true),2);assert.equal(view.getUint32(ROOT_START*SECTOR+28,true),1400);
 assert.deepEqual(im.subarray(DATA_START*SECTOR,DATA_START*SECTOR+1400),data);assert.deepEqual(im.subarray(SECTOR,3*SECTOR),im.subarray(3*SECTOR,5*SECTOR));
});
test('rejects unsupported paths, duplicates and too-large archive',()=>{
 assert.throws(()=>dosName('../X'));assert.throws(()=>makeFat12([{name:'x.exe',data:new Uint8Array(CAPACITY+1)}]));assert.throws(()=>makeFat12([{name:'x.exe',data:new Uint8Array()},{name:'X.exe',data:new Uint8Array()}]));
});

import {startupCommand} from '../site/bundled.js';
test('ELKS startup inputs follow screen prompts',()=>{
 assert.equal(startupCommand('microef',0,'booting\nlogin: '),'root\n');
 assert.equal(startupCommand('microef',0,'booting'),null);
 assert.equal(startupCommand('microef',1,'ELKS\nroot# '),'mount -t msdos /dev/fd1 /mnt\n');
 assert.equal(startupCommand('microef',2,'root# '),'basic /mnt/microef\n');
 assert.equal(startupCommand('microef',3,'ELKS BASIC\nOk\n'),'RUN\n');
 assert.equal(startupCommand('basic',1,'root# '),'basic\n');
});

test('FAT12 preserves halfwidth kana in DOS Shift-JIS',()=>{
 const im=makeFat12([{name:'ﾃﾄｿｽ.EXE',data:new Uint8Array([1])}]);
 assert.deepEqual([...im.subarray(ROOT_START*SECTOR,ROOT_START*SECTOR+11)],[0xc3,0xc4,0xbf,0xbd,32,32,32,32,69,88,69]);
 assert.throws(()=>dosName('テトソス.EXE'));
});

test('browser fullscreen is exclusively requested by the explicit Fullscreen button',async()=>{
 const {readFile}=await import('node:fs/promises');
 const app=await readFile(new URL('../site/app.js',import.meta.url),'utf8');
 assert.equal([...app.matchAll(/\benterFullscreen\s*\(/g)].length,2);
 assert.match(app,/\$\('full'\)\.onclick=[^\n]*else enterFullscreen\(\)/);
 assert.equal([...app.matchAll(/\.requestFullscreen\s*\(/g)].length,1);
 assert.doesNotMatch(app,/fullscreenOnInteraction|shortcutFullscreen/);
 const choose=app.slice(app.indexOf('function chooseOrientation('),app.indexOf("$('mode-switch').onclick"));
 assert.match(choose,/selectedOrientation=direction/);
 assert.match(choose,/syncOrientation\(\)/);
 assert.match(choose,/lockSelectedOrientation\(direction\)/);
 assert.doesNotMatch(choose,/enterFullscreen|requestFullscreen/);
 const show=app.slice(app.indexOf('function showPlayer('),app.indexOf('async function enterFullscreen('));
 assert.match(show,/lockSelectedOrientation\(profile.orientation\)/);
});

test('GAME2 uses the OMF layout but maps round Z/X buttons and rectangular Space to normal guest keys',async()=>{
 const {readFile}=await import('node:fs/promises'),{runInNewContext}=await import('node:vm');
 const {usesArcadeStick}=await import('../site/control-profile.js'),{omfKeys}=await import('../site/pcat-support.js');
 const app=await readFile(new URL('../site/app.js',import.meta.url),'utf8');
 const html=await readFile(new URL('../site/index.html',import.meta.url),'utf8');
 const source=app.slice(app.indexOf('function setGameKeys('),app.indexOf('const omfStick='));
 const profile={controls:'arcade'},stick={hidden:true},player={classList:{toggle(_k,v){this.arcade=v}}};
 const keys=['ArrowUp','ArrowRight','Escape','Enter','KeyZ','KeyX','KeyC','Space'];
 const gameButtons=keys.map(key=>({key,label:key==='Space'?'SPACE':key.startsWith('Key')?key.slice(3):key,aria:null,title:null,button:{
  dataset:{key},classList:{contains:()=>false},closest:()=>key.startsWith('Arrow')?{}:null,
  append(){},setAttribute(){},removeAttribute(){}
 }}));
 const nodes={'player':player,'omf-stick':stick};
 const run=runInNewContext(source+'\nsetGameKeys',{profile,usesArcadeStick,omfKeys,gameButtons,$:k=>nodes[k],document:{createElement:()=>({})},t:x=>x});
 run(null);
 assert.equal(stick.hidden,false);assert.equal(player.classList.arcade,true);
 const byKey=k=>gameButtons.find(b=>b.key===k).button;
 for(const key of ['KeyZ','KeyX','Space','Escape','Enter'])assert.equal(byKey(key).dataset.key,key);
 assert.equal(byKey('KeyC').hidden,true);assert.equal(byKey('ArrowUp').hidden,true);
 assert.equal(byKey('KeyZ').hidden,false);assert.equal(byKey('KeyX').hidden,false);assert.equal(byKey('Space').hidden,false);
 profile.controls='game2';run(null);
 assert.equal(byKey('KeyZ').dataset.key,'Enter');assert.equal(byKey('KeyX').dataset.key,'ShiftRight');assert.equal(byKey('Space').dataset.key,'KeyP');
 profile.controls='game';run(null);
 assert.equal(stick.hidden,true);assert.equal(byKey('KeyC').hidden,false);assert.equal(byKey('KeyZ').dataset.key,'KeyZ');
 const labels=[['game','Game1'],['arcade','GAME2'],['game2','OMF'],['keyboard','KEY'],['mouse','PAD'],['screen','none']];
 for(const [id,label] of labels){
  assert.ok(html.includes('data-quick-controls="'+id+'" aria-pressed="false">'+label+'</button>'));
  assert.equal(html.split('<option value="'+id+'">'+label+'</option>').length-1,2);
 }
});

test('GAME2 and OMF stick haptics start only on directional engagement',async()=>{
 const {readFile}=await import('node:fs/promises'),{runInNewContext}=await import('node:vm');
 const {usesArcadeStick}=await import('../site/control-profile.js');
 const {arcadeStick,arcadeDirectionKeys,arcadeKeyChanges}=await import('../site/pcat-support.js');
 const app=await readFile(new URL('../site/app.js',import.meta.url),'utf8');
 const source=app.slice(app.indexOf('const omfStick='),app.indexOf('function setKey('));
 for(const controls of ['arcade','game2']){
  let pulses=0;
  const events={},stick={addEventListener:(type,cb)=>events[type]=cb,setPointerCapture(){},hasPointerCapture:()=>false,
   classList:{toggle(){},remove(){}},style:{setProperty(){}}};
  runInNewContext(source,{playing:true,profile:{controls},usesArcadeStick,arcadeStick,arcadeDirectionKeys,arcadeKeyChanges,
   $:()=>stick,setKey(){},touchFeedback(){pulses++},logicalPoint:e=>e,logicalRect:()=>({left:-50,top:-50,width:100,height:100})});
  const fire=(type,x=0,y=0,pointerType='touch')=>events['pointer'+type]({pointerId:1,pointerType,button:0,x,y,preventDefault(){}});
  fire('down');fire('move',5);fire('up');assert.equal(pulses,0);
  fire('down');fire('move',35);assert.equal(pulses,1);
  fire('move',35,35);fire('move');fire('up');assert.equal(pulses,1);
  fire('down',-30);fire('cancel');assert.equal(pulses,2);
  fire('down',30,0,'mouse');fire('up');assert.equal(pulses,2);
 }
});
