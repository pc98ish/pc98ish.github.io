import {makeFat12,CAPACITY,dosName} from './fat.js';
import {lateral,direction} from './input.js';
import {bundled} from './bundled.js';
const $=id=>document.getElementById(id);
const status=(s,play=false)=>$(play?'play-status':'global-status').textContent=s;
const names={superdepth:'Super Depth',car2:'Car II GRANDPRIX',train:'GO!GO! うさちゃん列車',blocken:"BLOCKEN'S SPECTER"};
const canvas=$('screen'),ctx=canvas.getContext('2d',{alpha:false});
let worker=null,playing=false,demo=false,current=null,importName='',boot=null,db=null,raf=0,epoch=0,ready=false,download=null,watchdog=0;
let pendingGame=null,setupGame='',fileBusy=false,bootBusy=false;
let tilt=false,zero=null,filtered=0,tiltDir=0,angle=null,threshold=10,demoX=320,demoY=200;
let audio=null,audioAt=0,audioOn=false;const held=new Map(),active=new Map();
const send=(type,data={})=>worker?.postMessage({type,...data});
function setKey(src,key,on){
 if(on){if(active.has(src))return;active.set(src,key);const was=held.get(key)||0;held.set(key,was+1);if(!was)send('key',{key,on:true})}
 else {key=active.get(src);if(!key)return;active.delete(src);const n=Math.max(0,(held.get(key)||1)-1);if(n)held.set(key,n);else {held.delete(key);send('key',{key,on:false})}}
 document.querySelectorAll('[data-key]').forEach(b=>b.classList.toggle('active',held.has(b.dataset.key)));
}
function releaseAll(){active.clear();held.clear();send('release');document.querySelectorAll('[data-key]').forEach(b=>b.classList.remove('active'));tiltDir=0}
function releaseTilt(){setKey('tilt-left','ArrowLeft',false);setKey('tilt-right','ArrowRight',false);tiltDir=0}
function setTiltState(v){tilt=v;releaseTilt();zero=null;filtered=0;$('tilt').textContent='傾斜操作 '+(v?'ON':'OFF');$('tilt').setAttribute('aria-pressed',String(v))}
let sensorSeen=0;
window.addEventListener('deviceorientation',e=>{
 if(!tilt||!playing||document.hidden)return;
 const a=screen.orientation?.angle??window.orientation??0;const value=lateral(e.beta,e.gamma,a);if(value===null)return;
 sensorSeen=performance.now();
 if(angle!==a||zero===null){zero=value;angle=a;filtered=0;releaseTilt();return}
 let delta=(value-zero+540)%360-180;filtered=filtered*.65+delta*.35;
 const next=direction(filtered,tiltDir,threshold);
 if(next!==tiltDir){releaseTilt();tiltDir=next;if(next<0)setKey('tilt-left','ArrowLeft',true);if(next>0)setKey('tilt-right','ArrowRight',true)}
});
$('tilt').onclick=async()=>{
 if(tilt){setTiltState(false);return}
 if(!window.DeviceOrientationEvent){status('この端末では傾斜センサーを利用できません。',true);return}
 try {if(typeof DeviceOrientationEvent.requestPermission==='function'&&await DeviceOrientationEvent.requestPermission()!=='granted')throw Error('センサーの許可がありません');
 setTiltState(true);sensorSeen=0;status('普段の持ち方を基準に調整。左・右に傾けてください。',true);setTimeout(()=>{if(tilt&&!sensorSeen){setTiltState(false);status('傾斜データを取得できません。十字キーを利用してください。',true)}},2500);
 }catch(e){status(e.message,true)}
};
$('zero').onclick=()=>{zero=null;releaseTilt();status('現在の持ち方でゼロ点を再調整します。',true)};
$('sensitivity').oninput=e=>{threshold=Number(e.target.value);$('sensitivity-value').textContent=threshold+'°'};
for(const b of document.querySelectorAll('[data-key]')){
 const stop=e=>{e.preventDefault();setKey('pointer:'+e.pointerId,b.dataset.key,false)};
 b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);setKey('pointer:'+e.pointerId,b.dataset.key,true)});
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,stop);
 b.addEventListener('contextmenu',e=>e.preventDefault());
}
window.addEventListener('keydown',e=>{
 if(!playing||e.target.matches('input,textarea,select')||e.ctrlKey||e.metaKey||e.altKey)return;
 if(/^(Arrow|Key[A-Z]$|Digit[0-9]$|Numpad|F[0-9]+$|Space$|Enter$|Escape$|Backspace$|Tab$|Shift|Control|Delete$|Home$|End$|Page|Minus$|Equal$|Comma$|Period$|Slash$|Semicolon$|Quote$|Bracket|Backslash$)/.test(e.code)){e.preventDefault();setKey('key:'+e.code,e.code,true)}
});
window.addEventListener('keyup',e=>{if(active.has('key:'+e.code)){e.preventDefault();setKey('key:'+e.code,e.code,false)}});
window.addEventListener('blur',releaseAll);
document.addEventListener('visibilitychange',()=>{releaseAll();send('visible',{visible:!document.hidden});zero=null; if(audio)audioAt=audio.currentTime;if(document.hidden)audio?.suspend();else if(audioOn)audio?.resume().catch(()=>{})});
function playAudio(samples,sampleRate){
 if(!audioOn||!audio||audio.state!=='running'||!samples.length)return;
 if(audioAt>audio.currentTime+.18){return}
 const n=samples.length>>1,buffer=audio.createBuffer(2,n,sampleRate);
 for(let channel=0;channel<2;channel++){let dst=buffer.getChannelData(channel);for(let i=0;i<n;i++)dst[i]=samples[i*2+channel]/32768}
 const source=audio.createBufferSource();source.buffer=buffer;source.connect(audio.destination);
 audioAt=Math.max(audioAt,audio.currentTime+.025);source.start(audioAt);audioAt+=buffer.duration;
}
$('sound').onclick=async()=>{
 if(audioOn){audioOn=false;send('audio',{enabled:false});await audio?.suspend();$('sound').textContent='音声 OFF';return}
 if(!worker){status('ゲームの起動後に音声を有効化できます。',true);return}
 try{audio??=new AudioContext();await audio.resume();audioAt=audio.currentTime;audioOn=true;send('audio',{enabled:true});$('sound').textContent='音声 ON'}catch(e){status('音声を開始できません: '+e.message,true)}
};
function drawDemo(){canvas.width=640;canvas.height=400;ctx.fillStyle='#0c1422';ctx.fillRect(0,0,640,400);
 ctx.strokeStyle='#33475c';for(let x=0;x<640;x+=40){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,400);ctx.stroke()}
 for(let y=0;y<400;y+=40){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(640,y);ctx.stroke()}
 if(held.has('ArrowLeft'))demoX-=5;if(held.has('ArrowRight'))demoX+=5;if(held.has('ArrowUp'))demoY-=5;if(held.has('ArrowDown'))demoY+=5;demoX=Math.max(25,Math.min(615,demoX));demoY=Math.max(50,Math.min(345,demoY));
 ctx.fillStyle='#96def3';ctx.fillRect(demoX-18,demoY-18,36,36);ctx.font='20px monospace';ctx.fillText('PC98ish INPUT TEST',18,32);ctx.font='16px monospace';ctx.fillText('ARROWS  |  '+[...held.keys()].join(' '),18,375);
}
function tick(){if(!playing)return;raf=requestAnimationFrame(tick);if(document.hidden)return;if(tilt&&sensorSeen&&performance.now()-sensorSeen>1000)releaseTilt();if(demo)drawDemo()}
function stopWorker(){clearTimeout(watchdog);worker?.terminate();worker=null;ready=false}
function showPlayer(title,isDemo=false){
 playing=true;demo=isDemo;document.body.classList.add('playing');$('library').hidden=true;$('player').hidden=false;$('game-title').textContent=title;$('overlay').hidden=!isDemo;$('reset').disabled=isDemo;
 $('options').hidden=true;$('options-toggle').setAttribute('aria-expanded','false');$('typing').hidden=true;
 canvas.width=640;canvas.height=400;ctx.fillStyle='#000';ctx.fillRect(0,0,640,400);
 cancelAnimationFrame(raf);raf=requestAnimationFrame(tick);
}
async function enterFullscreen(){
 try{if(!document.fullscreenElement&&$('player').requestFullscreen)await $('player').requestFullscreen();if(document.fullscreenElement)await screen.orientation?.lock?.('landscape').catch(()=>{})}catch{}
}
function closePlayer(){
 epoch++;download?.abort();download=null;launching=false;fileBusy=false;playing=false;cancelAnimationFrame(raf);stopWorker();releaseAll();setTiltState(false);audioOn=false;audio?.suspend().catch(()=>{});$('sound').textContent='音声 OFF';
 if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});try{screen.orientation?.unlock?.()}catch{}
 document.body.classList.remove('playing');$('player').hidden=true;$('library').hidden=false;current=null;demo=false;refresh()
}
function startWorker(item){
 stopWorker();releaseAll();current=item;ready=false;status('起動中…',true);
 const w=new Worker(new URL('./player-worker.js?v=0.1.4',import.meta.url),{type:'module'});worker=w;
 let lastMessage=performance.now();
 const check=()=>{if(worker!==w)return;if(performance.now()-lastMessage>12000&&!document.hidden){status('応答がありません。再起動または強制終了できます。',true)}watchdog=setTimeout(check,4000)};
 watchdog=setTimeout(check,4000);
 w.onmessage=({data:m})=>{if(worker!==w)return;lastMessage=performance.now();
  if(m.type==='ready'){ready=true;status('',true);send('audio',{enabled:audioOn});send('visible',{visible:!document.hidden});for(const k of held.keys())send('key',{key:k,on:true})}
  else if(m.type==='screen'){if(canvas.width!==m.width||canvas.height!==m.height){canvas.width=m.width;canvas.height=m.height}ctx.putImageData(new ImageData(m.rgba,m.width,m.height),0,0);send('screenAck');}
  else if(m.type==='audio'){try{playAudio(m.samples,m.sampleRate)}catch{}}
  else if(m.type==='status')status(m.message,true);
  else if(m.type==='error'){stopWorker();releaseAll();status('実行エラー: '+m.message+'。再起動または強制終了できます。',true)}
 };
 w.onerror=e=>{if(worker!==w)return;stopWorker();releaseAll();status('エンジンの起動に失敗: '+e.message,true)};
 w.postMessage({type:'init',item,boot});
}
$('back').onclick=closePlayer;$('force').onclick=closePlayer;
$('demo').onclick=()=>{stopWorker();releaseAll();demoX=320;demoY=200;showPlayer('操作確認',true);enterFullscreen();status('方向キーで四角を動かす操作確認',true)};
$('reset').onclick=()=>{if(current){audio?.suspend().catch(()=>{});audioOn=false;$('sound').textContent='音声 OFF';showPlayer(current.title);startWorker(current)}};
$('full').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});else enterFullscreen()};
document.addEventListener('fullscreenchange',()=>{$('full').textContent=document.fullscreenElement?'全画面解除':'全画面'});
$('options-toggle').onclick=()=>{const v=$('options').hidden;$('options').hidden=!v;$('options-toggle').setAttribute('aria-expanded',String(v))};
$('keyboard').onclick=()=>{$('typing').hidden=!$('typing').hidden;if(!$('typing').hidden)$('command').focus()};
$('typing').onsubmit=e=>{e.preventDefault();if(worker&&ready){send('text',{text:$('command').value+'\n'});$('command').value='';$('typing').hidden=true;canvas.focus()}};
async function getDB(){if(db)return db;db=await new Promise((res,rej)=>{let q=indexedDB.open('pc98ish-v1',1);q.onupgradeneeded=()=>q.result.createObjectStore('files',{keyPath:'id'});q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)});return db}
async function dbOp(mode,method,...arg){const d=await getDB();return new Promise((res,rej)=>{const t=d.transaction('files',mode),q=t.objectStore('files')[method](...arg);t.oncomplete=()=>res(q.result);t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error)})}
const items=new Map();
async function save(item){items.set(item.id,item);try{await dbOp('readwrite','put',item)}catch(e){status('端末への永続保存に失敗しました。このタブ内では利用できます。')}}
async function refresh(){
 try{const all=await dbOp('readonly','getAll');for(const i of all)if(!items.has(i.id))items.set(i.id,i)}catch{}
 boot=items.get('boot')||null;$('boot-status').textContent=boot?'登録済み: '+boot.filename:'起動ディスク未登録';
 $('saved').replaceChildren();for(const item of items.values()){if(item.id==='boot')continue;const row=document.createElement('div');row.className='saved-row';const title=document.createElement('strong');title.textContent=item.title;const open=document.createElement('button');open.textContent='遊ぶ';open.onclick=()=>launch(item);const del=document.createElement('button');del.textContent='削除';del.onclick=async()=>{if(!confirm('端末内の登録を削除しますか？'))return;items.delete(item.id);try{await dbOp('readwrite','delete',item.id)}catch{}refresh()};row.append(title,open,del);$('saved').append(row)}
 if(!$('saved').children.length){const p=document.createElement('p');p.className='note';p.textContent='登録したゲームがここに並びます。';$('saved').append(p)}
 for(const b of document.querySelectorAll('[data-import]')){const item=items.get(b.dataset.import);b.textContent='遊ぶ';b.onclick=()=>{if(item)launch(item);else openSetup(b.dataset.import)}}
}
function openSetup(id){
 if(fileBusy||launching)return;
 const card=document.getElementById(id),source=card?.querySelector('.source');if(!source)return;
 setupGame=id;$('setup-title').textContent=names[id];$('setup-source').href=source.href;$('setup-source').textContent=source.classList.contains('unverified')?'保存先を開く（未検証）':'配布ページを開く';
 $('game-setup').showModal();
}
for(const art of document.querySelectorAll('[data-art]'))art.onclick=()=>document.querySelector('[data-import="'+art.dataset.art+'"]')?.click();
$('setup-file').onclick=()=>{importName=setupGame;$('game-setup').close();$('file').click()};
$('setup-cancel').onclick=()=>$('game-setup').close();
$('file').addEventListener('cancel',()=>{if(importName){const id=importName;importName='';openSetup(id)}});
$('boot-setup-file').onclick=()=>{$('boot-setup').close();$('boot-file').click()};
$('boot-setup-cancel').onclick=()=>{pendingGame=null;$('boot-setup').close()};
$('boot-setup').addEventListener('cancel',()=>{pendingGame=null});
$('boot-file').addEventListener('cancel',()=>{if(pendingGame&&!$('boot-setup').open)$('boot-setup').showModal()});
const isDisk=name=>/\.(?:fdi|d88|hdm|img|hdi|nhd|hdd|thd|2hd)$/i.test(name);
const isHard=name=>/\.(?:hdi|nhd|hdd|thd)$/i.test(name);
function validPath(name){if(name.includes('/')||name.includes('\\'))throw Error('初期版はフォルダ階層のない書庫のみ対応: '+name);return name}
async function zipFiles(bytes,limit=64*1024*1024){
 const {unzipSync}=await import('./deps/fflate.js');let total=0,count=0;
 const out=unzipSync(bytes,{filter:f=>{if(f.name.endsWith('/'))return false;if(++count>192||f.originalSize>limit||(total+=f.originalSize)>limit)throw Error('書庫の容量制限を超えました');return true}});
 return Object.entries(out).map(([name,data])=>({name,data}));
}
async function lzhFiles(bytes){
 const {LhaReader,Uint8ArrayReader,Uint8ArrayWriter}=await import('./deps/lhats/index.js');
 const reader=new LhaReader(new Uint8ArrayReader(bytes),{filenameDecoder:b=>new TextDecoder('shift_jis').decode(b)});const out=[];let total=0;
 try{for(const e of await reader.getEntries()){if(e.directory)continue;if(out.length>=192||e.uncompressedSize>CAPACITY||(total+=e.uncompressedSize)>CAPACITY)throw Error('2HDディスク容量を超えました');out.push({name:validPath(e.filename),data:await e.getData(new Uint8ArrayWriter())})}}finally{await reader.close()}
 return out;
}
async function parseFile(file,isBoot=false){
 if(file.size>64*1024*1024)throw Error('64MB以下のファイルを選択してください');
 let bytes=new Uint8Array(await file.arrayBuffer()),filename=file.name;
 if(isDisk(filename))return {bytes,filename,kind:isHard(filename)?'hdd':'fdd'};
 let files=/\.zip$/i.test(filename)?await zipFiles(bytes):/\.lzh$/i.test(filename)?await lzhFiles(bytes):null;if(!files)throw Error('未対応形式');
 const disks=files.filter(f=>isDisk(f.name));if(disks.length===1)return {bytes:disks[0].data,filename:disks[0].name.split('/').pop(),kind:isHard(disks[0].name)?'hdd':'fdd'};
 if(isBoot||disks.length)throw Error('起動ディスクを1つ選択してください');
 files=files.map(f=>({name:validPath(f.name),data:f.data}));for(const f of files)dosName(f.name);
 const commands=files.filter(f=>/\.(EXE|COM|BAT)$/i.test(f.name)).map(f=>f.name.toUpperCase());if(!commands.length)throw Error('実行ファイルが見つかりません');
 let command=commands.find(s=>s==='DEPTH.EXE')??commands[0];
 if(commands.length>1&&!commands.includes('DEPTH.EXE')){const val=prompt('実行ファイルを選択: '+commands.join(', '),command);if(val===null)throw Error('登録を中止しました');command=val.toUpperCase();if(!commands.includes(command))throw Error('書庫に含まれないファイル名です')}
 return {bytes:makeFat12(files),filename:'game.hdm',kind:'fdd',archive:true,command};
}
$('open').onclick=()=>{if(fileBusy||launching)return;importName='';$('file').click()};
$('boot-select').onclick=()=>{if(!bootBusy)$('boot-file').click()};
$('boot-file').onchange=async e=>{
 const f=e.target.files[0];e.target.value='';if(!f||bootBusy)return;bootBusy=true;
 try{
  status('DOS起動ディスクを確認中…');const item=await parseFile(f,true);
  if(item.kind!=='fdd')throw Error('フロッピー起動ディスクを選択してください');
  await save({...item,id:'boot',title:'DOS'});await refresh();
  status('起動ディスクを登録しました。');
  const next=pendingGame;pendingGame=null;if(next)await launch(next);
 }catch(e){status('起動ディスクを登録できません: '+e.message);pendingGame=null}
 finally{bootBusy=false}
};
$('file').onchange=async e=>{
 const f=e.target.files[0],id=importName||crypto.randomUUID();e.target.value='';importName='';
 if(!f||fileBusy||launching)return;fileBusy=true;
 try{
  status('ファイルを解凍・確認中…');const parsed=await parseFile(f);
  const item={...parsed,id,title:names[id]||f.name.replace(/\.[^.]+$/,'')};
  await save(item);await refresh();await launch(item);
 }catch(e){status('登録できません: '+e.message)}
 finally{fileBusy=false}
};
let launching=false;
async function loadBundled(id){
 if(launching||fileBusy||bootBusy)return;
 const app=bundled[id];if(!app)return;fileBusy=true;
 const token=++epoch;download=new AbortController();const signal=download.signal;
 showPlayer(app.title);$('reset').disabled=true;enterFullscreen();status('起動ファイルを読み込んでいます…',true);
 try{
  const response=await fetch('./bundled/'+app.disk,{signal});if(!response.ok)throw Error('起動データがありません');
  const bytes=new Uint8Array(await response.arrayBuffer());if(bytes.length!==1261568)throw Error('起動データのサイズが正しくありません');
  let dataDisk;if(app.data){const resp=await fetch('./bundled/'+app.data,{signal});if(!resp.ok)throw Error('ゲームデータがありません');const data=new Uint8Array(await resp.arrayBuffer());dataDisk=makeFat12([{name:'MICROEF.BAS',data}])}
  if(token!==epoch)return;
  $('reset').disabled=false;startWorker({...app,id,bytes,filename:app.disk,kind:'fdd',dataDisk});
 }catch(e){if(token===epoch)status('起動できません: '+e.message,true)}finally{if(token===epoch){fileBusy=false;download=null}}
}
for(const b of document.querySelectorAll('[data-bundled]'))b.onclick=()=>loadBundled(b.dataset.bundled);
async function launch(item){
 if(launching)return;if(item.archive&&!boot){pendingGame=item;status('ゲームを登録しました。初回だけDOS起動ディスクを選んでください。');if(!$('boot-setup').open)$('boot-setup').showModal();return}
 launching=true;++epoch;try{showPlayer(item.title);enterFullscreen();startWorker(item);status('')}catch(e){status('起動できません: '+e.message,true)}finally{launching=false}
}
refresh();
fetch('./bundled/boot-status.json').then(r=>r.ok?r.json():{}).then(results=>{
 for(const button of document.querySelectorAll('[data-bundled]:not(.art)')){
  if(results[button.dataset.bundled]===true)button.textContent='起動';
  else button.textContent='起動を試す';
 }
}).catch(()=>{});
