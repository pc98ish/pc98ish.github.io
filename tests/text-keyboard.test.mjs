import test from 'node:test';
import assert from 'node:assert/strict';
import {keyboardRows,keyboardTap,preferTextMode} from '../site/text-keyboard.js';
test('BASIC and utilities default to explicit text mode; games remain game-first',()=>{
 assert.equal(preferTextMode('basic'),true);
 assert.equal(preferTextMode('freedos'),true);
 assert.equal(preferTextMode('fd',true),true);
 assert.equal(preferTextMode('superdepth'),false);
 assert.equal(preferTextMode('microef'),false);
});
test('touch keyboard contains letters, BASIC punctuation, function and editing keys',()=>{
 const normal=keyboardRows().flat(),symbols=keyboardRows({symbols:true}).flat(),lower=keyboardRows({lower:true}).flat();
 for(const c of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789":;=+-*/(),. ')assert.ok(normal.some(k=>k.char===c),c);
 for(const c of 'abcdefghijklmnopqrstuvwxyz')assert.ok(lower.some(k=>k.char===c),c);
 for(const c of '!@#$%&\'^~\\[]<>{}|_?`')assert.ok(symbols.some(k=>k.char===c),c);
 for(const c of ['F1','F10','Enter','Escape','Home','Backspace','Tab','Delete','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Pause'])assert.ok(normal.some(k=>k.code===c),c);
 assert.equal(keyboardRows().length,8);
});
test('text keys use emulator character map and ordered modifier-aware taps',()=>{
 const engine={strokeForChar:c=>c==='+'?{code:38,shift:true}:c==='C'?{code:43,shift:true}:undefined,DOM_CODE_MAP:{Enter:28,Escape:0}};
 assert.deepEqual(keyboardTap({char:'+'},engine),{code:38,shift:true,ctrl:false});
 assert.deepEqual(keyboardTap({char:'C',ctrl:true},engine),{code:43,shift:false,ctrl:true});
 assert.deepEqual(keyboardTap({code:'Enter'},engine),{code:28,shift:false,ctrl:false});
 assert.deepEqual(keyboardTap({code:'Escape'},engine),{code:0,shift:false,ctrl:false});
 assert.equal(keyboardTap({char:'あ'},engine),null);
 assert.equal(keyboardTap({code:'invalid'},engine),null);
});
