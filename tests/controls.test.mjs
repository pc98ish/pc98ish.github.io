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
