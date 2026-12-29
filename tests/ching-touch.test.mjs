import test from 'node:test';
import assert from 'node:assert/strict';
import {readChingMouse,chingMouseStep} from '../site/ching-touch.js';
function mock(){
 const mem=new Uint8Array(0x20000),view=new DataView(mem.buffer),base=0x10000;
 view.setUint16(0xcc,0x187,true);view.setUint16(0xce,base/16,true);
 mem.set(new TextEncoder().encode('Zumi Mouse'),base+0x191);
 for(const [offset,n] of [[0x2009,0],[0x200b,624],[0x200d,0],[0x200f,384],[0x2011,1],[0x2013,1],[0x201a,300],[0x201c,200],[0x2026,2],[0x2028,3]])view.setInt16(base+offset,n,true);
 return {pc:{readMemory:(a,n)=>mem.slice(a,a+n)},mem,view,base};
}
test('read actual resident driver cursor and hot spot',()=>{
 const {pc}=mock();
 assert.deepEqual(readChingMouse(pc),{x:302,y:203,minX:2,maxX:626,minY:3,maxY:387,gainX:1,gainY:1});
 assert.deepEqual(chingMouseStep(pc,{x:302,y:203}),{arrived:true});
 assert.deepEqual(chingMouseStep(pc,{x:600,y:80}),{arrived:false,dx:96,dy:-96});
 assert.equal(chingMouseStep(pc,{x:639,y:399}),null);
});
test('unknown driver or invalid coordinates do not click',()=>{
 const {pc,view,base}=mock();
 assert.equal(chingMouseStep(pc,{x:-1,y:20}),null);
 view.setUint16(base+0x201a,65535,true);assert.equal(readChingMouse(pc),null);
 view.setUint16(0xcc,0,true);assert.equal(readChingMouse(pc),null);
});

test('desktop hover clamps to guest boundary and recovers immediately when returning inside',()=>{
 const {pc,view,base}=mock();
 assert.deepEqual(chingMouseStep(pc,{x:639,y:399},{hover:true}),{arrived:false,dx:96,dy:96});
 view.setInt16(base+0x201a,624,true);view.setInt16(base+0x201c,384,true);
 assert.deepEqual(chingMouseStep(pc,{x:639,y:399},{hover:true}),{arrived:true});
 assert.equal(chingMouseStep(pc,{x:639,y:399}),null);
 assert.deepEqual(chingMouseStep(pc,{x:600,y:370},{hover:true}),{arrived:false,dx:-26,dy:-17});
 view.setInt16(base+0x201a,598,true);view.setInt16(base+0x201c,367,true);
 assert.deepEqual(chingMouseStep(pc,{x:600,y:370},{hover:true}),{arrived:true});
});
