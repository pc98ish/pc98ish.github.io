import test from 'node:test';
import assert from 'node:assert/strict';
import {Worker} from 'node:worker_threads';
import {mkdtemp,writeFile,copyFile,mkdir,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {once} from 'node:events';
import {fileURLToPath} from 'node:url';
const source=fileURLToPath(new URL('../site/',import.meta.url));
test('guest frames, input and forced termination are isolated from host',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'pc98ish-worker-'));let w;
 try{
  await mkdir(join(dir,'engine/dist'),{recursive:true});
  await writeFile(join(dir,'package.json'),'{"type":"module"}');
  for(const file of ['player-worker.js','bundled.js','text-keyboard.js','control-profile.js','cursor-tap.js','ching-touch.js','thumbnail.js'])await copyFile(join(source,file),join(dir,file));
  await writeFile(join(dir,'engine/dist/index.js'),`
   export const DOM_CODE_MAP={ArrowLeft:1,KeyZ:2,Enter:28};
   export const strokeForChar=ch=>ch==='A'?{code:29,shift:true}:undefined;
   export class PC98{
    static async create(){return new PC98()}
    frames=0;isPowered=true;screenVersion=0;sampleRate=44100;
    insertDisk(){}reset(){}releaseAllKeys(){} keyUp(){} typeText(text){postMessage({type:'native-text',text})} readDisk(){return new Uint8Array([42])}
    pressKey(code,opts){postMessage({type:'typed',code,opts})}
    mouseMove(dx,dy){postMessage({type:'mouse-move',dx,dy})}
    mouseButtons(left,right){postMessage({type:'mouse-buttons',left,right})}
    keyDown(k){if(k===2){postMessage({type:'frozen'});while(true){}}}
    runFrames(n){this.frames+=n;this.screenVersion++}
    screen(){return {width:2,height:2,version:this.screenVersion,rgba:new Uint8ClampedArray(16)}}
    drainAudio(){return new Int16Array([0,123,-123,0])} textScreen(){return ''}
   }`);
  await writeFile(join(dir,'wrapper.js'),`
   import {parentPort} from 'node:worker_threads';
   globalThis.self=globalThis;globalThis.postMessage=(m,t)=>parentPort.postMessage(m,t);
   await import('./player-worker.js');
   parentPort.on('message',data=>self.onmessage({data}));`);
  w=new Worker(join(dir,'wrapper.js'));
  const waitFor=type=>new Promise((resolve,reject)=>{const timeout=setTimeout(()=>{w.off('message',listener);reject(Error('timeout: '+type))},3000);function listener(m){if(m.type===type){clearTimeout(timeout);w.off('message',listener);resolve(m)}else if(m.type==='error'){clearTimeout(timeout);w.off('message',listener);reject(Error(m.message))}}w.on('message',listener)});
  let next=waitFor('ready');w.postMessage({type:'init',item:{kind:'fdd',filename:'test.hdm',bytes:new Uint8Array(1)}});await next;
  const frame=await waitFor('screen');assert.equal(frame.rgba.length,16);w.postMessage({type:'screenAck'});
  next=waitFor('audio');w.postMessage({type:'audio',enabled:true});const audio=await next;assert.equal(audio.sampleRate,44100);assert.deepEqual(audio.samples,new Int16Array([0,123,-123,0]));
  next=waitFor('disk-saved');w.postMessage({type:'saveDisk'});assert.deepEqual((await next).bytes,new Uint8Array([42]));
  next=waitFor('folder-snapshot');w.postMessage({type:'folderSnapshot'});assert.deepEqual((await next).bytes,new Uint8Array([42]));
  next=waitFor('typed');w.postMessage({type:'tap',char:'A'});assert.deepEqual(await next,{type:'typed',code:29,opts:{shift:true,ctrl:false}});
  next=waitFor('native-text');w.postMessage({type:'text',text:'10 PRINT A'});assert.equal((await next).text,'10 PRINT A');
  next=waitFor('typed');w.postMessage({type:'tap',code:'Enter'});assert.deepEqual(await next,{type:'typed',code:28,opts:{shift:false,ctrl:false}});
  next=waitFor('mouse-move');w.postMessage({type:'mouseMove',dx:9,dy:-3});assert.deepEqual(await next,{type:'mouse-move',dx:9,dy:-3});
  next=waitFor('mouse-buttons');w.postMessage({type:'mouseButtons',buttons:2});assert.deepEqual(await next,{type:'mouse-buttons',left:false,right:true});
  next=waitFor('mouse-buttons');w.postMessage({type:'mouseButtons',buttons:0});assert.deepEqual(await next,{type:'mouse-buttons',left:false,right:false});
  next=waitFor('mouse-buttons');w.postMessage({type:'mouseTap',button:1});assert.deepEqual(await next,{type:'mouse-buttons',left:true,right:false});
  next=waitFor('mouse-buttons');assert.deepEqual(await next,{type:'mouse-buttons',left:false,right:false});
  next=waitFor('frozen');w.postMessage({type:'key',key:'KeyZ',on:true});await next;
  const code=await w.terminate();assert.equal(typeof code,'number');w=null;
 }finally{if(w)await w.terminate();await rm(dir,{recursive:true,force:true})}
});
