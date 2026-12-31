import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {buildCatalog} from '../scripts/catalog-registry.mjs';
import {probe68} from '../scripts/m68k-boot.mjs';
import {bundled} from '../site/bundled.js';
import {parseFile} from '../site/import-file.js';
import {thumbnailPixels} from '../site/thumbnail.js';
const read=p=>readFile(new URL('../site/'+p,import.meta.url));
for(const [id,spec] of Object.entries(bundled).filter(([,s])=>['amiga','x68000'].includes(s.engine))){
 test(spec.title+' registers, boots, starts and moves on 68000',async()=>{
  const doc={schema:1,entries:[{id,type:'builtin',group:'games',title:spec.title}]};
  const [entry]=await buildCatalog(doc,{[id]:true},read);
  const bytes=await read(entry.path);
  const item=await parseFile(new File([bytes],spec.disk),false,id);
  assert.equal(item.engine,spec.engine);
  const screen=await probe68(spec,item.bytes,await read('m68k/cpu.wasm'));
  assert.ok(thumbnailPixels(screen));
 });
}
