// This test makes single, original hardware test tones (not music).
import assert from 'node:assert/strict';
import {PC98} from '../public/engine/dist/index.js';
import {readFileSync} from 'node:fs';
import {makeFat12} from '../site/fat.js';
const disk=name=>new Uint8Array(readFileSync(new URL('../public/bundled/'+name,import.meta.url)));
function peak(samples){let max=0;for(const x of samples)max=Math.max(max,Math.abs(x));return max}
for(const name of ['starchase','numberdash']){
 const pc=await PC98.create({config:{cpu:'i286',clockMultiple:4,soundBoard:'86'}});
 pc.insertDisk('fdd',0,name+'.hdm',disk(name+'.hdm'));pc.reset();let p=0;
 for(let i=0;i<600;i+=5){pc.runFrames(5);p=Math.max(p,peak(pc.drainAudio()))}
 assert.ok(p>100,name+' produced no speaker samples');console.log(name,'speaker peak',p);
}
// Original SSG test program: set channel A period, mixer and volume; then idle.
const bytes=[];
for(const [reg,value] of [[0,0x80],[1,0],[7,0x3e],[8,15]])bytes.push(0xba,0x88,0x01,0xb0,reg,0xee,...Array(50).fill(0x90),0xba,0x8a,0x01,0xb0,value,0xee,...Array(100).fill(0x90));
bytes.push(0xeb,0xfe);
for(const soundBoard of ['86','26k','26k+86']){
 const pc=await PC98.create({config:{cpu:'i286',clockMultiple:4,soundBoard}});
 pc.insertDisk('fdd',0,'freedos.hdm',disk('freedos.hdm'));pc.insertDisk('fdd',1,'audio.hdm',makeFat12([{name:'SNDTEST.COM',data:new Uint8Array(bytes)}]));pc.reset();
 let sent=false,p=0;for(let i=0;i<2400;i+=10){pc.runFrames(10);const a=pc.drainAudio();if(sent)p=Math.max(p,peak(a));if(!sent&&/[A-Z]:\\>/i.test(pc.textScreen())){sent=true;pc.typeText('B:\nSNDTEST.COM\n')}if(p>100)break}
 assert.ok(sent&&p>100,soundBoard+' produced no SSG samples');console.log(soundBoard,'SSG peak',p);
}
