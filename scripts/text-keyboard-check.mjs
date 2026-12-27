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

// A real FreeDOS line editor should follow the tap, including insertion at the target.
const {cursorStep,visibleCursor}=await import('../site/cursor-tap.js');
pc.typeText('ABCDEF');pc.runFrames(100);
const row=pc.textScreen().split('\n').findIndex(line=>line.includes('ABCDEF'));
assert.ok(row>=0,pc.textScreen());
const initial=visibleCursor(pc.screen(),row,pc.textScreen().split('\n')[row]);
assert.ok(initial>=4);
const target={row,col:initial-4};let previous=null;
for(let i=0;i<4;i++){const step=cursorStep(pc.screen(),pc.textScreen(),target,previous);assert.ok(step);pc.pressKey(core.DOM_CODE_MAP[step.key]);pc.runFrames(12);previous=step.expected}
assert.equal(visibleCursor(pc.screen(),row,pc.textScreen().split('\n')[row]),target.col);
pc.typeText('X');pc.runFrames(50);assert.ok(pc.textScreen().includes('ABXCDEF'),pc.textScreen());
console.log('Real FreeDOS cursor follows a tap and inserts at the intended column.');
