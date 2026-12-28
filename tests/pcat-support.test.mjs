import test from 'node:test';
import assert from 'node:assert/strict';
import {pcatArchive,pcatCommand,pcatPaths,pcatConfig,pcatKey,pcatChar} from '../site/pcat-support.js';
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
