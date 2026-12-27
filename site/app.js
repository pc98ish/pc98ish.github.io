import {validateAutoManifest,fetchAutoFile,installAutoQueue} from './auto-library.js?v=0.1.17';
import {parseFile} from './import-file.js?v=0.1.17';
import {makeFat12} from './fat.js';
import {lateral,direction} from './input.js';
import {bundled} from './bundled.js';
import {TWO_HD} from './disk-import.js';
const $=id=>document.getElementById(id);
const status=(s,play=false)=>$(play?'play-status':'global-status').textContent=s;
import {allCatalog,names,recognize,isUtility} from './game-catalog.js?v=0.1.17';
import {takeSharedFiles,validateFiles} from './share-inbox.js';
import {nativeText} from './text-keyboard.js?v=0.1.17';
import {defaultProfile,normalizeProfile,mouseDelta} from './control-profile.js?v=0.1.17';
for(const g of allCatalog){
 const a=document.createElement('article');a.className='card';a.id=g.id;
 const h=document.createElement('h2');h.textContent=g.title;
 const p=document.createElement('p');p.textContent=g.description;
 const b=document.createElement('button');b.dataset.import=g.id;b.textContent=g.utility?'登録して起動':'登録して遊ぶ';
 a.append(h,p,b);
 for(const [url,label,kind] of [[g.url,g.label||'配布ページ ↗',g.label?'info':'download'],[g.info,'作品情報・配布条件 ↗','info']]){
  if(!url)continue;const link=document.createElement('a');link.href=url;link.textContent=label;link.target='_blank';link.rel='noopener noreferrer';link.className='source';link.dataset.kind=kind;a.append(link);
 }
 $(g.utility?'utility-catalog':g.id==='train'||g.id==='blocken'?'other-games':'game-catalog').append(a);
}
const canvas=$('screen'),ctx=canvas.getContext('2d',{alpha:false});
let worker=null,playing=false,demo=false,current=null,importName='',boot=null,db=null,raf=0,epoch=0,ready=false,download=null,watchdog=0;
let pendingGame=null,setupGame='',fileBusy=false,bootBusy=false,builtinBoot=null,saveTimer=0;
let textMode=false,nativeComposing=false,nativeCtrl=false;
let profileId='demo',profile=defaultProfile('demo');const profiles=new Map();
const mousePointers=new Map(),mouseHeld=new Map();
let tilt=false,zero=null,filtered=0,tiltDir=0,angle=null,threshold=10,demoX=320,demoY=200;
let audio=null,audioGain=null,audioAt=0,audioOn=false,lastHaptic=-Infinity;const audioSources=new Set();const held=new Map(),active=new Map();
const send=(type,data={})=>worker?.postMessage({type,...data});
function setKey(src,key,on){
 if(on){if(active.has(src))return;active.set(src,key);const was=held.get(key)||0;held.set(key,was+1);if(!was)send('key',{key,on:true})}
 else {key=active.get(src);if(!key)return;active.delete(src);const n=Math.max(0,(held.get(key)||1)-1);if(n)held.set(key,n);else {held.delete(key);send('key',{key,on:false})}}
 document.querySelectorAll('[data-key]').forEach(b=>b.classList.toggle('active',held.has(b.dataset.key)));
}
const nativeInput=$('native-input');
function setNativeCtrl(value){nativeCtrl=value;$('native-ctrl').setAttribute('aria-pressed',String(value))}
function nativeTap(key){
 if(!playing||!textMode||!ready)return;
 const ctrl=nativeCtrl;setNativeCtrl(false);send('tap',{...key,ctrl});touchFeedback();
}
function flushNativeInput(){
 if(nativeComposing||!playing||!textMode||!ready)return false;
 const text=nativeText(nativeInput.value);
 if(text===null){status('半角英数字・記号で入力してください。',true);return false}
 if(!text)return true;
 nativeInput.value='';
 if(nativeCtrl){nativeTap({char:text[0]});if(text.length>1)send('text',{text:text.slice(1)})}
 else {send('text',{text});touchFeedback()}
 return true;
}
nativeInput.addEventListener('compositionstart',()=>{nativeComposing=true});
nativeInput.addEventListener('compositionend',()=>{nativeComposing=false;flushNativeInput()});
nativeInput.addEventListener('input',e=>{if(!e.isComposing)flushNativeInput()});
nativeInput.addEventListener('beforeinput',e=>{
 if(!nativeComposing&&!e.isComposing&&e.inputType==='deleteContentBackward'&&!nativeInput.value){if(e.cancelable)e.preventDefault();nativeTap({code:'Backspace'})}
});
nativeInput.addEventListener('keydown',e=>{
 if(nativeComposing||e.isComposing)return;
 if(e.key==='Enter'){e.preventDefault();if(flushNativeInput())nativeTap({code:'Enter'});return}
 if(!nativeInput.value&&['Backspace','Delete','Escape','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End','PageUp','PageDown'].includes(e.code)){e.preventDefault();nativeTap({code:e.code})}
});
$('native-form').addEventListener('submit',e=>{e.preventDefault();if(flushNativeInput())nativeTap({code:'Enter'})});
for(const b of document.querySelectorAll('[data-native-key],[data-native-char],#native-ctrl')){
 // Preserve the phone keyboard when a special key is tapped.
 b.addEventListener('pointerdown',e=>e.preventDefault());
 b.addEventListener('click',()=>{
  if(b.id==='native-ctrl'){setNativeCtrl(!nativeCtrl);touchFeedback();return}
  if(!flushNativeInput())return;
  nativeTap(b.hasAttribute('data-native-char')?{char:b.dataset.nativeChar}:{code:b.dataset.nativeKey});
 });
}
$('native-form').querySelector('button').addEventListener('pointerdown',e=>e.preventDefault());
function syncNativeViewport(){
 const player=$('player'),view=window.visualViewport;
 if(view&&textMode&&playing){player.style.setProperty('--native-height',view.height+'px');player.style.setProperty('--native-top',view.offsetTop+'px')}
 else {player.style.removeProperty('--native-height');player.style.removeProperty('--native-top')}
}
window.visualViewport?.addEventListener('resize',syncNativeViewport);
window.visualViewport?.addEventListener('scroll',syncNativeViewport);
window.addEventListener('resize',syncNativeViewport);
function loadProfile(id){
 const defaults=defaultProfile(id,isUtility(id));let saved=profiles.get(id);
 if(!saved)try{saved=JSON.parse(localStorage.getItem('pc98ish-controls:'+id))}catch{}
 return normalizeProfile(saved,defaults);
}
function saveProfile(){
 profiles.set(profileId,{...profile});try{localStorage.setItem('pc98ish-controls:'+profileId,JSON.stringify(profile))}catch{}
}
async function lockSelectedOrientation(){
 if(!document.fullscreenElement||!screen.orientation?.lock)return;
 try{screen.orientation.unlock?.();await screen.orientation.lock(profile.orientation)}catch{}
}
function syncSettings(){
 $('orientation-select').value=profile.orientation;$('controls-select').value=profile.controls;
 $('screen-mouse').checked=profile.screenMouse||profile.controls==='mouse';$('screen-mouse').disabled=profile.controls==='mouse';
 $('mouse-speed').value=profile.mouseSpeed;$('mouse-speed-value').textContent=profile.mouseSpeed.toFixed(2).replace(/0+$/,'').replace(/\.$/,'');$('tap-click').checked=profile.tapClick;
 $('mode-switch').textContent=profile.orientation==='portrait'?'横画面':'縦画面';
 $('volume').value=profile.volume;$('volume-value').textContent=profile.volume+'%';$('sound-board').value=profile.soundBoard;$('haptic').checked=profile.haptic;syncSoundButtons();
}
function showSettings(open){
 const panel=$('options'),wasOpen=!panel.hidden;
 if(open&&!wasOpen){releaseAll();panel.querySelector('.settings-body').scrollTop=0}
 panel.hidden=!open;for(const id of ['options-toggle','text-options-toggle'])$(id).setAttribute('aria-expanded',String(open));
 // Keep controls behind the settings panel inactive, including keyboard focus.
 for(const el of $('player').children)if(el!==panel)el.inert=open;
 if(open&&!wasOpen)$('options-close').focus({preventScroll:true});
 if(!open&&wasOpen)$(profile.controls==='game'?'options-toggle':'text-options-toggle').focus({preventScroll:true});
}
function applyProfile({close=true,lock=false}={}){
 releaseAll();textMode=profile.controls==='keyboard';const game=profile.controls==='game',mouse=profile.controls==='mouse',screenOnly=profile.controls==='screen';
 if(!game)setTiltState(false);setFunctionKeys(false);
 const p=$('player');p.classList.toggle('text-mode',textMode);p.classList.toggle('mouse-mode',mouse);p.classList.toggle('screen-mode',screenOnly);p.classList.toggle('screen-mouse',mouse||profile.screenMouse);
 $('native-controls').hidden=!textMode;$('mouse-controls').hidden=!mouse;$('text-options-toggle').hidden=game;$('text-reset').hidden=game;
 $('function-toggle').hidden=!game;$('tilt').hidden=!game;$('zero').hidden=!game;$('sensitivity').parentElement.hidden=!game;
 if(close)showSettings(false);
 nativeComposing=false;nativeInput.value='';setNativeCtrl(false);syncNativeViewport();syncSettings();
 if(lock)lockSelectedOrientation();
}
function changeProfile(patch,opts={}){
 profile=normalizeProfile({...profile,...patch},defaultProfile(profileId,isUtility(profileId)));saveProfile();applyProfile(opts);
}
function mouseMask(){let mask=0;for(const value of mouseHeld.values())mask|=value;send('mouseButtons',{buttons:mask});document.querySelectorAll('[data-mouse-button]').forEach(b=>b.classList.toggle('active',!!(mask&Number(b.dataset.mouseButton))))}
function clearMouse(){mousePointers.clear();mouseHeld.clear();document.querySelectorAll('[data-mouse-button]').forEach(b=>b.classList.remove('active'))}
function releaseAll(){active.clear();held.clear();clearMouse();send('release');document.querySelectorAll('[data-key]').forEach(b=>b.classList.remove('active'));tiltDir=0}
function mouseEnabled(el){return playing&&ready&&worker&&(el===canvas?(profile.screenMouse||profile.controls==='mouse'):profile.controls==='mouse')}
function bindMouseSurface(el){
 const enabled=()=>mouseEnabled(el);
 el.addEventListener('contextmenu',e=>{if(enabled())e.preventDefault()});
 el.addEventListener('pointerdown',e=>{
  if(!enabled())return;
  if(e.pointerType==='touch'&&[...mousePointers.values()].some(v=>v.touch))return;
  e.preventDefault();el.setPointerCapture(e.pointerId);
  const touch=e.pointerType==='touch';
  mousePointers.set(e.pointerId,{x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,time:performance.now(),moved:false,touch,carry:{x:0,y:0}});
  if(!touch){mouseHeld.set('pointer:'+e.pointerId,e.buttons&3);mouseMask()}
 });
 el.addEventListener('pointermove',e=>{
  if(!enabled())return;
  let p=mousePointers.get(e.pointerId);
  if(!p){
   if(e.pointerType==='touch')return;
   p={x:e.clientX,y:e.clientY,touch:false,carry:{x:0,y:0}};mousePointers.set(e.pointerId,p);return;
  }
  e.preventDefault();const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
  if(p.touch&&Math.hypot(p.x-p.startX,p.y-p.startY)>8)p.moved=true;
  const rect=el.getBoundingClientRect(),scale=el===canvas?Math.max(canvas.width/Math.max(1,rect.width),canvas.height/Math.max(1,rect.height)):1;
  const m=mouseDelta(dx,dy,profile.mouseSpeed*scale,p.carry);p.carry=m.carry;
  if(m.dx||m.dy)send('mouseMove',{dx:m.dx,dy:m.dy});
  if(!p.touch){const mask=e.buttons&3;const id='pointer:'+e.pointerId;if((mouseHeld.get(id)||0)!==mask){if(mask)mouseHeld.set(id,mask);else mouseHeld.delete(id);mouseMask()}}
 });
 function end(e,click){
  const p=mousePointers.get(e.pointerId);if(!p)return;
  mousePointers.delete(e.pointerId);mouseHeld.delete('pointer:'+e.pointerId);mouseMask();
  if(click&&p.touch&&!p.moved&&performance.now()-p.time<350&&profile.tapClick&&enabled())send('mouseTap',{button:1});
 }
 el.addEventListener('pointerup',e=>end(e,true));el.addEventListener('pointercancel',e=>end(e,false));el.addEventListener('lostpointercapture',e=>end(e,false));
 el.addEventListener('pointerleave',e=>{if(!el.hasPointerCapture(e.pointerId))end(e,false)});
}
bindMouseSurface(canvas);bindMouseSurface($('mouse-pad'));
for(const b of document.querySelectorAll('[data-mouse-button]')){
 b.addEventListener('pointerdown',e=>{if(!playing||!ready)return;e.preventDefault();b.setPointerCapture(e.pointerId);if(e.pointerType!=='mouse')touchFeedback();mouseHeld.set('button:'+e.pointerId,Number(b.dataset.mouseButton));mouseMask()});
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,e=>{if(mouseHeld.delete('button:'+e.pointerId))mouseMask()});
 b.addEventListener('click',e=>{if(e.detail===0&&playing&&ready)send('mouseTap',{button:Number(b.dataset.mouseButton)})});
 b.addEventListener('contextmenu',e=>e.preventDefault());
}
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
 b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);if(e.pointerType!=='mouse')touchFeedback();setKey('pointer:'+e.pointerId,b.dataset.key,true)});
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,stop);
 b.addEventListener('contextmenu',e=>e.preventDefault());
}
window.addEventListener('keydown',e=>{
 if(!playing)return;
 if(!$('options').hidden){if(e.code==='Escape'&&!e.target.matches('select')){e.preventDefault();showSettings(false)}return}
 if(e.target.matches('input,textarea,select')||e.metaKey||e.altKey)return;
 if(textMode&&ready){
  const printable=e.key.length===1&&/^[\x20-\x7e]$/.test(e.key);
  const special=/^(F(?:[1-9]|10)|Escape|Tab|Backspace|Delete|Insert|Home|End|PageUp|PageDown|Pause|Enter|Arrow(?:Up|Down|Left|Right))$/.test(e.code);
  if((!e.ctrlKey&&(printable||special))||(e.ctrlKey&&/^[cCxXzZ]$/.test(e.key))){
   e.preventDefault();send('tap',{char:printable?e.key:undefined,code:special?e.code:undefined,ctrl:e.ctrlKey});return;
  }
 }
 if(e.ctrlKey)return;
 if(/^(Arrow|Key[A-Z]$|Digit[0-9]$|Numpad|F[0-9]+$|Space$|Enter$|Escape$|Backspace$|Tab$|Shift|Control|Delete$|Home$|End$|Page|Minus$|Equal$|Comma$|Period$|Slash$|Semicolon$|Quote$|Bracket|Backslash$)/.test(e.code)){e.preventDefault();setKey('key:'+e.code,e.code,true)}
});
window.addEventListener('keyup',e=>{if(active.has('key:'+e.code)){e.preventDefault();setKey('key:'+e.code,e.code,false)}});
window.addEventListener('blur',releaseAll);
function touchFeedback(){
 if(!profile.haptic||!navigator.vibrate)return;
 const now=performance.now();if(now-lastHaptic<45)return;lastHaptic=now;
 try{navigator.vibrate(10)}catch{}
}
function syncSoundButtons(){
 const enabled=!!profile.sound,actual=enabled&&audioOn;
 $('sound-quick').textContent=actual?'音ON':enabled?'音開始':'音OFF';
 $('sound-quick').setAttribute('aria-label',actual?'ゲーム音を消す':enabled?'ゲーム音を開始':'ゲーム音を有効にする');
 $('sound-quick').classList.toggle('audio-wait',enabled&&!actual);
 $('sound').textContent=actual?'音声 ON':enabled?'音声を開始':'音声 OFF';
}
function clearAudioQueue(){
 for(const source of audioSources){try{source.stop()}catch{}}audioSources.clear();audioAt=audio?.currentTime||0;
}
function syncAudioState(){
 const active=!!(playing&&!demo&&!document.hidden&&profile.sound&&audio?.state==='running');
 if(active!==audioOn){
  audioOn=active;clearAudioQueue();send('audio',{enabled:audioOn});
 }
 if(audioGain)audioGain.gain.value=profile.volume/100;
 syncSoundButtons();
}
function requestAudio(){
 if(!playing||demo||!profile.sound||document.hidden){syncAudioState();return Promise.resolve(false)}
 try{
  if(!audio){
   const Audio=window.AudioContext||window.webkitAudioContext;
   if(!Audio)throw Error('Web Audioに対応していません');
   audio=new Audio({latencyHint:'interactive'});audioGain=audio.createGain();audioGain.connect(audio.destination);
   audio.addEventListener('statechange',syncAudioState);
  }
  // resume() must be invoked directly from the user gesture, not after a fetch.
  const resumed=audio.state==='running'?Promise.resolve():audio.resume();
  syncAudioState();
  return Promise.resolve(resumed).then(()=>{syncAudioState();return audioOn}).catch(()=>{syncAudioState();return false});
 }catch(e){syncAudioState();return Promise.resolve(false)}
}
function retryAudio(e){if(e.target?.closest?.('#sound-quick,#sound,#audio-test'))return;if(playing&&!demo&&profile.sound&&!audioOn)requestAudio()}
document.addEventListener('click',retryAudio,true);document.addEventListener('pointerup',retryAudio,true);
document.addEventListener('visibilitychange',()=>{
 releaseAll();send('visible',{visible:!document.hidden});zero=null;
 if(document.hidden){syncAudioState();clearAudioQueue();audio?.suspend().catch(()=>{})}
 else if(playing&&profile.sound)requestAudio();
});
function playAudio(samples,sampleRate){
 if(!audioOn||!audio||audio.state!=='running'||!(samples instanceof Int16Array)||samples.length<2||!Number.isFinite(sampleRate)||sampleRate<8000||sampleRate>96000)return;
 // Bound latency rather than letting stale samples accumulate on slower phones.
 if(audioAt>audio.currentTime+.28)return;
 const n=samples.length>>1,buffer=audio.createBuffer(2,n,sampleRate);
 for(let channel=0;channel<2;channel++){let dst=buffer.getChannelData(channel);for(let i=0;i<n;i++)dst[i]=samples[i*2+channel]/32768}
 const source=audio.createBufferSource();source.buffer=buffer;source.connect(audioGain);
 audioSources.add(source);source.onended=()=>audioSources.delete(source);
 audioAt=Math.max(audioAt,audio.currentTime+.035);source.start(audioAt);audioAt+=buffer.duration;
}
function toggleAudio(){
 if(demo)return;
 if(profile.sound&&audioOn){profile.sound=false;saveProfile();syncAudioState();clearAudioQueue();audio?.suspend().catch(()=>{});return}
 profile.sound=true;saveProfile();requestAudio();
}
$('sound').onclick=toggleAudio;$('sound-quick').onclick=toggleAudio;
$('audio-test').onclick=async()=>{
 if(demo)return;
 profile.sound=true;saveProfile();if(!await requestAudio())return;
 if(!audioOn)return;
 // A brief non-musical host test tone distinguishes browser output from guest audio.
 const oscillator=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime;
 oscillator.frequency.value=660;gain.gain.setValueAtTime(.001,t);gain.gain.linearRampToValueAtTime(.15,t+.01);gain.gain.exponentialRampToValueAtTime(.001,t+.12);
 oscillator.connect(gain);gain.connect(audioGain);oscillator.start(t);oscillator.stop(t+.13);
 audioSources.add(oscillator);oscillator.onended=()=>audioSources.delete(oscillator);
};
function drawDemo(){canvas.width=640;canvas.height=400;ctx.fillStyle='#0c1422';ctx.fillRect(0,0,640,400);
 ctx.strokeStyle='#33475c';for(let x=0;x<640;x+=40){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,400);ctx.stroke()}
 for(let y=0;y<400;y+=40){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(640,y);ctx.stroke()}
 if(held.has('ArrowLeft'))demoX-=5;if(held.has('ArrowRight'))demoX+=5;if(held.has('ArrowUp'))demoY-=5;if(held.has('ArrowDown'))demoY+=5;demoX=Math.max(25,Math.min(615,demoX));demoY=Math.max(50,Math.min(345,demoY));
 ctx.fillStyle='#96def3';ctx.fillRect(demoX-18,demoY-18,36,36);ctx.font='20px monospace';ctx.fillText('PC98ish INPUT TEST',18,32);ctx.font='16px monospace';ctx.fillText('ARROWS  |  '+[...held.keys()].join(' '),18,375);
}
function tick(){if(!playing)return;raf=requestAnimationFrame(tick);if(document.hidden)return;if(tilt&&sensorSeen&&performance.now()-sensorSeen>1000)releaseTilt();if(demo)drawDemo()}
function stopWorker(){clearAudioQueue();clearTimeout(saveTimer);$('save-disk').disabled=true;clearTimeout(watchdog);worker?.terminate();worker=null;ready=false}
function showPlayer(title,isDemo=false,id='demo'){
 playing=true;demo=isDemo;document.body.classList.add('playing');$('library').hidden=true;$('player').hidden=false;$('game-title').textContent=title;$('overlay').hidden=!isDemo;$('reset').disabled=isDemo;
 profileId=id;profile=loadProfile(id);saveProfile();applyProfile();$('save-disk').hidden=true;clearAudioQueue();syncAudioState();if(profile.sound&&!isDemo)requestAudio();
 canvas.width=640;canvas.height=400;ctx.fillStyle='#000';ctx.fillRect(0,0,640,400);
 cancelAnimationFrame(raf);raf=requestAnimationFrame(tick);
}
async function enterFullscreen(){
 try{if(!document.fullscreenElement&&$('player').requestFullscreen)await $('player').requestFullscreen();await lockSelectedOrientation()}catch{}
}
function closePlayer(){
 nativeInput.blur();showSettings(false);epoch++;download?.abort();download=null;launching=false;fileBusy=false;playing=false;cancelAnimationFrame(raf);stopWorker();releaseAll();setTiltState(false);syncAudioState();clearAudioQueue();audio?.suspend().catch(()=>{});
 if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});try{screen.orientation?.unlock?.()}catch{}
 document.body.classList.remove('playing');$('player').hidden=true;$('library').hidden=false;current=null;demo=false;refresh().then(runAutoLibrary)
}
function setFunctionKeys(enabled){releaseAll();$('function-keys').hidden=!enabled;$('function-toggle').setAttribute('aria-pressed',String(enabled));$('function-toggle').textContent='補助キー '+(enabled?'ON':'OFF')}
$('function-toggle').onclick=()=>{setFunctionKeys($('function-keys').hidden);showSettings(false)};
function startWorker(item){
 stopWorker();releaseAll();current=item;ready=false;$('save-disk').hidden=!items.has(item.id);status('起動中…',true);
 const w=new Worker(new URL('./player-worker.js?v=0.1.17',import.meta.url),{type:'module'});worker=w;
 let lastMessage=performance.now();
 const check=()=>{if(worker!==w)return;if(performance.now()-lastMessage>12000&&!document.hidden){status('応答がありません。再起動または強制終了できます。',true)}watchdog=setTimeout(check,4000)};
 watchdog=setTimeout(check,4000);
 w.onmessage=({data:m})=>{if(worker!==w)return;lastMessage=performance.now();
  if(m.type==='ready'){ready=true;$('save-disk').disabled=!items.has(item.id);status(current?.archive?'FreeDOS起動中… ソフトを自動実行します。':'',true);send('audio',{enabled:audioOn});send('visible',{visible:!document.hidden});for(const k of held.keys())send('key',{key:k,on:true})}
  else if(m.type==='screen'){if(canvas.width!==m.width||canvas.height!==m.height){canvas.width=m.width;canvas.height=m.height}ctx.putImageData(new ImageData(m.rgba,m.width,m.height),0,0);send('screenAck');}
  else if(m.type==='audio'){try{playAudio(m.samples,m.sampleRate)}catch{}}
  else if(m.type==='disk-saved'){
   if(!items.has(item.id)||!(m.bytes instanceof Uint8Array)||m.bytes.length!==item.bytes.length||$('save-disk').disabled===false)return;
   clearTimeout(saveTimer);const updated={...current,bytes:m.bytes};
   dbOp('readwrite','put',updated).then(()=>{items.set(updated.id,updated);if(worker===w){current=updated;$('save-disk').disabled=false;status('仮想ディスクを端末に保存しました。次回の起動に反映されます。',true)}}).catch(()=>{if(worker===w){$('save-disk').disabled=false;status('ディスクの保存に失敗しました。',true)}});
  }
  else if(m.type==='disk-save-error'){clearTimeout(saveTimer);$('save-disk').disabled=false;status('ディスクの保存に失敗: '+m.message,true)}
  else if(m.type==='status')status(m.message,true);
  else if(m.type==='error'){stopWorker();releaseAll();status('実行エラー: '+m.message+'。再起動または強制終了できます。',true)}
 };
 w.onerror=e=>{if(worker!==w)return;stopWorker();releaseAll();status('エンジンの起動に失敗: '+e.message,true)};
 const {originalArchive,...launchData}=item;
 w.postMessage({type:'init',item:launchData,boot:boot||builtinBoot,soundBoard:profile.soundBoard,audioEnabled:audioOn});
}
$('save-disk').onclick=()=>{
 if(!worker||!ready||!current||!items.has(current.id))return;
 $('save-disk').disabled=true;status('仮想ディスクを保存中…',true);send('saveDisk');
 clearTimeout(saveTimer);const w=worker;saveTimer=setTimeout(()=>{if(worker===w){$('save-disk').disabled=false;status('保存の応答がありません。強制終了できます。',true)}},8000);
};
$('back').onclick=closePlayer;$('force').onclick=closePlayer;
$('demo').onclick=()=>{stopWorker();releaseAll();demoX=320;demoY=200;showPlayer('操作確認',true);enterFullscreen();status('方向キーで四角を動かす操作確認',true)};
$('reset').onclick=()=>{if(current){showPlayer(current.title,false,current.id);startWorker(current)}};
$('full').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});else enterFullscreen()};
document.addEventListener('fullscreenchange',()=>{$('full').textContent=document.fullscreenElement?'全画面解除':'全画面'});
function toggleOptions(){$('text-reset').disabled=$('reset').disabled;showSettings($('options').hidden)}
$('options-toggle').onclick=toggleOptions;$('text-options-toggle').onclick=toggleOptions;$('options-close').onclick=()=>showSettings(false);
$('mode-switch').onclick=()=>{releaseAll();profile.orientation=profile.orientation==='portrait'?'landscape':'portrait';saveProfile();syncSettings();enterFullscreen()};
$('keyboard').onclick=()=>{changeProfile({controls:'keyboard'});nativeInput.focus({preventScroll:true})};
$('orientation-select').onchange=e=>{releaseAll();profile.orientation=e.target.value;saveProfile();syncSettings();enterFullscreen()};
$('controls-select').onchange=e=>changeProfile({controls:e.target.value},{close:false});
$('screen-mouse').onchange=e=>changeProfile({screenMouse:e.target.checked},{close:false});
$('mouse-speed').oninput=e=>{profile.mouseSpeed=Number(e.target.value);saveProfile();syncSettings()};
$('tap-click').onchange=e=>{profile.tapClick=e.target.checked;saveProfile();syncSettings()};
$('volume').oninput=e=>{profile.volume=Number(e.target.value);saveProfile();syncSettings();syncAudioState()};
$('sound-board').onchange=e=>{profile.soundBoard=e.target.value;saveProfile();status('音源の変更は再起動すると反映されます。',true)};
$('haptic').onchange=e=>{profile.haptic=e.target.checked;saveProfile();if(profile.haptic)touchFeedback()};
$('profile-defaults').onclick=()=>{profile=defaultProfile(profileId,isUtility(profileId));saveProfile();applyProfile({close:false,lock:true});if(profile.sound)requestAudio();else{syncAudioState();audio?.suspend().catch(()=>{})}};
$('text-reset').onclick=()=>{$('reset').click()};
async function getDB(){if(db)return db;db=await new Promise((res,rej)=>{let q=indexedDB.open('pc98ish-v1',1);q.onupgradeneeded=()=>q.result.createObjectStore('files',{keyPath:'id'});q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)});return db}
async function dbOp(mode,method,...arg){const d=await getDB();return new Promise((res,rej)=>{const t=d.transaction('files',mode),q=t.objectStore('files')[method](...arg);t.oncomplete=()=>res(q.result);t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error)})}
const items=new Map();
let autoEntries=[],autoRunning=false;
const autoAttempted=new Set(),autoSkipped=new Set();
try{for(const id of JSON.parse(localStorage.getItem('pc98ish-auto-skipped')||'[]'))autoSkipped.add(id)}catch{}
function skipAuto(id){
 autoSkipped.add(id);try{localStorage.setItem('pc98ish-auto-skipped',JSON.stringify([...autoSkipped]))}catch{}
}
async function addAuto(item){
 const d=await getDB();
 const added=await new Promise((resolve,reject)=>{
  const t=d.transaction('files','readwrite'),store=t.objectStore('files'),q=store.get(item.id);let added=false;
  q.onsuccess=()=>{if(!q.result&&!autoSkipped.has(item.id)&&!items.has(item.id)){store.add(item);added=true}};
  t.oncomplete=()=>resolve(added);t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error);
 });
 if(added&&!items.has(item.id))items.set(item.id,item);
 return added;
}
async function runAutoLibrary(){
 if(autoRunning||!autoEntries.length||playing||fileBusy||launching||bootBusy)return;
 autoRunning=true;let added=0,failed=0;
 const progress=$('auto-progress');
 try{
  await installAutoQueue(autoEntries,{
   has:id=>items.has(id),skipped:id=>autoSkipped.has(id),attempted:autoAttempted,
   canContinue:()=>!playing&&!fileBusy&&!launching&&!bootBusy,
   read:entry=>{progress.hidden=false;progress.textContent='自動登録中: '+entry.title;return fetchAutoFile(entry)},
   prepare:async(entry,bytes)=>{
    const file=new File([bytes],entry.path.split('/').pop());
    const parsed=await parseFile(file,false,entry.id,entry.type==='archive'?entry.command:null);
    if(entry.type==='archive'&&!parsed.archive)throw Error('書庫内にDOS実行ファイルがありません');
    return entry.type==='archive'?{...parsed,originalArchive:bytes,originalName:file.name}:parsed;
   },
   add:addAuto,
   onResult:(_entry,state)=>{if(state==='added')added++;if(state==='failed')failed++}
  });
  if(added)await refresh();
  if(failed){progress.hidden=false;progress.textContent='一部の自動登録に失敗しました。次回の起動時に再試行します。'}
  else progress.hidden=true;
 }finally{autoRunning=false}
}
async function initAutoLibrary(){
 try{const reply=await fetch('./auto-library.json?v=0.1.17');if(!reply.ok)return;
  autoEntries=validateAutoManifest(await reply.json());await runAutoLibrary();
 }catch{/* Manual registration remains available even if manifest is unavailable. */}
}
async function save(item){items.set(item.id,item);try{await dbOp('readwrite','put',item)}catch(e){status('端末への永続保存に失敗しました。このタブ内では利用できます。')}}
async function refresh(){
 try{const all=await dbOp('readonly','getAll');for(const i of all)if(!items.has(i.id))items.set(i.id,i)}catch{}
 boot=items.get('boot')||null;$('boot-status').textContent=boot?'手動登録済み: '+boot.filename:'内蔵FreeDOSを自動使用します。';
 $('saved').replaceChildren();for(const item of items.values()){if(item.id==='boot')continue;const row=document.createElement('div');row.className='saved-row';const title=document.createElement('strong');title.textContent=item.title;const open=document.createElement('button');open.textContent=isUtility(item.id)?'起動':'遊ぶ';open.onclick=()=>launch(item);const del=document.createElement('button');del.textContent='削除';del.onclick=async()=>{if(!confirm('端末内の登録を削除しますか？'))return;try{await dbOp('readwrite','delete',item.id);skipAuto(item.id);items.delete(item.id);await refresh()}catch{status('削除できませんでした。')}};row.append(title,open,del);$('saved').append(row)}
 $('saved-empty').hidden=!!$('saved').children.length;
 for(const id of ['starchase','numberdash']){const card=document.querySelector('[data-bundled="'+id+'"]')?.closest('.card');if(card)card.hidden=items.has(id)}
 for(const b of document.querySelectorAll('[data-import]')){const item=items.get(b.dataset.import);b.textContent=isUtility(b.dataset.import)?(item?'起動':'登録して起動'):(item?'遊ぶ':'登録して遊ぶ');b.onclick=()=>{if(item)launch(item);else openSetup(b.dataset.import)}}
}
const setupStatus=message=>$('setup-status').textContent=message;
const bootStatus=message=>$('boot-setup-status').textContent=message;
function openSetup(id=''){
 if(fileBusy||launching||playing)return;
 const card=document.getElementById(id),source=card?.querySelector('.source');
 setupGame=id;$('setup-title').textContent=id?names[id]:'ゲーム・ソフトを選ぶ';
 $('setup-source').hidden=!source;if(source){$('setup-source').href=source.href;$('setup-source').textContent=source.dataset.kind==='info'?'作品情報・配布条件を開く':'配布ページを開く'}
 setupStatus('LZHやZIPを解凍せずに選べます。FreeDOSは自動で起動します。');
 if(!$('game-setup').open)$('game-setup').showModal();
}
function openBootSetup(message=''){
 bootStatus(message||'公式のFreeDOS ZIPをダウンロードし、その同じZIPを選択します。');
 if(!$('boot-setup').open)$('boot-setup').showModal();
}
for(const art of document.querySelectorAll('[data-art]'))art.onclick=()=>document.querySelector('[data-import="'+art.dataset.art+'"]')?.click();
$('setup-file').onclick=()=>{if(fileBusy)return;importName=setupGame;$('file').value='';$('file').click()};
$('setup-cancel').onclick=()=>{if(!fileBusy)$('game-setup').close()};
$('game-setup').addEventListener('cancel',e=>{if(fileBusy)e.preventDefault()});
$('boot-setup-file').onclick=()=>{if(bootBusy)return;$('boot-file').value='';$('boot-file').click()};
$('boot-setup-cancel').onclick=()=>{if(!bootBusy){pendingGame=null;$('boot-setup').close()}};
$('boot-setup').addEventListener('cancel',e=>{if(bootBusy)e.preventDefault();else pendingGame=null});
$('open').onclick=()=>{if(fileBusy||launching||playing)return;const f=$('register-file');f.value='';f.click()};
$('register-file').onchange=e=>{const files=Array.from(e.target.files);e.target.value='';importGames(files)};
$('boot-select').onclick=()=>{if(!bootBusy)openBootSetup()};
$('boot-file').onchange=async e=>{
 const f=e.target.files[0];e.target.value='';if(!f||bootBusy)return;bootBusy=true;
 $('boot-setup-file').disabled=true;$('boot-setup-cancel').disabled=true;
 try{
  bootStatus('選択したファイル: '+f.name+'\n起動ディスクを確認しています…');const item=await parseFile(f,true);
  await save({...item,id:'boot',title:'DOS'});await refresh();
  bootStatus('登録完了: '+item.filename);status('起動ディスクを登録しました。');
  const next=pendingGame;pendingGame=null;if(next){$('boot-setup').close();await launch(next)}
 }catch(e){bootStatus('登録できません: '+e.message+'\nもう一度ファイルを選んでください。')}
 finally{bootBusy=false;$('boot-setup-file').disabled=false;$('boot-setup-cancel').disabled=false}
};
async function importGames(files,chosenId=''){
 if(!files.length||fileBusy||launching||playing)return;
 openSetup(chosenId);fileBusy=true;
 $('setup-file').disabled=true;$('setup-cancel').disabled=true;
 const errors=[],saved=[];
 try{
  validateFiles(files);
  for(const [i,f] of files.entries()){
   try{
    const known=recognize(f.name);
    if(chosenId&&files.length===1&&known&&known!==chosenId)throw Error('選んだ作品とファイル名が一致しません。全体の「ダウンロード済みファイルを登録」から登録してください');
    const id=known||(files.length===1?chosenId:'')||crypto.randomUUID();
    if(saved.some(s=>s.id===id))throw Error('同じ作品が複数選択されています');
    setupStatus((i+1)+' / '+files.length+' '+f.name+'\n解凍・確認中…');
    const parsed=await parseFile(f,false,id);
    const item={...parsed,id,title:names[id]||f.name.replace(/\.[^.]+$/,'')};
    await save(item);saved.push(item);
   }catch(e){errors.push(f.name+': '+e.message)}
  }
  await refresh();
  if(files.length===1&&saved.length===1){$('game-setup').close();await launch(saved[0]);}
  else setupStatus('登録完了: '+saved.length+'件。マイゲーム・ソフトから起動できます。'+(errors.length?'\n'+errors.join('\n'):''));
 }catch(e){setupStatus(e.message)}
 finally{fileBusy=false;$('setup-file').disabled=false;$('setup-cancel').disabled=false;runAutoLibrary()}
}
$('file').onchange=e=>{const files=Array.from(e.target.files);e.target.value='';const id=importName;importName='';importGames(files,id)};
window.addEventListener('dragover',e=>{if(!playing&&e.dataTransfer?.types?.includes('Files'))e.preventDefault()});
window.addEventListener('drop',e=>{if(!playing&&e.dataTransfer?.files.length){e.preventDefault();if(!$('archive-dialog').open&&!$('boot-setup').open)importGames(Array.from(e.dataTransfer.files))}});
let launching=false;
async function loadBundled(id){
 if(launching||fileBusy||bootBusy)return;
 const app=bundled[id];if(!app)return;fileBusy=true;
 const token=++epoch;download=new AbortController();const signal=download.signal;
 showPlayer(app.title,false,id);$('reset').disabled=true;enterFullscreen();status('起動ファイルを読み込んでいます…',true);
 try{
  const response=await fetch('./bundled/'+app.disk,{signal});if(!response.ok)throw Error('起動データがありません');
  const bytes=new Uint8Array(await response.arrayBuffer());if(bytes.length!==1261568)throw Error('起動データのサイズが正しくありません');
  let dataDisk;if(app.data){const resp=await fetch('./bundled/'+app.data,{signal});if(!resp.ok)throw Error('ゲームデータがありません');const data=new Uint8Array(await resp.arrayBuffer());dataDisk=makeFat12([{name:'MICROEF.BAS',data}])}
  if(token!==epoch)return;
  $('reset').disabled=false;startWorker({...app,id,bytes,filename:app.disk,kind:'fdd',dataDisk});
 }catch(e){if(token===epoch)status('起動できません: '+e.message,true)}finally{if(token===epoch){fileBusy=false;download=null}}
}
for(const b of document.querySelectorAll('[data-bundled]'))b.onclick=()=>{const item=items.get(b.dataset.bundled);if(item)launch(item);else loadBundled(b.dataset.bundled)};
async function launch(item){
 if(launching)return;launching=true;const token=++epoch;
 try{
  showPlayer(item.title,false,item.id);enterFullscreen();
  if(item.archive&&!boot&&!builtinBoot){
   $('reset').disabled=true;status('内蔵FreeDOSを読み込んでいます…',true);
   download=new AbortController();
   const response=await fetch('./bundled/freedos.hdm',{signal:download.signal});if(!response.ok)throw Error('内蔵FreeDOSを取得できません');
   const bytes=new Uint8Array(await response.arrayBuffer());
   if(bytes.length!==TWO_HD)throw Error('内蔵FreeDOSのサイズが正しくありません');
   if(token!==epoch)return;
   builtinBoot={id:'builtin-freedos',title:'FreeDOS(98)',filename:'freedos.hdm',bytes,kind:'fdd'};
  }
  if(token!==epoch)return;$('reset').disabled=false;startWorker(item);status('')
 }catch(e){
  if(token!==epoch)return;
  if(item.archive&&!boot&&!builtinBoot){closePlayer();pendingGame=item;openBootSetup('内蔵FreeDOSを読み込めませんでした。再度試すか、以下の手順で手動登録できます。')}
  else status('起動できません: '+e.message,true)
 }finally{if(token===epoch){launching=false;download=null}}
}
let installPrompt=null;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;$('install').hidden=false});
$('install').onclick=async()=>{const p=installPrompt;if(!p)return;installPrompt=null;$('install').hidden=true;await p.prompt()};
window.addEventListener('appinstalled',()=>{$('install').hidden=true;installPrompt=null});
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js?v=0.1.17',{type:'module'}).catch(()=>{});
refresh().then(async()=>{
 const url=new URL(location.href),token=url.searchParams.get('shared'),err=url.searchParams.get('shareError');
 if(!token&&!err){await initAutoLibrary();return;}
 url.searchParams.delete('shared');url.searchParams.delete('shareError');history.replaceState(null,'',url);
 if(err){status('共有ファイルを読み込めませんでした。「ダウンロード済みファイルを登録」から選択してください。');return;}
 try{const files=await takeSharedFiles(token);if(!files.length)throw Error('共有ファイルが見つかりません');await importGames(files)}
 catch(e){status(e.message+'。「ダウンロード済みファイルを登録」から選択してください。')}
 await initAutoLibrary();
});
fetch('./bundled/boot-status.json').then(r=>r.ok?r.json():{}).then(results=>{
 for(const button of document.querySelectorAll('[data-bundled]:not(.art)')){
  if(results[button.dataset.bundled]===true)button.textContent='起動';
  else button.textContent='起動を試す';
 }
}).catch(()=>{});
