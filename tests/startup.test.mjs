import test from 'node:test';
import assert from 'node:assert/strict';
import {withDeadline,jsonWithDeadline} from '../site/startup.js';
test('startup deadline handles normal, rejected and stalled work',async()=>{
 assert.equal(await withDeadline(Promise.resolve('ok'),100),'ok');
 await assert.rejects(withDeadline(Promise.reject(Error('storage denied')),100),/storage denied/);
 await assert.rejects(withDeadline(new Promise(()=>{}),10),/応答/);
});
test('manifest deadline bounds even a stalled JSON body',async()=>{
 let signal;
 await assert.rejects(jsonWithDeadline('manifest',10,async(_,options)=>{
  signal=options.signal;
  return {ok:true,json:()=>new Promise(()=>{})};
 }),/タイムアウト/);
 assert.equal(signal.aborted,true);
});
test('manifest loader accepts successful JSON and rejects HTTP errors',async()=>{
 assert.deepEqual(await jsonWithDeadline('manifest',100,async()=>({ok:true,json:async()=>({entries:[]})})),{entries:[]});
 await assert.rejects(jsonWithDeadline('manifest',100,async()=>({ok:false,status:503})),/503/);
});

test('an older offline worker cannot serve stale bundled definitions to a new release',async()=>{
 const {readFile}=await import('node:fs/promises');
 const source=file=>readFile(new URL('../site/'+file,import.meta.url),'utf8');
 const [,version]=(await source('sw.js')).match(/const VERSION='([^']+)'/);
 for(const file of ['app.js','auto-library.js','catalog-view.js','platform-mark.js','player-worker.js']){
  assert.ok((await source(file)).includes("from './bundled.js?v="+version+"'"),file);
 }
});
