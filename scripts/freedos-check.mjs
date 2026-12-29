import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PC98} from '../public/engine/dist/index.js';
import {makeFat12} from '../site/fat.js';
import {readRoot} from '../site/folder-sync.js';
import {assembleWorkstation} from '../public/workstation.js';
const pc=await PC98.create({config:{cpu:'i286',clockMultiple:4}});
pc.insertDisk('fdd',0,'freedos.hdm',new Uint8Array(readFileSync(new URL('../public/bundled/freedos.hdm',import.meta.url))));
pc.insertDisk('fdd',1,'game.hdm',makeFat12([{name:'TEST.BAT',data:new TextEncoder().encode('@ECHO OFF\r\nECHO PC98ISH TEST OK\r\n')}]));
pc.reset();let sent=false,ok=false;
for(let i=0;i<4200;i+=30){pc.runFrames(30);pc.drainAudio();const s=pc.textScreen();if(!sent&&/[A-Z]:\\>/i.test(s)){sent=true;pc.typeText('B:\nTEST.BAT\n')}if(sent&&/PC98ISH TEST OK/.test(s)){ok=true;break}}
assert.ok(ok,'Built-in FreeDOS failed to boot and run the test BAT file: '+pc.textScreen());
console.log('Built-in FreeDOS boot and automatic B: program execution verified');

// The separately launched workstation must boot its own menu and see a writable B:.
const work=await PC98.create({config:{cpu:'i286',clockMultiple:4}});
work.insertDisk('fdd',0,'freedos-work.hdm',await assembleWorkstation(new Uint8Array(readFileSync(new URL('../public/bundled/freedos-work.hdm',import.meta.url))),async p=>new Uint8Array(readFileSync('public/approved/'+p.split('/').pop()))));
work.insertDisk('fdd',1,'work-data.hdm',makeFat12([]));work.reset();
let menu=false,checked=false;
for(let i=0;i<4200;i+=30){
 work.runFrames(30);work.drainAudio();const s=work.textScreen();
 if(!menu&&/VZ Editor/.test(s)&&/EL_BASIC/.test(s)&&/CALPET/.test(s)&&/FILE MANAGER/.test(s)&&/A:\\>/.test(s)){menu=true;work.typeText('ECHO WORKDISK OK>B:\\CHECK.TXT\n')}
 if(menu){try{const data=work.readDisk('work-data.hdm');if(readRoot(data).some(f=>f.name==='CHECK.TXT'&&new TextDecoder().decode(f.data).includes('WORKDISK OK'))){checked=true;break}}catch{/* FAT may be mid-write */}}
}
assert.ok(menu&&checked,'FreeDOS workstation menu or B: write not verified: '+work.textScreen());
console.log('FreeDOS workstation menu and writable B: disk verified');
