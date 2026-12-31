import {machine} from '../site/m68k/machine.js';
import {thumbnailPixels} from '../site/thumbnail.js';
import assert from 'node:assert/strict';

export async function probe68(spec,bytes,wasm){
 const item={engine:spec.engine,bytes};
 const m=await machine(item,wasm);
 const title=m.step();
 assert.ok(thumbnailPixels(title),spec.title+' missing title');
 m.step(16);
 const playing=m.step(0);
 assert.notDeepEqual(playing.rgba,title.rgba);
 // Compare two identical timelines with and without movement.
 const reference=await machine(item,wasm);
 reference.step();reference.step(16);reference.step();
 let left,idle;
 for(let i=0;i<5;i++){
  left=m.step(4);
  idle=reference.step();
 }
 assert.notDeepEqual(left.rgba,idle.rgba);
 if(item.engine==='amiga')assert.ok(m.step(16).events&2,'fire');
 return item.engine==='amiga'?playing:title;
}
