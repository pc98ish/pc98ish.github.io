import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {buildCatalog} from '../scripts/catalog-registry.mjs';
import {probeAppleDisk} from '../scripts/apple2-boot.mjs';
import {bundled} from '../site/bundled.js';
import {parseFile} from '../site/import-file.js';
import {thumbnailPixels} from '../site/thumbnail.js';
import {playableCatalog} from '../site/catalog-view.js';
import {shortcutCatalog} from '../site/shortcut-core.js';

const read=path=>readFile(new URL('../site/'+path,import.meta.url));
test('Apple II boot disks accept input and install through the standard catalog',async()=>{
 const entries=Object.entries(bundled).filter(([,s])=>s.engine==='apple2')
  .map(([id,s])=>({id,title:s.title,type:'builtin',group:'games'}));
 const status={};
 for(const {id,title} of entries){
  const disk=await read('bundled/'+bundled[id].disk);
  const screen=probeAppleDisk(disk,title);
  assert.ok(thumbnailPixels(screen));
  status[id]=true;
 }
 const built=await buildCatalog({schema:1,entries},status,read);
 assert.equal(shortcutCatalog(built).length,entries.length);
 assert.equal(playableCatalog(new Map(),built).length,entries.length);
 for(const e of built){
  const item=await parseFile(new File([await read(e.path)],e.path.split('/').pop()));
  assert.equal(item.engine,'apple2');
 }
});
