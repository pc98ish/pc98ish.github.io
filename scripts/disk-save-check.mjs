// Exercise the pinned real engine with a user-generated DOS disk and a guest write.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PC98} from '../public/engine/dist/index.js';
import {makeFat12} from '../site/fat.js';
const pc=await PC98.create({config:{cpu:'i286',clockMultiple:4}});
const original=makeFat12([{name:'TEST.BAT',data:new TextEncoder().encode('@ECHO OFF\r\nECHO PC98ISH DISK TEST > SAVED.TXT\r\nTYPE SAVED.TXT\r\n')}]);
pc.insertDisk('fdd',0,'freedos.hdm',new Uint8Array(readFileSync(new URL('../public/bundled/freedos.hdm',import.meta.url))));
pc.insertDisk('fdd',1,'game.hdm',original);pc.reset();
let sent=false,ok=false;
for(let i=0;i<4200;i+=30){
 pc.runFrames(30);pc.drainAudio();const screen=pc.textScreen();
 if(!sent&&/[A-Z]:\\>/i.test(screen)){sent=true;pc.typeText('B:\nTEST.BAT\n')}
 if(sent&&/PC98ISH DISK TEST/.test(screen)){ok=true;break}
}
assert.ok(ok,pc.textScreen());
const saved=pc.readDisk('game.hdm');
assert.equal(saved.length,original.length);
assert.notDeepEqual(saved,original);
assert.ok(new TextDecoder().decode(saved).includes('PC98ISH DISK TEST'));
console.log('Guest write appears in saved PC-98 floppy image.');
