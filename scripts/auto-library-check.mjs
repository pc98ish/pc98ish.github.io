import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {validateAutoManifest,fetchAutoFile,installAutoQueue} from '../public/auto-library.js';
import {parseFile} from '../public/import-file.js';
import {zipSync} from '../public/deps/fflate.js';
import {createHash} from 'node:crypto';
import {PC98} from '../public/engine/dist/index.js';
const root=new URL('../public/',import.meta.url);
const bytes=async path=>new Uint8Array(await readFile(new URL(path,root)));
const entries=validateAutoManifest(JSON.parse(await readFile(new URL('auto-library.json',root),'utf8')));
// Original, non-musical DOS fixture that prints text and returns.
const com=new Uint8Array([0xba,0x0c,0x01,0xb4,0x09,0xcd,0x21,0xb8,0x00,0x4c,0xcd,0x21,...new TextEncoder().encode('AUTO LIBRARY OK$')]);
const fixture=zipSync({'RUNME.COM':com,'README.TXT':new TextEncoder().encode('Original automatic installation test fixture.')});
const synthetic={id:'test-auto',title:'Auto test',type:'archive',path:'approved/test.zip',command:'RUNME.COM',permission:'original fixture',audioRights:'no music',size:fixture.length,sha256:createHash('sha256').update(fixture).digest('hex')};
const stored=new Map();
const fileFetch=async path=>new Response(path==='./approved/test.zip'?fixture:await bytes(path));
await installAutoQueue([...entries.filter(e=>e.type==='disk'),synthetic],{
 has:id=>stored.has(id),skipped:()=>false,attempted:new Set(),canContinue:()=>true,
 read:e=>fetchAutoFile(e,fileFetch),
 prepare:async(e,b)=>({...await parseFile(new File([b],e.path.split('/').pop()),false,e.id,e.command||null),...(e.type==='archive'?{originalArchive:b}:{})}),
 add:async item=>{stored.set(item.id,item);return true},
 onResult:(_e,state,error)=>{if(state==='failed')throw error}
});
assert.deepEqual(stored.get('test-auto').originalArchive,fixture);
assert.equal(stored.get('test-auto').command,'RUNME.COM');
const pc=await PC98.create({config:{cpu:'i286',clockMultiple:4}});
pc.insertDisk('fdd',0,'freedos.hdm',await bytes('bundled/freedos.hdm'));
pc.insertDisk('fdd',1,'game.hdm',stored.get('test-auto').bytes);pc.reset();let sent=false,ok=false;
for(let i=0;i<3000;i+=20){pc.runFrames(20);pc.drainAudio();const screen=pc.textScreen();if(!sent&&/[A-Z]:\\>/i.test(screen)){sent=true;pc.typeText('B:\nRUNME.COM\n')}if(screen.includes('AUTO LIBRARY OK')){ok=true;break}}
assert.ok(ok,'Automatically registered archive did not run: '+pc.textScreen());
console.log('Verified original archive preserved and automatically registered to a working PC-98 DOS disk.');
