import test from 'node:test';
import assert from 'node:assert/strict';
import {canShortcut,localRoute,localManifest,localInstallLink,prepareLocalShortcut,serveLocalShortcut,LOCAL_SHORTCUT_CACHE} from '../site/local-shortcut.js';
import {shortcutManifest} from '../site/shortcut-core.js';
const scope='https://pc98ish.github.io/';
const id='b3db8316-c06e-4dc0-ac35-5b5a66b8d1b8';
function cacheStorage(){
 const entries=new Map();
 const cache={async put(url,r){entries.set(url,r.clone())},async match(url){return entries.get(url)?.clone()}};
 return {entries,async open(name){assert.equal(name,LOCAL_SHORTCUT_CACHE);return cache}};
}
const shell='<head><title>PC98ish</title><link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icon.png"><link rel="apple-touch-icon" href="icon.png"></head><body>player</body>';
test('manual UUID and known IDs qualify without changing the standard publication list',()=>{
 const standard=new Set(['poy']);
 assert.equal(canShortcut({id,origin:'manual'},standard),true);
 assert.equal(canShortcut({id:'poy',origin:'default'},standard),true);
 assert.equal(canShortcut({id,origin:'default'},standard),false);
 assert.equal(canShortcut({id:'../x',origin:'manual'},standard),false);
 assert.equal(canShortcut({id:'boot',origin:'manual'},standard),false);
 assert.equal(localInstallLink(id),'./local-launch/'+id+'/?install=1');
});
test('local route is separate from shared/public URLs and rejects arbitrary paths',()=>{
 const route=p=>localRoute(new URL(p,scope),scope);
 assert.deepEqual(route('local-launch/'+id+'/?install=1'),{id,file:'index.html'});
 assert.deepEqual(route('local-launch/'+id+'/manifest.webmanifest?v=0.1.75'),{id,file:'manifest.webmanifest'});
 assert.deepEqual(route('local-launch/'+id+'/icon-maskable-512.png'),{id,file:'icon-maskable-512.png'});
 for(const p of ['launch/'+id+'/','local-launch/'+id+'/metadata.json','local-launch/boot/','local-launch/%2e%2e/','local-launch/'+id+'/foo','https://other.example/local-launch/'+id+'/'])assert.equal(route(p),null,p);
});
test('manual shortcut has a unique manifest identity and no public sharing path',()=>{
 const m=localManifest('poy','My POY',false);
 assert.notEqual(m.id,shortcutManifest('poy','POY',[]).id);
 const url=new URL('local-launch/poy/manifest.webmanifest',scope);
 assert.equal(new URL(m.start_url,url).href,scope+'local-launch/poy/play.html');
 assert.equal(new URL(m.scope,url).href,scope+'local-launch/poy/');
 assert.equal(new URL(m.icons[0].src,url).href,scope+'icon-compact-v6-192.png');
});
test('local cache provides install page, private manifest and current player shell; missing metadata cannot expose title',async()=>{
 const cs=cacheStorage(),url=await prepareLocalShortcut({id,title:'<test> $& 日本語',origin:'manual'},'',scope,cs);
 assert.equal(url.href,scope+'local-launch/'+id+'/?install=1');
 const serve=(file,c=cs)=>serveLocalShortcut({id,file},scope,'0.1.75',c.open,async()=>shell);
 const manifest=await (await serve('manifest.webmanifest')).json();
 assert.equal(manifest.name,'<test> $& 日本語');
 const launch=await (await serve('index.html')).text();
 assert.ok(launch.includes('&lt;test&gt; $&amp; 日本語'));assert.ok(launch.includes('local-open-browser'));
 const player=await (await serve('play.html')).text();
 assert.ok(player.includes('data-local-game="true"'));assert.ok(player.includes('local-launch/'+id+'/manifest.webmanifest?v=0.1.75'));
 assert.ok(player.includes('<title>&lt;test&gt; $&amp; 日本語</title>'));
 assert.equal(cs.entries.size,1);
 const fresh=await serve('index.html',cacheStorage());assert.equal(fresh.status,404);assert.ok(!(await fresh.text()).includes('日本語'));
});
test('saved thumbnail provides full-bleed maskable and ordinary icon sizes',async()=>{
 const cs=cacheStorage(),savedImage=globalThis.Image,savedDoc=globalThis.document,draws=[];
 try{
  globalThis.Image=class {naturalWidth=160;naturalHeight=100;async decode(){}};
  globalThis.document={createElement:()=>({getContext:(_type,options)=>({fillRect(...args){draws.push([options.alpha,...args])},drawImage(){}}),toBlob(cb){cb(new Blob(['image'],{type:'image/png'}))}})};
  await prepareLocalShortcut({id,title:'Manual',origin:'manual'},'data:image/png;base64,AA==',scope,cs);
  const serve=file=>serveLocalShortcut({id,file},scope,'0.1.75',cs.open,async()=>shell);
  const m=await (await serve('manifest.webmanifest')).json();
  assert.deepEqual(m.icons.map(i=>i.src),['icon-192.png','icon-maskable-192.png','icon-512.png','icon-maskable-512.png']);
  assert.deepEqual(m.icons.filter(i=>i.purpose==='maskable').map(i=>i.sizes),['192x192','512x512']);
  assert.deepEqual(draws,[[false,0,0,192,192],[false,0,0,512,512]]);
  for(const icon of m.icons)assert.equal((await serve(icon.src)).headers.get('content-type'),'image/png');
  assert.equal(cs.entries.size,3);
  // Older installations have only the original cached PNG; the maskable
  // route must still work without generating a new icon or changing its ID.
  assert.equal(await (await serve('icon-maskable-512.png')).text(),await (await serve('icon-512.png')).text());
 }finally{globalThis.Image=savedImage;globalThis.document=savedDoc}
});
test('explicit manual install request inside the parent standalone app shows setup and browser link',async()=>{
 const {readFile}=await import('node:fs/promises');
 const {runInNewContext}=await import('node:vm');
 const {shortcutId,installMode}=await import('../site/shortcut-core.js');
 const source=(await readFile(new URL('../site/shortcut-page.js',import.meta.url),'utf8')).replace(/^import [^\n]+\n/gm,'');
 const nodes=Object.fromEntries(['shortcut-install-native','shortcut-install-help','shortcut-install-message','shortcut-instructions','shortcut-setup','shortcut-play','shortcut-back','local-open-browser','local-copy-url','local-copy-input'].map(name=>[name,{hidden:true,addEventListener(k,fn){this[k]=fn},focus(){}}]));
 const href=scope+'local-launch/'+id+'/?install=1';
 let redirected=false;
 runInNewContext(source,{window:new EventTarget(),document:{body:{dataset:{game:id}},getElementById:key=>nodes[key]},location:{href,replace(){redirected=true}},history:{replaceState(){}},navigator:{userAgent:'Android Chrome',standalone:true},matchMedia:()=>({matches:true}),URL,shortcutId,installMode,t:s=>s,localizeStatic:()=>{},analyticsContext:()=>null,createAnalytics:()=>({record:()=>false,mountSettings:()=>{}})});
 assert.equal(redirected,false);
 assert.equal(nodes['shortcut-setup'].hidden,false);
 assert.equal(nodes['local-open-browser'].hidden,false);
 assert.equal(nodes['local-open-browser'].href,href);
 assert.equal(nodes['local-copy-url'].hidden,false);
});
