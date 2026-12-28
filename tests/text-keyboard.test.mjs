import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {nativeText,keyboardTap,preferTextMode} from '../site/text-keyboard.js';
test('BASIC and utilities default to explicit text mode; games remain game-first',()=>{
 assert.equal(preferTextMode('basic'),true);
 assert.equal(preferTextMode('freedos'),true);
 assert.equal(preferTextMode('fd',true),true);
 assert.equal(preferTextMode('superdepth'),false);
 assert.equal(preferTextMode('microef'),false);
});
test('native text preserves ASCII and converts full-width ASCII, rejects other IME scripts',()=>{
 assert.equal(nativeText('10 PRINT "HELLO"'), '10 PRINT "HELLO"');
 assert.equal(nativeText('１０　ＰＲＩＮＴ　＂Ａ＂'), '10 PRINT "A"');
 assert.equal(nativeText('あ'),null);
 assert.equal(nativeText('A\nB'),null);
 assert.equal(nativeText('x'.repeat(257)),null);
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

test('native keyboard view retains PC-98 and landscape special keys',()=>{
 const html=readFileSync(new URL('../site/index.html',import.meta.url),'utf8');
 const block=html.split('id="native-controls"')[1].split('id="mouse-controls"')[0];
 for(const code of ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Escape','Tab','Backspace','Delete','Insert','Home','End','PageUp','PageDown','Pause',...Array.from({length:10},(_,i)=>'F'+(i+1))])assert.ok(block.includes('data-native-key="'+code+'"'),code);
 for(const char of ['z','x','c',' '])assert.ok(block.includes('data-native-char="'+char+'"'),char);
 assert.ok(block.includes('type="submit">ENTER'));
 assert.ok(block.includes('inputmode="text"'));
 assert.ok(!html.includes('id="text-keyboard"'));
});

test('direct symbol bank has punctuation but leaves digits to the native keyboard',()=>{
 const html=readFileSync(new URL('../site/index.html',import.meta.url),'utf8');
 const bank=html.split('id="native-symbols"')[1].split('id="native-other"')[0];
 const decode=s=>s.replace(/&quot;/g,'"').replace(/&#x27;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&');
 const chars=[...bank.matchAll(/data-native-char="([^"]*)"/g)].map(m=>decode(m[1]));
 for(let code=32;code<=126;code++){
  const c=String.fromCharCode(code);
  if(!/[a-z0-9]/i.test(c))assert.ok(chars.includes(c),c);
  if(/[0-9]/.test(c))assert.ok(!chars.includes(c),c);
 }
});

test('compact text controls reserve space for the phone IME and reduce the SPACE row',()=>{
 const html=readFileSync(new URL('../site/index.html',import.meta.url),'utf8');
 const css=readFileSync(new URL('../site/style.css',import.meta.url),'utf8');
 assert.match(html,/native-bottom-row[^>]*><button[^>]*data-native-char=" "/);
 assert.match(css,/native-input-active \.native-bottom-row button\{min-height:22px/);
});
