import test from 'node:test';
import assert from 'node:assert/strict';
import {pcatArchive,pcatCommand,pcatPaths,pcatConfig,pcatSoundConfig,pcatKey,pcatChar} from '../site/pcat-support.js';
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
