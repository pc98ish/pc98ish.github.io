import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as core from '../public/engine/dist/index.js';
import {keyboardRows,keyboardTap} from '../site/text-keyboard.js';
// Every displayed printable key must be supported by the pinned real emulator.
for(const state of [{},{lower:true},{symbols:true}]){
 for(const key of keyboardRows(state).flat())if(!key.action)assert.ok(keyboardTap(key,core),key.label);
}
const pc=await core.PC98.create({config:{cpu:'i286',clockMultiple:4}});
pc.insertDisk('fdd',0,'freedos.hdm',new Uint8Array(readFileSync(new URL('../public/bundled/freedos.hdm',import.meta.url))));
pc.reset();let ready=false;
for(let i=0;i<4200;i+=30){pc.runFrames(30);pc.drainAudio();if(/[A-Z]:\\>/i.test(pc.textScreen())){ready=true;break}}
assert.ok(ready,pc.textScreen());
const tap=key=>{const s=keyboardTap(key,core);assert.ok(s,key.char||key.code);pc.pressKey(s.code,{shift:s.shift,ctrl:s.ctrl})};
for(const char of 'ECHO PC98ISH 12+34=(56)*7')tap({char});
tap({code:'Enter'});
pc.runFrames(500);pc.drainAudio();
const screen=pc.textScreen();assert.ok(screen.split(/\r?\n/).some(line=>line.trim()==='PC98ISH 12+34=(56)*7'),screen);
console.log('Real FreeDOS receives ordered touch ASCII, BASIC symbols and Enter.');
