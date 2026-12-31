import test from 'node:test';
import assert from 'node:assert/strict';
import {parseFile} from '../site/import-file.js';
import {validateFiles} from '../site/share-inbox.js';

const disk=(name,size=143360)=>new File([new Uint8Array(size)],name);
test('Apple II manual and share imports preserve raw sectors',async()=>{
 for(const [ext,format] of [['DSK','do'],['do','do'],['Po','po']]){
  const file=disk('test.'+ext);
  validateFiles([file]);
  for(const platform of ['auto','apple2']){
   const item=await parseFile(file,false,'',null,undefined,platform);
   assert.equal(item.engine,'apple2');
   assert.equal(item.format,format);
   assert.equal(item.bytes.length,143360);
  }
 }
});
test('reject ambiguous sizes and explicit platform mismatches',async()=>{
 await assert.rejects(parseFile(disk('large.po',819200)),/140 KB/);
 await assert.rejects(parseFile(disk('a.do'),false,'',null,undefined,'pcat'),/Apple II/);
 assert.equal((await parseFile(disk('a.hdm',1261568))).engine,undefined);
});
