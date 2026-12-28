import test from 'node:test';
import assert from 'node:assert/strict';
import {chooseBootEntry,diskName,TWO_HD,archiveDiskEntries} from '../site/disk-import.js';
test('official FreeDOS ZIP contains two disks; select its 1.23MB 2HD variant',()=>{
 const entries=[{name:'fd98_144.img',size:1474560},{name:'fd98_2hd.img',size:TWO_HD},{name:'READMEja.htm',size:6515}];
 assert.equal(chooseBootEntry(entries),entries[1]);assert.equal(diskName(entries[1].name,TWO_HD),'fd98_2hd.hdm');
 assert.throws(()=>chooseBootEntry([{name:'GAME.EXE',size:100}]));
});

test('DOS program archive does not mistake ordinary IMG resources for disks',()=>{
 const files=[{name:'GAME/PLAY.EXE',size:22000},{name:'GAME/GFX/01.IMG',size:40410},{name:'GAME/GFX/02.IMG',size:54696}];
 assert.deepEqual(archiveDiskEntries(files),[]);
 const disk={name:'GAME/DISK.IMG',size:1474560};
 assert.deepEqual(archiveDiskEntries([...files,disk]),[disk]);
 const structured={name:'GAME/DISK.D88',size:12345};
 assert.deepEqual(archiveDiskEntries([...files,structured]),[structured]);
 const imageOnly={name:'custom.img',size:12345};
 assert.deepEqual(archiveDiskEntries([imageOnly]),[imageOnly]);
});
