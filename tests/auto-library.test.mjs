import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {validateAutoManifest,fetchAutoFile,installAutoQueue,loadLastAutoManifest,rememberAutoManifest} from '../site/auto-library.js';
const bytes=new Uint8Array([1,2,3]);
const sha=createHash('sha256').update(bytes).digest('hex');
const disk={id:'starchase',title:'Star Chase',type:'disk',path:'bundled/starchase.hdm',size:3,sha256:sha};
const archive={id:'example',title:'Example',type:'archive',path:'approved/example.lzh',size:3,sha256:sha,command:'RUN.EXE',permission:'reviewed',audioRights:'reviewed'};
test('automatic registry accepts only bounded project-hosted reviewed packages',()=>{
 assert.equal(validateAutoManifest({schema:1,entries:[disk,archive]}).length,2);
 for(const invalid of [{...archive,path:'https://example.com/a.lzh'},{...archive,path:'approved/../foo.lzh'},{...archive,permission:''},{...archive,audioRights:''},{...archive,command:'RUN & DEL'},{...archive,id:'boot'},{...archive,sha256:''},{...disk,size:65*1024*1024}]){
  assert.throws(()=>validateAutoManifest({schema:1,entries:[invalid]}));
 }
 assert.throws(()=>validateAutoManifest({schema:1,entries:[disk,disk]}));
});
test('download must match the original hash and size',async()=>{
 assert.deepEqual(await fetchAutoFile(disk,async(path,opts)=>{assert.equal(path,'./bundled/starchase.hdm');assert.equal(opts.redirect,'error');return new Response(bytes)}),bytes);
 await assert.rejects(()=>fetchAutoFile(disk,async()=>new Response(new Uint8Array([4,5,6]))),/照合/);
 await assert.rejects(()=>fetchAutoFile(disk,async()=>new Response(new Uint8Array([4]))),/サイズ/);
});
test('auto-install skips existing, manually deleted, and failed packages without overwriting',async()=>{
 const stored=new Map([['starchase',{bytes:'save data'}]]);
 const entries=[disk,archive,{...archive,id:'bad'},{...archive,id:'deleted'},{...archive,id:'race'}];
 const attempted=new Set(),reads=[],outcome=[];
 const ops={has:id=>stored.has(id),skipped:id=>id==='deleted',attempted,canContinue:()=>true,
  read:async e=>{reads.push(e.id);if(e.id==='bad')throw Error('not available');return bytes},
  prepare:async(e,b)=>({bytes:b}),
  add:async item=>{if(item.id==='race'){stored.set(item.id,{bytes:'manual save'});return false}if(stored.has(item.id))return false;stored.set(item.id,item);return true},
  onResult:(e,state)=>outcome.push([e.id,state])};
 await installAutoQueue(entries,ops);
 await installAutoQueue(entries,ops);
 assert.deepEqual(reads,['example','bad','race']);
 assert.equal(stored.get('starchase').bytes,'save data');
 assert.equal(stored.get('race').bytes,'manual save');
 assert.equal(stored.get('example').autoInstalled,true);
 assert.deepEqual(outcome,[['example','added'],['bad','failed'],['race','exists']]);
});
test('background install pauses when the player is busy',async()=>{
 let allowed=true,n=0;
 const attempted=new Set();
 const ops={has:()=>false,skipped:()=>false,attempted,canContinue:()=>allowed,read:async()=>bytes,
 prepare:async()=>({bytes}),add:async()=>{n++;allowed=false;return true},onResult:()=>{}};
 await installAutoQueue([disk,archive],ops);assert.equal(n,1);
 allowed=true;await installAutoQueue([disk,archive],ops);assert.equal(n,2);
});


test('last validated list survives offline startup, including a deliberate empty list',()=>{
 const data=new Map();
 const storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
 assert.equal(loadLastAutoManifest(storage),null);
 assert.equal(rememberAutoManifest([archive],storage),true);
 assert.deepEqual(loadLastAutoManifest(storage),[archive]);
 assert.equal(rememberAutoManifest([{...archive,sha256:'invalid'}],storage),false);
 assert.deepEqual(loadLastAutoManifest(storage),[archive]);
 assert.equal(rememberAutoManifest([],storage),true);
 assert.deepEqual(loadLastAutoManifest(storage),[]);
 assert.equal(loadLastAutoManifest({getItem(){throw Error('denied')}}),null);
});
