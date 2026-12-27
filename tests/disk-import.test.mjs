import test from 'node:test';
import assert from 'node:assert/strict';
import {chooseBootEntry,diskName,TWO_HD} from '../site/disk-import.js';
test('official FreeDOS ZIP contains two disks; select its 1.23MB 2HD variant',()=>{
 const entries=[{name:'fd98_144.img',size:1474560},{name:'fd98_2hd.img',size:TWO_HD},{name:'READMEja.htm',size:6515}];
 assert.equal(chooseBootEntry(entries),entries[1]);assert.equal(diskName(entries[1].name,TWO_HD),'fd98_2hd.hdm');
 assert.throws(()=>chooseBootEntry([{name:'GAME.EXE',size:100}]));
});
