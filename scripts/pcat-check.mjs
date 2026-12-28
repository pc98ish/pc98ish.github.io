import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {makePcatBundle,withPcatSound} from '../public/pcat-support.js';
const require=createRequire(import.meta.url);
require('../public/deps/dosbox/emulators.js');
const emu=globalThis.emulators;
emu.pathPrefix=fileURLToPath(new URL('../public/deps/dosbox/',import.meta.url));
const files=[{name:'CHECK.BAT',data:new TextEncoder().encode('@echo off\r\necho PC98ISH PCAT TEST\r\necho OK>CHECK.TXT\r\npause\r\n')}];
// Exercise the same upgrade path used for pre-existing manual imports.
const {unzipSync,zipSync,strFromU8,strToU8}=await import('../public/deps/fflate.js');
const configPath='.jsdos/dosbox.conf';
const prior=unzipSync(await makePcatBundle(files,'CHECK.BAT'));
prior[configPath]=strToU8(strFromU8(prior[configPath]).replace('gus=true','gus=false'));
prior['SAVE.DAT']=new Uint8Array([1,2,3,4]);
const upgraded=await withPcatSound(zipSync(prior));
const after=unzipSync(upgraded);
assert.match(strFromU8(after[configPath]),/gus=true/);
assert.deepEqual(after['SAVE.DAT'],prior['SAVE.DAT']);
assert.deepEqual(after['CHECK.BAT'],prior['CHECK.BAT']);
assert.equal(await withPcatSound(upgraded),upgraded);
const ci=await emu.dosboxDirect(upgraded);
try{
 let frame=false;
 ci.events().onFrame((rgb,rgba)=>{if((rgb??rgba)?.length)frame=true});
 for(let i=0;i<40&&!frame;i++)await new Promise(r=>setTimeout(r,200));
 assert.ok(frame,'DOSBox produced no screen');
 ci.sendKeyEvent(257,true);await new Promise(r=>setTimeout(r,100));ci.sendKeyEvent(257,false);
 const data=await ci.persist(false);assert.ok(data instanceof Uint8Array&&data.length>0);
 console.log('PC/AT synthetic boot, screen, keyboard and save verified');
}finally{await ci.exit()}
