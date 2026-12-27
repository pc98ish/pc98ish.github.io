import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as core from '../public/engine/dist/index.js';
import {nativeText,keyboardTap} from '../site/text-keyboard.js';
// Every ASCII character accepted from the native keyboard must be supported.
for(let i=32;i<=126;i++){const char=String.fromCharCode(i);assert.ok(keyboardTap({char},core),char)}
const pc=await core.PC98.create({config:{cpu:'i286',clockMultiple:4}});
pc.insertDisk('fdd',0,'freedos.hdm',new Uint8Array(readFileSync(new URL('../public/bundled/freedos.hdm',import.meta.url))));
pc.reset();let ready=false;
for(let i=0;i<4200;i+=30){pc.runFrames(30);pc.drainAudio();if(/[A-Z]:\\>/i.test(pc.textScreen())){ready=true;break}}
assert.ok(ready,pc.textScreen());
const tap=key=>{const s=keyboardTap(key,core);assert.ok(s,key.char||key.code);pc.pressKey(s.code,{shift:s.shift,ctrl:s.ctrl})};
pc.typeText(nativeText('ＥＣＨＯ PC98ISH 12+34=(56)*7'));
tap({code:'Enter'});
pc.runFrames(500);pc.drainAudio();
const screen=pc.textScreen();assert.ok(screen.split(/\r?\n/).some(line=>line.trim()==='PC98ISH 12+34=(56)*7'),screen);
console.log('Real FreeDOS receives native keyboard ASCII, BASIC symbols and Enter.');
