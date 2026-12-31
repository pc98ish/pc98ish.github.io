import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,readFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {inflateSync} from 'node:zlib';
import {tmpdir} from 'node:os';
import {runInNewContext} from 'node:vm';
import {shortcutId,directGame,gameLink,shareLink,installLink,installMode,shortcutManifest,shortcutCatalog} from '../site/shortcut-core.js';
import {bindShortcutPress} from '../site/shortcut-press.js';
import {generateShortcuts,squareIcon,iconCrop,launcherHTML,playerHTML} from '../scripts/generate-shortcuts.mjs';
import {pngThumbnail} from '../scripts/thumbnail-image.mjs';

test('game route validates an explicit ID and never accepts an arbitrary URL',()=>{
 assert.equal(directGame('https://pc98ish.github.io/?game=ching'),'ching');
 for(const id of ['../ching','https://evil.example','boot','a/b','']){assert.equal(shortcutId(id),false);assert.equal(installLink(id),null);assert.equal(directGame('https://pc98ish.github.io/?game='+encodeURIComponent(id)),null)}
 assert.equal(installLink('ching'),'./launch/ching/?install=1');
 assert.equal(gameLink('ching'),'./?game=ching');
});
test('separate stable manifest identities and address-bar-free display',()=>{
 const a=shortcutManifest('ching','青海',[]),b=shortcutManifest('poy','POY',[]);
 assert.notEqual(a.id,b.id);assert.equal(a.display,'standalone');
 const url='https://pc98ish.github.io/launch/ching/manifest.webmanifest';
 assert.equal(new URL(a.start_url,url).href,'https://pc98ish.github.io/launch/ching/play.html');
 assert.equal(new URL(a.scope,url).href,'https://pc98ish.github.io/launch/ching/');
 assert.equal(installMode('https://pc98ish.github.io/launch/ching/?install=1'),true);
 assert.equal(installMode('https://pc98ish.github.io/launch/ching/?install=1',true),false);
 assert.equal(installMode('https://pc98ish.github.io/launch/ching/'),false);
});
test('only entries in the generated catalog get shortcuts',()=>{
 const a=shortcutCatalog([{id:'ching',title:'青海'},{id:'starchase',title:'Star Chase'}],{freedos:true,elks:false,starchase:true},{freedos:{title:'FreeDOS'},elks:{title:'ELKS'},starchase:{title:'Star Chase'}});
 assert.deepEqual(a.map(x=>x.id),['ching','starchase']);
});
test('generated icons are square and correctly sized; markup escapes titles',()=>{
 const rgba=new Uint8Array(160*100*4);rgba.fill(255);
 for(const n of [192,512])for(const mask of [false,true]){
  const png=squareIcon(rgba,n,mask);assert.equal(png.readUInt32BE(16),n);assert.equal(png.readUInt32BE(20),n);
 }
 const html=launcherHTML('ching','<青海> & "test"','icon-192.png','0.1.52');
 assert.match(html,/&lt;青海&gt; &amp; &quot;test&quot;/);assert.match(html,/apple-touch-icon/);assert.match(html,/shortcut-page\.js\?v=0\.1\.52/);
});
test('full-bleed icon removes dark outer borders and fills every pixel',()=>{
 const rgba=new Uint8Array(160*100*4);
 for(let y=0;y<100;y++)for(let x=0;x<160;x++){
  const i=(y*160+x)*4;rgba[i+3]=255;
  if(x>=15&&x<145&&y>=10&&y<90){rgba[i]=90;rgba[i+1]=170;rgba[i+2]=210}
 }
 assert.deepEqual(iconCrop(rgba),{x:40,y:10,side:80});
 for(const mask of [true,false]){
  const size=192,png=squareIcon(rgba,size,mask);const chunks=[];
  for(let off=8;off<png.length;){const n=png.readUInt32BE(off);if(png.toString('ascii',off+4,off+8)==='IDAT')chunks.push(png.subarray(off+8,off+8+n));off+=n+12}
  const raw=inflateSync(Buffer.concat(chunks));
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){const i=y*(size*4+1)+1+x*4;assert.deepEqual([...raw.subarray(i,i+4)],[90,170,210,255]);}
 }
});
test('long press opens exactly once, moving cancels, right click works',t=>{
 t.mock.timers.enable({apis:['setTimeout']});
 const el=new EventTarget();el.isConnected=true;el.classList={add(){}};el.setAttribute=()=>{};
 let opened=0;bindShortcutPress(el,()=>opened++);
 const trigger=(type,props={})=>el.dispatchEvent(Object.assign(new Event(type,{cancelable:true}),props));
 trigger('pointerdown',{button:0,isPrimary:true,pointerId:1,clientX:5,clientY:5});
 t.mock.timers.tick(520);assert.equal(opened,1);
 trigger('pointerup',{pointerId:1});
 trigger('pointerdown',{button:0,isPrimary:true,pointerId:2,clientX:5,clientY:5});
 trigger('pointermove',{pointerId:2,clientX:5,clientY:30});
 t.mock.timers.tick(520);assert.equal(opened,1);
 trigger('contextmenu',{clientX:5,clientY:5});assert.equal(opened,2);
});
test('build emits per-title manifest, icon assets, entry page and offline registry',async()=>{
 const root=await mkdtemp(join(tmpdir(),'pc98-shortcut-'));
 try{
  await mkdir(join(root,'bundled'));await mkdir(join(root,'thumbnails'));
  const put=(p,x)=>writeFile(join(root,p),JSON.stringify(x));
  await put('auto-library.json',{entries:[{id:'ching',title:'青海'},{id:'freedos',title:'FreeDOS(98)',type:'builtin',group:'os'}]});
  await put('bundled/boot-status.json',{freedos:true});
  await put('manifest.webmanifest',{icons:[{src:'favicon.png',sizes:'192x192',purpose:'any',type:'image/png'},{src:'favicon512.png',sizes:'512x512',purpose:'any',type:'image/png'}]});
  await put('offline-assets.json',['index.html']);await writeFile(join(root,'index.html'),'<head><title>PC98ish</title><link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="favicon.png"><link rel="apple-touch-icon" href="favicon.png"></head><body>Preview 0.1.52</body>');
  const rgba=new Uint8Array(160*100*4).fill(255);await writeFile(join(root,'thumbnails/ching.png'),pngThumbnail(rgba));
  await generateShortcuts(root);
  const get=async p=>JSON.parse(await readFile(join(root,p),'utf8'));
  const manifest=await get('launch/ching/manifest.webmanifest');
  assert.equal(manifest.name,'青海');assert.equal(manifest.display,'standalone');assert.equal(manifest.icons.length,4);
  assert.ok((await get('offline-assets.json')).includes('launch/ching/maskable-fill-512.png'));
  assert.ok((await get('offline-assets.json')).includes('launch/ching/index.html'));
  assert.ok((await get('offline-assets.json')).includes('launch/ching/play.html'));
  const player=await readFile(join(root,'launch/ching/play.html'),'utf8');
  assert.match(player,/<base href="..\/..\/">/);assert.match(player,/data-game="ching"/);
  assert.match(player,/href="launch\/ching\/manifest.webmanifest\?v=0.1.52"/);
  assert.match(player,/<title>青海<\/title>/);
  assert.match(player,/href="launch\/ching\/icon-fill-192.png"/);
  assert.deepEqual(await get('shortcut-games.json'),['ching','freedos']);
  const fallback=await get('launch/freedos/manifest.webmanifest');assert.equal(fallback.icons[0].src,'../../favicon.png');
 }finally{await rm(root,{recursive:true,force:true})}
});

test('playing updates the document title and leaving a dedicated launcher returns to the shared catalog',async()=>{
 const app=await readFile(new URL('../site/app.js',import.meta.url),'utf8');
 assert.match(app,/function showPlayer[^\n]*\n document.title=title/);
 assert.ok(app.includes("document.title='PC98ish'"));
 assert.ok(app.includes("if(document.body.dataset.game){location.replace(new URL('./',document.baseURI).href);return}"));
});

test('install prompt is captured before manifest loading and the launcher is compact',()=>{
 const html=launcherHTML('ching','青海','icon.png','0.1.62');
 assert.ok(html.indexOf('beforeinstallprompt')<html.indexOf('rel="manifest"'));
 assert.match(html,/pc98InstallPrompt=e/);
 assert.match(html,/id="shortcut-install-native" hidden>インストール/);
 assert.match(html,/id="shortcut-install-help" type="button">インストール方法/);
 assert.match(html,/id="shortcut-instructions" hidden/);
});

test('native installation prompt survives early delivery; fallback stays short and on demand',async()=>{
 const source=(await readFile(new URL('../site/shortcut-page.js',import.meta.url),'utf8')).replace(/^import [^\n]+\n/gm,'');
 const make=prompt=>{
  const names=['shortcut-install-native','shortcut-install-help','shortcut-install-message','shortcut-instructions','shortcut-setup','shortcut-play','shortcut-back'];
  const nodes=Object.fromEntries(names.map(n=>[n,{hidden:true,textContent:'',addEventListener(k,fn){this[k]=fn},focus(){}}]));
  const window=new EventTarget();window.pc98InstallPrompt=prompt;
  runInNewContext(source,{window,document:{body:{dataset:{game:'ching'}},getElementById:id=>nodes[id]},location:{href:'https://pc98ish.github.io/launch/ching/?install=1'},history:{replaceState(){}},navigator:{userAgent:'Android Chrome'},matchMedia:()=>({matches:false}),URL,shortcutId,installMode,t:s=>s,localizeStatic:()=>{},analyticsContext:()=>null,createAnalytics:()=>({record:()=>false,mountSettings:()=>{}})});
  return nodes;
 };
 let prompts=0;
 const ready=make({prompt:async()=>{prompts++},userChoice:Promise.resolve({outcome:'accepted'})});
 assert.equal(ready['shortcut-install-native'].hidden,false);
 assert.equal(ready['shortcut-install-help'].hidden,true);
 assert.equal(ready['shortcut-instructions'].hidden,true);
 await ready['shortcut-install-native'].click();
 assert.equal(prompts,1);assert.equal(ready['shortcut-install-native'].hidden,true);
 assert.equal(ready['shortcut-install-message'].textContent,'追加しました。');
 const pending=make(null);
 assert.equal(pending['shortcut-install-help'].hidden,false);
 assert.equal(pending['shortcut-instructions'].hidden,true);
 pending['shortcut-install-help'].click();
 assert.equal(pending['shortcut-instructions'].hidden,false);
 assert.match(pending['shortcut-instructions'].textContent,/Chromeの︙/);
});

test('Play button keeps short tap and keyboard activation; long press suppresses the launch click',t=>{
 t.mock.timers.enable({apis:['setTimeout']});
 const el=new EventTarget();el.isConnected=true;el.classList={add(){}};el.setAttribute=()=>{};
 let opened=0,played=0;
 bindShortcutPress(el,()=>opened++,{playButton:true});
 el.addEventListener('click',()=>played++);
 const trigger=(type,props={})=>el.dispatchEvent(Object.assign(new Event(type,{cancelable:true}),props));
 const down=()=>trigger('pointerdown',{button:0,isPrimary:true,pointerId:1,clientX:5,clientY:5});
 const up=()=>trigger('pointerup',{pointerId:1});
 down();t.mock.timers.tick(100);up();trigger('click',{detail:1});assert.equal(played,1);assert.equal(opened,0);
 down();t.mock.timers.tick(550);up();trigger('click',{detail:1});assert.equal(opened,1);assert.equal(played,1);
 down();up();trigger('click',{detail:1});assert.equal(played,2);
 assert.equal(trigger('keydown',{key:'Enter'}),true);assert.equal(trigger('keydown',{key:' '}),true);
 trigger('click',{detail:0});assert.equal(played,3);assert.equal(opened,1);
 trigger('keydown',{key:'F10',shiftKey:true});assert.equal(opened,2);
});
test('Play long press is attached independently of the thumbnail',async()=>{
 const app=await readFile(new URL('../site/app.js',import.meta.url),'utf8');
 assert.match(app,/if\(canShortcut\(row,shortcutGames\)\)bindShortcutPress\(button,[^\n]+\{playButton:true\}\);button.onclick/);
 assert.match(app,/shortcut-icon-note'\).hidden=manual\?!!getLocalThumb\(row.id\):defaultThumbs.has\(row.id\)/);
});

test('catalog settings and game launches use the same stable per-ID profile store',async()=>{
 const app=await readFile(new URL('../site/app.js',import.meta.url),'utf8');
 assert.match(app,/cardSettingsProfile=loadProfile\(row.id\)/);
 assert.match(app,/writeProfile\(cardSettingsId,next\)/);
 assert.match(app,/profile=loadProfile\(id\)/);
 assert.match(app,/autoEntries\?\.find\(e=>e.id===id\)/);
 assert.match(app,/gear.onclick=\(\)=>editCardProfile\(row\)/);
 const html=await readFile(new URL('../site/index.html',import.meta.url),'utf8');
 assert.match(html,/id="card-controls"/);assert.match(html,/id="card-orientation"/);
});

test('share URLs open the correct game without install mode or device state',()=>{
 assert.equal(new URL(shareLink('omf2097'),'https://pc98ish.github.io/').href,'https://pc98ish.github.io/launch/omf2097/');
 assert.equal(installMode(new URL(shareLink('omf2097'),'https://pc98ish.github.io/')),false);
 for(const id of ['../game','https://other.example','boot',''])assert.equal(shareLink(id),null);
});
test('shortcut menu offers sharing and copying with text fallback',async()=>{
 const app=await readFile(new URL('../site/app.js',import.meta.url),'utf8');
 assert.match(app,/navigator.share\(\{title:shortcutSelection.title,url\}\)/);
 assert.match(app,/navigator.clipboard.writeText\(url\)/);
 assert.match(app,/input.value=url;input.hidden=false;input.focus\(\);input.select\(\)/);
 const html=await readFile(new URL('../site/index.html',import.meta.url),'utf8');
 assert.match(html,/id="shortcut-share">共有/);assert.match(html,/id="shortcut-copy">URLをコピー/);
});

test('catalog thumbnail is a native play button with the existing long press guard',async()=>{
 const app=await readFile(new URL('../site/app.js',import.meta.url),'utf8');
 assert.match(app,/const imagePlay=document.createElement\('button'\);imagePlay.type='button'/);
 assert.match(app,/imagePlay.append\(img\);card.append\(imagePlay\)/);
 assert.match(app,/if\(canShortcut\(row,shortcutGames\)\)bindShortcutPress\(imagePlay,[^\n]+\{playButton:true\}\)/);
 assert.match(app,/imagePlay.onclick=\(\)=>playCatalogTitle\(row\)/);
 assert.match(app,/img.onerror=\(\)=>\{[^\n]+imagePlay.remove\(\)/);
});

test('forced exit in an installed game never navigates to the catalog',async()=>{
 const app=await readFile(new URL('../site/app.js',import.meta.url),'utf8');
 const source=app.slice(app.indexOf('function closePlayer('),app.indexOf('function setFunctionKeys('));
 for(const [standalone,game,force] of [[true,'blocks',true],[true,'local',true],[true,'blocks',false],[false,'blocks',true],[true,'',true]]){
  const noop=()=>{},calls=[],nodes={};
  const $=id=>nodes[id]??={hidden:true,focus:noop};
  const context={standalone,force,$,URL,document:{title:'Test',baseURI:'https://pc98ish.github.io/',body:{dataset:{game},classList:{add:noop,remove:noop}}},
   window:{close:()=>calls.push('close')},location:{replace:()=>calls.push('replace'),href:'https://pc98ish.github.io/'},
   screen:{},nativeInput:{blur:noop},epoch:0,download:null,raf:0,audio:null,stopWorker:()=>calls.push('stop'),
   refresh:()=>({then:()=>calls.push('catalog')}),runAutoLibrary:noop};
  for(const fn of ['syncOrientation','showQuickControls','resetScreenZoom','showSettings','cancelAnimationFrame','releaseAll','setTiltState','syncAudioState','clearAudioQueue'])context[fn]=noop;
  runInNewContext(source+'\nclosePlayer(force)',context);
  const exit=!!(standalone&&game&&force);
  assert.deepEqual(calls,['stop',exit?'close':game?'replace':'catalog']);
  assert.equal($('library').hidden,exit);
  assert.equal($('ended').hidden,!exit);
 }
});
