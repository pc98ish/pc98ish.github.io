import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {buildCatalog,validateRegistry} from '../scripts/catalog-registry.mjs';
import {playableCatalog} from '../site/catalog-view.js';
import {shortcutCatalog} from '../site/shortcut-core.js';
const builtin=(id,group='games')=>({id,title:id,type:'builtin',group});
const doc=entries=>({schema:1,entries});
const bios={freedos:true,microef:true,starchase:true,numberdash:true,basic:true,elks:true};
test('one registry controls compiled catalog, visible titles and shortcuts',async()=>{
 const result=await buildCatalog(doc([builtin('freedos','os')]),bios,()=>{throw Error('no disk download expected')});
 assert.deepEqual(result.map(e=>e.id),['freedos']);
 assert.deepEqual(playableCatalog(new Map(),result).map(e=>e.id),['freedos']);
 assert.deepEqual(shortcutCatalog(result).map(e=>e.id),['freedos']);
 const saved=new Map([['starchase',{id:'starchase',title:'Star Chase',autoInstalled:true,bytes:'saved'}]]);
 assert.deepEqual(playableCatalog(saved,result).map(e=>e.id),['freedos']);
 assert.equal(saved.get('starchase').bytes,'saved');
 const added=await buildCatalog(doc([builtin('starchase')]),bios,async()=>new Uint8Array([1,2,3]));
 assert.equal(added[0].type,'disk');assert.equal(added[0].size,3);assert.match(added[0].sha256,/^[a-f0-9]{64}$/);
 assert.equal(playableCatalog(saved,added)[0].source,'local');
});
test('registry rejects invalid and duplicate IDs and reports boot failures',async()=>{
 assert.throws(()=>validateRegistry(doc([builtin('unknown')])));
 assert.throws(()=>validateRegistry(doc([builtin('freedos','os'),builtin('freedos','os')])));
 assert.throws(()=>validateRegistry(doc([{...builtin('freedos','os'),publish:'false'}])));
 assert.throws(()=>validateRegistry(doc([builtin('freedos','nosuchgroup')])));
 await assert.rejects(buildCatalog(doc([builtin('freedos','os')]),{},()=>{}),/freedos/);
 assert.deepEqual(await buildCatalog(doc([{...builtin('microef'),publish:false}]),{},()=>{}),[]);
});
test('current maintained registry validates without reading game files',async()=>{
 const source=JSON.parse(await readFile(new URL('../site/approved-packages.json',import.meta.url),'utf8'));
 assert.ok(Array.isArray(validateRegistry(source)));
});

test('registry operation settings are validated and survive compilation',async()=>{
 const entry={...builtin('freedos','os'),controls:'mouse',orientation:'portrait'};
 assert.deepEqual(await buildCatalog(doc([entry]),bios,()=>{}),[entry]);
 assert.throws(()=>validateRegistry(doc([{...entry,controls:'foo'}])));
 assert.throws(()=>validateRegistry(doc([{...entry,orientation:'sideways'}])));
 const source=JSON.parse(await readFile(new URL('../site/approved-packages.json',import.meta.url),'utf8'));
 assert.equal(source.entries.find(e=>e.id==='flixx').controls,'mouse');
 assert.ok(source.entries.every(e=>e.controls&&e.orientation));
});
