import test from 'node:test';
import assert from 'node:assert/strict';
import {pcatArchive,pcatCommand,pcatPaths,pcatConfig,pcatSoundConfig,isOmfGame,omfKeys,arcadeStick,pcatKey,pcatChar} from '../site/pcat-support.js';
test('PC/AT archive recognition and safe startup',()=>{
 assert.ok(pcatArchive('FINAT100 (1).LZH'));
 assert.ok(!pcatArchive('FINAL100.LZH'));
 assert.match(pcatConfig('TEST.BAT'),/mount c \.\nc:\nTEST\.BAT/);
 assert.throws(()=>pcatConfig('TEST.BAT\nFORMAT C:'));
});
test('PC/AT keyboard and printable text',()=>{
 assert.equal(pcatKey('ArrowDown'),264);
 assert.equal(pcatKey('F12'),301);
 assert.equal(pcatKey('KeyZ'),90);
 assert.deepEqual(pcatChar('@'),{key:50,shift:true});
 for(let i=32;i<127;i++)assert.ok(pcatChar(String.fromCharCode(i)));
});

test('Dyna Blaster recognizes its specific archive and retains GFX paths',()=>{
 assert.ok(pcatArchive('Bomberman_DOS_EN (1).zip'));
 assert.equal(pcatCommand('Bomberman_DOS_EN.zip'),'DYNA.EXE');
 assert.deepEqual(pcatPaths([{name:'bomberman/DynaBlaster/DYNA.EXE'},{name:'bomberman/DynaBlaster/GFX/01.IMG'}],'Bomberman_DOS_EN.zip'),['DYNA.EXE','GFX/01.IMG']);
 assert.throws(()=>pcatPaths([{name:'OTHER/DYNA.EXE'}],'Bomberman_DOS_EN.zip'));
});

test('PC/AT enables SB16 and GUS on separate resources, idempotently preserving guest startup',()=>{
 const legacy='[dosbox]\nmemsize=16\n[sblaster]\nirq=5\nsbmixer=false\n[gus]\ngus=false\n[autoexec]\nmount c .\nc:\nOMF.EXE\n';
 const upgraded=pcatSoundConfig(legacy);
 assert.match(upgraded,/\[sblaster\]\nsbtype=sb16\nsbbase=220\nirq=7\ndma=1\nhdma=5\nsbmixer=false/);
 assert.match(upgraded,/\[gus\]\ngus=true\ngusbase=240\ngusirq=5\ngusdma=3/);
 assert.ok(upgraded.endsWith('[autoexec]\nmount c .\nc:\nOMF.EXE\n'));
 assert.equal(pcatSoundConfig(upgraded),upgraded);
 assert.equal(pcatSoundConfig(pcatConfig('TEST.BAT')),pcatConfig('TEST.BAT'));
});

test('OMF controls recognize existing PC/AT imports and use native guest keys',()=>{
 assert.ok(isOmfGame({engine:'pcat',id:'random',command:'OMF.EXE'}));
 assert.ok(isOmfGame({engine:'pcat',title:'omf2097（PC/AT）',command:'DOS4GW.EXE'}));
 assert.ok(!isOmfGame({engine:'pcat',title:'other',command:'DOS4GW.EXE'}));
 assert.ok(!isOmfGame({engine:'pc98',command:'OMF.EXE'}));
 assert.equal(omfKeys.KeyZ[0],'Enter');assert.equal(omfKeys.KeyX[0],'ShiftRight');
 assert.equal(omfKeys.Space[0],'KeyP');
 assert.deepEqual(['ArrowUp','ArrowLeft','ArrowDown','ArrowRight'].map(k=>omfKeys[k][0]),['Numpad8','Numpad4','Numpad2','Numpad6']);
 for(const [code] of Object.values(omfKeys))assert.notEqual(pcatKey(code),null);
});

test('arcade lever chooses 8 directions, dead zone and restrained knob travel',()=>{
 const vectors=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]];
 assert.deepEqual(vectors.map(([x,y])=>arcadeStick(x*70,y*70,100).key),['Numpad6','Numpad3','Numpad2','Numpad1','Numpad4','Numpad7','Numpad8','Numpad9']);
 assert.deepEqual(arcadeStick(4,0,100),{key:null,x:0,y:0});
 assert.equal(arcadeStick(20,0,100).key,null);
 assert.equal(arcadeStick(20,0,100,'Numpad6').key,'Numpad6');
 assert.equal(arcadeStick(10,0,100,'Numpad6').key,null);
 assert.equal(arcadeStick(0,0,0).key,null);
 assert.ok(Math.abs(Math.hypot(arcadeStick(1000,1000,100).x,arcadeStick(1000,1000,100).y)-47)<1e-8);
});

test('OMF installed game ZIP uses PC/AT and OMF.EXE, not DOS4GW or installer',()=>{
 assert.ok(pcatArchive('omf2097.zip'));
 assert.ok(pcatArchive('OMF2097 (1).ZIP'));
 assert.equal(pcatCommand('omf2097.zip'),'OMF.EXE');
 assert.equal(pcatPaths([{name:'OMF2097/OMF.EXE'}],'omf2097.zip'),null);
 assert.equal(pcatArchive('omf.zip'),false);
 assert.equal(pcatCommand('omf.zip'),null);
 assert.ok(isOmfGame({engine:'pcat',id:'omf2097',title:'One Must Fall: 2097',command:'OMF.EXE'}));
});

test('GAME2 uses simultaneous arrows for diagonals while OMF retains keypad directions',async()=>{
 const {arcadeDirectionKeys,arcadeKeyChanges}=await import('../site/pcat-support.js');
 const sectors=['Numpad6','Numpad3','Numpad2','Numpad1','Numpad4','Numpad7','Numpad8','Numpad9'];
 assert.deepEqual(sectors.map(k=>arcadeDirectionKeys('arcade',k)),[
  ['ArrowRight'],['ArrowRight','ArrowDown'],['ArrowDown'],['ArrowLeft','ArrowDown'],
  ['ArrowLeft'],['ArrowLeft','ArrowUp'],['ArrowUp'],['ArrowRight','ArrowUp']
 ]);
 assert.deepEqual(sectors.map(k=>arcadeDirectionKeys('game2',k)),sectors.map(k=>[k]));
 assert.deepEqual(arcadeDirectionKeys('arcade',null),[]);
 assert.deepEqual(arcadeDirectionKeys('game', 'Numpad6'),[]);
 // Right -> up-right retains Right instead of briefly releasing it.
 assert.deepEqual(arcadeKeyChanges(['ArrowRight'],['ArrowRight','ArrowUp']),{release:[],press:['ArrowUp']});
 assert.deepEqual(arcadeKeyChanges(['ArrowRight','ArrowUp'],['ArrowUp']),{release:['ArrowRight'],press:[]});
 assert.deepEqual(arcadeKeyChanges(['ArrowUp'],[]),{release:['ArrowUp'],press:[]});
});
