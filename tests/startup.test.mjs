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
