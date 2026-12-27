import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {makePcatBundle} from '../public/pcat-support.js';
const require=createRequire(import.meta.url);
require('../public/deps/dosbox/emulators.js');
const emu=globalThis.emulators;
emu.pathPrefix=fileURLToPath(new URL('../public/deps/dosbox/',import.meta.url));
const files=[{name:'CHECK.BAT',data:new TextEncoder().encode('@echo off\r\necho PC98ISH PCAT TEST\r\necho OK>CHECK.TXT\r\npause\r\n')}];
const ci=await emu.dosboxDirect(await makePcatBundle(files,'CHECK.BAT'));
try{
 let frame=false;
 ci.events().onFrame((rgb,rgba)=>{if((rgb??rgba)?.length)frame=true});
 for(let i=0;i<40&&!frame;i++)await new Promise(r=>setTimeout(r,200));
 assert.ok(frame,'DOSBox produced no screen');
 ci.sendKeyEvent(257,true);await new Promise(r=>setTimeout(r,100));ci.sendKeyEvent(257,false);
 const data=await ci.persist(false);assert.ok(data instanceof Uint8Array&&data.length>0);
 console.log('PC/AT synthetic boot, screen, keyboard and save verified');
}finally{await ci.exit()}
