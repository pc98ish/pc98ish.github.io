import test from 'node:test';
import assert from 'node:assert/strict';
import {pcatArchive,pcatConfig,pcatKey,pcatChar} from '../site/pcat-support.js';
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
