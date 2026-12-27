import test from 'node:test';
import assert from 'node:assert/strict';
import {guestCell,visibleCursor,cursorStep} from '../site/cursor-tap.js';
const screen={width:640,height:400,rgba:new Uint8ClampedArray(640*400*4)};
function cursor(row,col,mode='block'){
 screen.rgba.fill(0);
 for(let y=mode==='block'?0:14;y<16;y++)for(let x=0;x<8;x++){
  const i=((row*16+y)*640+col*8+x)*4;screen.rgba.fill(255,i,i+3);
 }
}
test('tap coordinates honor letterbox, zoom and pan',()=>{
 const rect={left:4,top:20,width:320,height:300};
 assert.deepEqual(guestCell({x:6,y:186},rect,{scale:1,x:0,y:0},640,400),{col:0,row:14});
 assert.equal(guestCell({x:50,y:30},rect,{scale:1,x:0,y:0},640,400),null);
 assert.deepEqual(guestCell({x:164,y:170},rect,{scale:2,x:-80,y:0},640,400),{col:50,row:12});
});
test('only move on editable row, in the intended direction, and stop if guest does not follow',()=>{
 cursor(5,7);
 const text='\n'.repeat(5)+'ABCDEF 12345';
 assert.equal(visibleCursor(screen,5,'ABCDEF 12345'),7);
 assert.deepEqual(cursorStep(screen,text,{row:5,col:2}),{key:'ArrowLeft',expected:6});
 assert.deepEqual(cursorStep(screen,text,{row:5,col:12}),{key:'ArrowRight',expected:8});
 assert.equal(cursorStep(screen,text,{row:5,col:2},6),null);
 assert.equal(cursorStep(screen,text,{row:4,col:2}),null);
 cursor(5,12,'underline');
 assert.equal(visibleCursor(screen,5,'ABCDEF 12345'),12);
 assert.equal(cursorStep(screen,text,{row:5,col:20}),null);
});
