import test from 'node:test';
import assert from 'node:assert/strict';
import {supportsLocalShortcut,waitForLocalShortcut,validLocalManifest} from '../site/shortcut-ready.js';
import {localManifest} from '../site/local-shortcut.js';
const scope='https://pc98ish.github.io/',id='finalty-at',url=new URL('local-launch/'+id+'/?install=1',scope);
const worker=v=>({state:'activated',scriptURL:scope+'sw.js?v='+v});
const reg=active=>({scope,active});
const manifest=()=>new Response(JSON.stringify(localManifest(id,'Test',true)));
function fixture({registrations,controller,fetcher=()=>manifest(),signal,timeout=10000}){
 let clock=0,reads=0,registers=0;const states=[];
 const container={get controller(){return typeof controller==='function'?controller(reads):controller},
  async getRegistration(){return registrations[Math.min(reads++,registrations.length-1)]},
  async register(){registers++}};
 const run=()=>waitForLocalShortcut({container,workerURL:new URL('sw.js?v=0.1.75',scope),installURL:url,id,timeout,signal,fetcher,now:()=>clock,sleep:async ms=>{clock+=ms},onState:(...args)=>states.push(args)});
 return {run,states,registers:()=>registers};
}
test('compatible old active worker is accepted; exact release equality is not needed',async()=>{
 assert.equal(supportsLocalShortcut(worker('0.1.73')),false);
 assert.equal(supportsLocalShortcut(worker('0.1.74')),true);
 assert.equal(supportsLocalShortcut(worker('0.1.75')),true);
 assert.equal(supportsLocalShortcut(worker('0.2.1')),true);
 const f=fixture({registrations:[reg(worker('0.1.74'))],controller:worker('0.1.74')});
 assert.equal(await f.run(),url);assert.equal(f.registers(),0);assert.equal(f.states[0][0],'manifest');
});
test('registration/update automatically waits for compatible worker, reporting actual phases',async()=>{
 const f=fixture({registrations:[undefined,{...reg(worker('0.1.73')),installing:{state:'installing'}},reg(worker('0.1.75'))],controller:n=>n>=3?worker('0.1.75'):worker('0.1.73')});
 assert.equal(await f.run(),url);
 assert.ok(f.registers()>=1);
 assert.deepEqual(f.states.map(s=>s[0]),['registering','updating','manifest']);
});
test('a compatible active worker can handle the new navigation even if current tab lacks controller',async()=>{
 const f=fixture({registrations:[reg(worker('0.1.74'))],controller:null,fetcher:()=>{throw Error('Do not send private route to network')}});
 assert.equal(await f.run(),url);
});
test('failed manifest checks retry automatically and never accept an unrelated response',async()=>{
 let attempts=0;
 const f=fixture({registrations:[reg(worker('0.1.74'))],controller:worker('0.1.74'),fetcher:()=>++attempts===1?new Response('not found',{status:404}):manifest()});
 assert.equal(await f.run(),url);assert.equal(attempts,2);assert.ok(f.states.some(s=>s[0]==='retry'));
 assert.equal(validLocalManifest(localManifest('poy','Test',true),id),false);
});
test('wait is bounded and cancellation does not navigate',async()=>{
 const f=fixture({registrations:[undefined],controller:null,timeout:1400});
 await assert.rejects(f.run(),/not ready/);
 const c=new AbortController();c.abort();
 const cancelled=fixture({registrations:[reg(worker('0.1.74'))],controller:null,signal:c.signal});
 await assert.rejects(cancelled.run(),{name:'AbortError'});
});
