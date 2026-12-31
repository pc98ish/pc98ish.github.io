import {platformFor,platformMark} from './platform-mark.js?v=0.1.88';
import {analyticsContext,createAnalytics,publicSoftware,bindAnalyticsAdmin} from './analytics.js?v=0.1.88';
import {waitForLocalShortcut} from './shortcut-ready.js?v=0.1.88';
import {canShortcut,prepareLocalShortcut} from './local-shortcut.js?v=0.1.88';
import {t,msg,describe,localizeStatic,setupLanguageSelect} from './i18n.js?v=0.1.88';
import {validateAutoManifest,fetchAutoFile,loadLastAutoManifest,rememberAutoManifest} from './auto-library.js?v=0.1.88';
import {parseFile} from './import-file.js?v=0.1.88';
import {makeFat12} from './fat.js';
import {assembleWorkstation} from './workstation.js?v=0.1.88';
import {drawings,workFiles,workFileName,sameBytes,exportDrawings,importNewDrawings,folderSetting} from './folder-sync.js?v=0.1.88';
import {lateral,direction} from './input.js';
import {bundled} from './bundled.js?v=0.1.88';
import {TWO_HD} from './disk-import.js';
import {withDeadline,jsonWithDeadline} from './startup.js?v=0.1.88';
const $=id=>document.getElementById(id);
localizeStatic();
setupLanguageSelect($('language-select'),()=>{if(playing||launching||fileBusy||$('archive-dialog').open){status(t('登録処理中です。完了後に言語を変更してください。'));return false}return true});
const standalone=matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches||navigator.standalone===true;
const directLaunch=!!(document.body.dataset.game||new URL(location.href).searchParams.get('game'));
const analytics=createAnalytics({context:analyticsContext(location.href,standalone)});
if(!directLaunch&&!document.body.dataset.localGame){
 bindAnalyticsAdmin(document.querySelector('.brand'));
 analytics.mountSettings(document.querySelector('footer'));
 analytics.record('page_view');
}

let fullscreenPending=false,selectedOrientation=null,virtualRotation=false;
const status=(s,play=false)=>$(play?'play-status':'global-status').textContent=msg(s);
import {pcatArchive,isOmfGame,omfKeys,arcadeStick,arcadeDirectionKeys,arcadeKeyChanges} from './pcat-support.js?v=0.1.88';
import {names,recognize,isUtility} from './game-catalog.js?v=0.1.88';
import {takeSharedFiles,validateFiles} from './share-inbox.js?v=0.1.88';
import {nativeText} from './text-keyboard.js?v=0.1.88';
import {CONTROL_MODES,usesArcadeStick,isGameControl,defaultProfile,catalogDefaultProfile,storedProfile,serializeProfile,normalizeProfile,mouseDelta,displayOrientation,oppositeOrientation,layoutPoint,layoutRect,orientationLayout,playerViewport} from './control-profile.js?v=0.1.88';
import {playableCatalog,removeManualRegistration,restoreManualRegistration} from './catalog-view.js?v=0.1.88';
import {shortcutId,installLink,shareLink,directGame} from './shortcut-core.js?v=0.1.88';
import {bindShortcutPress} from './shortcut-press.js?v=0.1.88';
import {initialZoom,constrainZoom,gestureZoom,guestPoint,directButton,chingHideHostCursor} from './screen-zoom.js?v=0.1.88';
import {guestCell} from './cursor-tap.js?v=0.1.88';
import {THUMB_WIDTH,THUMB_HEIGHT,thumbId,validateThumbManifest,playThumbSession,beginPlayThumb,notePlayThumb,samplePlayThumb} from './thumbnail.js?v=0.1.88';
const canvas=$('screen'),ctx=canvas.getContext('2d',{alpha:false});
const localThumbs=new Map();let defaultThumbs=new Set();
const thumbKey=id=>'pc98ish-play-thumb-v2:'+id;
function getLocalThumb(id){
 if(localThumbs.has(id))return localThumbs.get(id);
 let src='';try{const s=localStorage.getItem(thumbKey(id));if(s&&s.length<100000&&/^data:image\/png;base64,[A-Za-z0-9+/]+=*$/.test(s))src=s}catch{}
 localThumbs.set(id,src);return src;
}
function saveLocalThumb(id,rgba){
 if(!thumbId(id)||!(rgba instanceof Uint8Array)||rgba.length!==THUMB_WIDTH*THUMB_HEIGHT*4||getLocalThumb(id))return;
 try{const c=document.createElement('canvas');c.width=THUMB_WIDTH;c.height=THUMB_HEIGHT;c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(rgba),THUMB_WIDTH,THUMB_HEIGHT),0,0);const src=c.toDataURL('image/png');localThumbs.set(id,src);try{localStorage.setItem(thumbKey(id),src)}catch{}}catch{}
}
let worker=null,playing=false,demo=false,current=null,boot=null,db=null,raf=0,epoch=0,ready=false,download=null,watchdog=0;
let fileBusy=false,builtinBoot=null,saveTimer=0;
let textMode=false,nativeComposing=false,nativeCtrl=false;
let profileId='demo',profile=defaultProfile('demo'),quickOriginalControls=null;const profiles=new Map();
const mousePointers=new Map(),mouseHeld=new Map();
let tilt=false,zero=null,filtered=0,tiltDir=0,angle=null,threshold=10,demoX=320,demoY=200;
let audio=null,audioGain=null,audioAt=0,audioOn=false,lastHaptic=-Infinity;const audioSources=new Set();const held=new Map(),active=new Map();
let thumbSession=null;
const send=(type,data={})=>{if(worker){if(ready)notePlayThumb(thumbSession,type,data,performance.now());worker.postMessage({type,...data})}};
// Change only the game-pad surface. Emergency text input remains ordinary DOS input.
const gameButtons=Array.from(document.querySelectorAll('.dpad [data-key],.right-controls [data-key]')).map(b=>({
 button:b,key:b.dataset.key,label:b.textContent,aria:b.getAttribute('aria-label'),title:b.getAttribute('title')
}));
function setGameKeys(item){
 const omf=profile.controls==='game2',arcade=usesArcadeStick(profile.controls);$('player').classList.toggle('omf-controls',arcade);$('omf-stick').hidden=!arcade;
 for(const {button:b,key,label,aria,title} of gameButtons){
  const def=omf?omfKeys[key]:null;
  b.hidden=b.classList.contains('omf-diagonal')||arcade&&(b.closest('.dpad')!==null||key==='KeyC');
  b.dataset.key=def?def[0]:key;
  b.textContent=def?def[1]:label;
  if(def){
   const detail=document.createElement('small');detail.textContent=t(def[2]);b.append(detail);
   b.setAttribute('aria-label',t(def[2])+' '+def[1]);b.title=t(def[2])+' ('+def[0]+')';
  }else{
   if(aria===null)b.removeAttribute('aria-label');else b.setAttribute('aria-label',aria);
   if(title===null)b.removeAttribute('title');else b.title=title;
  }
 }
}
const omfStick=$('omf-stick');let stickPointer=null,stickKey=null,stickKeys=[];
function resetStick(){
 const id=stickPointer;stickPointer=null;stickKey=null;stickKeys=[];
 omfStick.style.setProperty('--stick-x','0px');omfStick.style.setProperty('--stick-y','0px');
 omfStick.classList.remove('engaged');
 if(id!==null&&omfStick.hasPointerCapture(id))try{omfStick.releasePointerCapture(id)}catch{}
}
function setStickKeys(next){
 const {release,press}=arcadeKeyChanges(stickKeys,next);
 for(const key of release)setKey('omf-stick:'+key,key,false);
 for(const key of press)setKey('omf-stick:'+key,key,true);
 stickKeys=next;
}
function moveStick(e){
 const point=logicalPoint(e),rect=logicalRect(omfStick);
 const next=arcadeStick(point.x-rect.left-rect.width/2,point.y-rect.top-rect.height/2,Math.min(rect.width,rect.height)/2,stickKey);
 if(next.key!==stickKey){
  if(!stickKey&&next.key&&e.pointerType!=='mouse')touchFeedback();
  stickKey=next.key;setStickKeys(arcadeDirectionKeys(profile.controls,stickKey));
 }
 omfStick.style.setProperty('--stick-x',next.x+'px');omfStick.style.setProperty('--stick-y',next.y+'px');
 omfStick.classList.toggle('engaged',!!next.key);
}
omfStick.addEventListener('pointerdown',e=>{
 if(!playing||!usesArcadeStick(profile.controls)||stickPointer!==null)return;
 if(e.pointerType==='mouse'&&e.button!==0)return;
 e.preventDefault();stickPointer=e.pointerId;omfStick.setPointerCapture(e.pointerId);
 moveStick(e);
});
omfStick.addEventListener('pointermove',e=>{if(e.pointerId===stickPointer){e.preventDefault();moveStick(e)}});
for(const name of ['pointerup','pointercancel','lostpointercapture'])omfStick.addEventListener(name,e=>{
 if(e.pointerId!==stickPointer)return;e.preventDefault();setStickKeys([]);resetStick();
});
omfStick.addEventListener('contextmenu',e=>e.preventDefault());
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
function showSymbolBank(symbols){
 $('native-symbols').hidden=!symbols;$('native-other').hidden=symbols;
 const toggle=$('native-bank-toggle');toggle.textContent=symbols?t('F・特殊'):t('記号');toggle.setAttribute('aria-pressed',String(symbols));
}
$('native-bank-toggle').addEventListener('pointerdown',e=>e.preventDefault());
$('native-bank-toggle').onclick=()=>{showSymbolBank($('native-symbols').hidden);touchFeedback()};
const zoomWrap=canvas.parentElement,zoomPointers=new Map();
const logicalPoint=e=>layoutPoint(e.clientX,e.clientY,virtualRotation);
const logicalRect=el=>layoutRect(el.getBoundingClientRect(),virtualRotation);
let zoom=initialZoom(),zoomGesture=null,tapCandidate=null;
let directRight=false;
let chingHostPoint=null,chingGuestCursor=null;
function syncChingHostCursor(){
 const hide=profileId==='ching'&&mouseEnabled(canvas)&&chingHostPoint&&chingGuestCursor&&chingHideHostCursor(layoutPoint(chingHostPoint.x,chingHostPoint.y,virtualRotation),logicalRect(zoomWrap),zoom,canvas.width,canvas.height,chingGuestCursor);
 canvas.classList.toggle('ching-hide-host',!!hide);
}
function clearChingHostCursor(){chingHostPoint=null;canvas.classList.remove('ching-hide-host')}
const directTouch=()=>['ching','jwc'].includes(profileId)&&(profile.screenMouse||['mouse','screen'].includes(profile.controls));
const zoomAllowed=()=>playing&&(directTouch()||!profile.screenMouse&&profile.controls!=='mouse'&&profile.controls!=='screen');
function renderZoom(){
 const {width,height}=logicalRect(zoomWrap);
 if(width&&height)zoom=constrainZoom(zoom,width,height,canvas.width,canvas.height);
 canvas.style.transform=zoom.scale===1?'':`translate(${zoom.x}px,${zoom.y}px) scale(${zoom.scale})`;
 $('zoom-reset').hidden=zoom.scale===1;syncChingHostCursor();
}
function resetScreenZoom(){zoomPointers.clear();zoomGesture=null;tapCandidate=null;zoom=initialZoom();renderZoom()}
function zoomPoint(){
 const [a,b]=zoomPointers.values();if(!a)return null;
 const r=logicalRect(zoomWrap);
 return {x:(b?(a.x+b.x)/2:a.x)-r.left-r.width/2,y:(b?(a.y+b.y)/2:a.y)-r.top-r.height/2,distance:b?Math.hypot(a.x-b.x,a.y-b.y):0};
}
function startZoomGesture(){const point=zoomPoint();zoomGesture=point?{state:{...zoom},point}:null}
zoomWrap.addEventListener('pointerdown',e=>{
 if(e.target!==canvas||e.pointerType!=='touch'||!zoomAllowed()||zoomPointers.size>=2)return;
 e.preventDefault();zoomWrap.setPointerCapture(e.pointerId);
 tapCandidate=zoomPointers.size===0?{id:e.pointerId,...logicalPoint(e),time:performance.now()}:null;
 zoomPointers.set(e.pointerId,logicalPoint(e));startZoomGesture();
});
zoomWrap.addEventListener('pointermove',e=>{
 if(!zoomPointers.has(e.pointerId)||!zoomAllowed())return;
 e.preventDefault();
 if(tapCandidate&&Math.hypot(logicalPoint(e).x-tapCandidate.x,logicalPoint(e).y-tapCandidate.y)>8)tapCandidate=null;
 zoomPointers.set(e.pointerId,logicalPoint(e));
 if(!zoomGesture||tapCandidate&&zoomPointers.size===1)return;
 const r=logicalRect(zoomWrap);
 zoom=gestureZoom(zoomGesture.state,zoomGesture.point,zoomPoint(),r.width,r.height,canvas.width,canvas.height);renderZoom();
});
for(const event of ['pointerup','pointercancel','lostpointercapture'])zoomWrap.addEventListener(event,e=>{
 if(!zoomPointers.delete(e.pointerId))return;
 const tap=tapCandidate;tapCandidate=null;startZoomGesture();
 if(event==='pointerup'&&tap?.id===e.pointerId&&performance.now()-tap.time<(profileId==='jwc'&&directTouch()?1500:350)&&Math.hypot(logicalPoint(e).x-tap.x,logicalPoint(e).y-tap.y)<=8&&ready&&zoomAllowed()){
  if(directTouch()){
   const point=guestPoint(logicalPoint(e),logicalRect(zoomWrap),zoom,canvas.width,canvas.height);
   if(point){send('chingTouch',{...point,button:directButton(performance.now()-tap.time,directRight,profile.tapClick,profileId==='jwc')});touchFeedback()}
   return;
  }
  if(!textMode||!['basic','freedos','elks'].includes(profileId))return;
  const cell=guestCell(logicalPoint(e),logicalRect(zoomWrap),zoom,canvas.width,canvas.height);
  if(cell&&flushNativeInput()){send('cursorTap',cell);touchFeedback()}
 }
});
$('zoom-reset').addEventListener('pointerdown',e=>e.preventDefault());
$('zoom-reset').onclick=resetScreenZoom;
function syncDirectMode(){const b=$('direct-click-mode');b.hidden=profileId!=='jwc'||!directTouch();b.textContent=directRight?t('タップ:R'):t('タップ:L');b.setAttribute('aria-pressed',String(directRight))}
$('direct-click-mode').onclick=()=>{directRight=!directRight;syncDirectMode();touchFeedback()};
function showQuickControls(open){
 const menu=$('quick-control-menu');menu.hidden=!open;$('quick-controls').setAttribute('aria-expanded',String(open));
 if(open){releaseAll();for(const b of menu.querySelectorAll('[data-quick-controls]'))b.setAttribute('aria-pressed',String(b.dataset.quickControls===profile.controls))}
}
function switchQuickControls(mode){
 if(!CONTROL_MODES.includes(mode)||!playing)return;
 showQuickControls(false);
 if(mode!==profile.controls){
  if(textMode){flushNativeInput();nativeInput.blur()}
  if(quickOriginalControls===null)quickOriginalControls=profile.controls;
  profile={...profile,controls:mode};applyProfile();
 }
 if(mode==='keyboard')nativeInput.focus({preventScroll:true});else $('quick-controls').focus({preventScroll:true});
}
$('quick-controls').onclick=()=>showQuickControls($('quick-control-menu').hidden);
for(const b of $('quick-control-menu').querySelectorAll('[data-quick-controls]'))b.onclick=()=>switchQuickControls(b.dataset.quickControls);
document.addEventListener('pointerdown',e=>{if(!$('quick-control-menu').hidden&&!e.target.closest('#quick-controls,#quick-control-menu'))showQuickControls(false)},{capture:true});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('quick-control-menu').hidden){e.preventDefault();e.stopImmediatePropagation();showQuickControls(false);$('quick-controls').focus({preventScroll:true})}},{capture:true});
if(typeof ResizeObserver==='function')new ResizeObserver(()=>{renderZoom();startZoomGesture()}).observe(zoomWrap);
function measuredViewport(){
 const v=window.visualViewport,r=document.documentElement;
 return playerViewport({innerWidth,innerHeight,clientWidth:r.clientWidth,clientHeight:r.clientHeight,visualWidth:v?.width,visualHeight:v?.height,offsetLeft:v?.offsetLeft,offsetTop:v?.offsetTop,scale:v?.scale??1,fullscreen:!!document.fullscreenElement||standalone,screenWidth:screen.width,screenHeight:screen.height});
}
function syncNativeViewport(){
 $('player').classList.toggle('native-input-active',playing&&textMode&&document.activeElement===nativeInput);
}
function syncViewport(){
 syncNativeViewport();if(playing)syncOrientation();
}
let viewportTimers=[];
function settleViewport(){
 syncViewport();for(const t of viewportTimers)clearTimeout(t);
 viewportTimers=[80,250,600,1100].map(ms=>setTimeout(syncViewport,ms));
}
window.visualViewport?.addEventListener('resize',syncViewport);
window.visualViewport?.addEventListener('scroll',syncViewport);
nativeInput.addEventListener('focus',settleViewport);
nativeInput.addEventListener('blur',settleViewport);
function gameDefaults(id){
 const d=catalogDefaultProfile(id,isUtility(id),autoEntries?.find(e=>e.id===id));
 const desktop=matchMedia('(pointer: fine) and (hover: hover)').matches&&!(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 return id==='freedos'&&desktop?{...d,controls:'screen',orientation:'landscape'}:d;
}
function loadProfile(id){
 const defaults=gameDefaults(id);let saved=profiles.get(id);
 if(!saved)try{saved=JSON.parse(localStorage.getItem('pc98ish-controls:'+id))}catch{}
 return storedProfile(saved,defaultProfile(id,isUtility(id)),defaults);
}
function writeProfile(id,value){
 const saved=serializeProfile(value,gameDefaults(id));profiles.set(id,saved);
 try{localStorage.setItem('pc98ish-controls:'+id,JSON.stringify(saved));return true}catch{return false}
}
function saveProfile(){
 return writeProfile(profileId,{...profile,controls:quickOriginalControls??profile.controls});
}
function actualOrientation(){return displayOrientation(textMode&&nativeInput===document.activeElement?screen.orientation?.type:null,matchMedia('(orientation: portrait)').matches)}
function displayedOrientation(){return selectedOrientation||actualOrientation()}
function syncOrientation(){
 const box=measuredViewport();
 const {layout,rotated,width,height}=orientationLayout(actualOrientation(),selectedOrientation,box.width,box.height);
 const p=$('player');
 if(playing){
  for(const [name,value] of Object.entries({'--visible-width':box.width,'--visible-height':box.height,'--visible-left':box.left,'--visible-top':box.top,'--logical-width':width,'--logical-height':height,'--layout-vw':width/100,'--layout-vh':height/100,'--native-height':height}))p.style.setProperty(name,value+'px');
 }
 const changed=virtualRotation!==rotated;
 virtualRotation=rotated;
 const body=document.body;
 body.classList.toggle('layout-landscape',layout==='landscape');body.classList.toggle('layout-portrait',layout==='portrait');
 body.classList.toggle('layout-wide',width/Math.max(1,height)>=1.9);
 body.classList.toggle('layout-narrow',width<=440);
 body.classList.toggle('layout-rotated',rotated);
 if(changed){releaseAll();resetScreenZoom();zero=null;syncNativeViewport()}
 $('orientation-select').value=layout;
 $('mode-switch').textContent=oppositeOrientation(layout)==='portrait'?t('縦画面'):t('横画面');
}
async function lockSelectedOrientation(direction=profile.orientation){
 if(!playing)return;
 syncOrientation();
 if((document.fullscreenElement||standalone)&&screen.orientation?.lock){
  try{screen.orientation.unlock?.();await screen.orientation.lock(direction);if(playing&&!selectedOrientation)selectedOrientation=direction}catch{}
 }
 syncOrientation();
}
screen.orientation?.addEventListener('change',settleViewport);
const orientationMedia=matchMedia('(orientation: portrait)');
if(orientationMedia.addEventListener)orientationMedia.addEventListener('change',settleViewport);else orientationMedia.addListener?.(settleViewport);
window.addEventListener('resize',syncViewport);
function syncSettings(){
 syncOrientation();$('controls-select').value=profile.controls;
 $('screen-mouse').checked=profile.screenMouse||['mouse','screen'].includes(profile.controls);$('screen-mouse').disabled=['mouse','screen'].includes(profile.controls);
 $('mouse-speed').value=profile.mouseSpeed;$('mouse-speed-value').textContent=profile.mouseSpeed.toFixed(2).replace(/0+$/,'').replace(/\.$/,'');$('tap-click').checked=profile.tapClick;
 $('volume').value=profile.volume;$('volume-value').textContent=profile.volume+'%';$('sound-board').value=profile.soundBoard;syncHapticSetting();syncSoundButtons();
}
function showSettings(open){
 const panel=$('options'),wasOpen=!panel.hidden;
 if(open&&!wasOpen){showQuickControls(false);releaseAll();panel.querySelector('.settings-body').scrollTop=0}
 panel.hidden=!open;for(const id of ['options-toggle','text-options-toggle'])$(id).setAttribute('aria-expanded',String(open));
 // Keep controls behind the settings panel inactive, including keyboard focus.
 for(const el of $('player').children)if(el!==panel)el.inert=open;
 if(open&&!wasOpen)$('options-close').focus({preventScroll:true});
 if(!open&&wasOpen)$(isGameControl(profile.controls)?'options-toggle':'text-options-toggle').focus({preventScroll:true});
}
function applyProfile({close=true,lock=false}={}){
 releaseAll();textMode=profile.controls==='keyboard';const game=isGameControl(profile.controls),mouse=profile.controls==='mouse',screenOnly=profile.controls==='screen';
 setGameKeys(current);if(!game)setTiltState(false);setFunctionKeys(false);if(!zoomAllowed())resetScreenZoom();
 const p=$('player');p.classList.toggle('cad-mode',profileId==='jwc');p.classList.toggle('workstation-mode',profileId==='freedos');syncDirectMode();p.classList.toggle('text-mode',textMode);p.classList.toggle('mouse-mode',mouse);p.classList.toggle('screen-mode',screenOnly);p.classList.toggle('screen-mouse',mouse||screenOnly||profile.screenMouse);
 $('native-controls').hidden=!textMode;$('mouse-controls').hidden=!mouse;$('text-options-toggle').hidden=game;$('text-reset').hidden=game;
 $('function-toggle').hidden=!game;$('tilt').hidden=!game;$('zero').hidden=!game;$('sensitivity').parentElement.hidden=!game;
 if(close)showSettings(false);
 nativeComposing=false;nativeInput.value='';setNativeCtrl(false);syncNativeViewport();syncSettings();
 if(lock){selectedOrientation=profile.orientation;lockSelectedOrientation()}
}
function changeProfile(patch,opts={}){
 if(Object.hasOwn(patch,'controls'))quickOriginalControls=null;
 profile=normalizeProfile({...profile,...patch},gameDefaults(profileId));saveProfile();applyProfile(opts);
}
function mouseMask(){let mask=0;for(const value of mouseHeld.values())mask|=value;send('mouseButtons',{buttons:mask});document.querySelectorAll('[data-mouse-button]').forEach(b=>b.classList.toggle('active',!!(mask&Number(b.dataset.mouseButton))))}
function clearMouse(){clearChingHostCursor();mousePointers.clear();mouseHeld.clear();document.querySelectorAll('[data-mouse-button]').forEach(b=>b.classList.remove('active'))}
function releaseAll(){resetStick();active.clear();held.clear();clearMouse();send('release');document.querySelectorAll('[data-key]').forEach(b=>b.classList.remove('active'));tiltDir=0}
function mouseEnabled(el){return playing&&ready&&worker&&(el===canvas?(profile.screenMouse||['mouse','screen'].includes(profile.controls)):profile.controls==='mouse')}
function bindMouseSurface(el){
 const enabled=()=>mouseEnabled(el);
 const desktopChing=e=>el===canvas&&profileId==='ching'&&e.pointerType==='mouse';
 const absolutePoint=e=>guestPoint(logicalPoint(e),logicalRect(zoomWrap),zoom,canvas.width,canvas.height);
 function hover(e){
  if(!desktopChing(e))return;
  if(!enabled()){clearChingHostCursor();return}
  chingHostPoint={x:e.clientX,y:e.clientY};syncChingHostCursor();
  send('chingHover',absolutePoint(e)||{});
 }
 el.addEventListener('pointerenter',hover);
 el.addEventListener('contextmenu',e=>{if(enabled())e.preventDefault()});
 el.addEventListener('pointerdown',e=>{
  if(!enabled()||el===canvas&&e.pointerType==='touch'&&directTouch())return;
  if(desktopChing(e)){
   chingHostPoint={x:e.clientX,y:e.clientY};syncChingHostCursor();
   e.preventDefault();const point=absolutePoint(e),button=e.button===0?1:e.button===2?2:0;
   if(point&&button)send('chingTouch',{...point,button,desktop:true});
   return;
  }
  if(e.pointerType==='touch'&&[...mousePointers.values()].some(v=>v.touch))return;
  e.preventDefault();el.setPointerCapture(e.pointerId);
  const touch=e.pointerType==='touch',drag=touch&&el===canvas&&profileId==='poy';
  const point=logicalPoint(e);mousePointers.set(e.pointerId,{...point,startX:point.x,startY:point.y,time:performance.now(),moved:false,touch,drag,carry:{x:0,y:0}});
  if(drag){mouseHeld.set('pointer:'+e.pointerId,1);mouseMask()}
  if(!touch){mouseHeld.set('pointer:'+e.pointerId,e.buttons&3);mouseMask()}
 });
 el.addEventListener('pointermove',e=>{
  if(!enabled()||el===canvas&&e.pointerType==='touch'&&directTouch())return;
  if(desktopChing(e)){hover(e);return}
  let p=mousePointers.get(e.pointerId);
  if(!p){
   if(e.pointerType==='touch')return;
   p={...logicalPoint(e),touch:false,carry:{x:0,y:0}};mousePointers.set(e.pointerId,p);return;
  }
  e.preventDefault();const point=logicalPoint(e),dx=point.x-p.x,dy=point.y-p.y;p.x=point.x;p.y=point.y;
  if(p.touch&&Math.hypot(p.x-p.startX,p.y-p.startY)>8)p.moved=true;
  const rect=logicalRect(el),scale=el===canvas?Math.max(canvas.width/Math.max(1,rect.width),canvas.height/Math.max(1,rect.height)):1;
  const m=mouseDelta(dx,dy,profile.mouseSpeed*scale,p.carry);p.carry=m.carry;
  if(m.dx||m.dy)send('mouseMove',{dx:m.dx,dy:m.dy});
  if(!p.touch){const mask=e.buttons&3;const id='pointer:'+e.pointerId;if((mouseHeld.get(id)||0)!==mask){if(mask)mouseHeld.set(id,mask);else mouseHeld.delete(id);mouseMask()}}
 });
 function end(e,click){
  const p=mousePointers.get(e.pointerId);if(!p)return;
  mousePointers.delete(e.pointerId);mouseHeld.delete('pointer:'+e.pointerId);mouseMask();
  if(click&&p.touch&&!p.drag&&!p.moved&&performance.now()-p.time<350&&profile.tapClick&&enabled())send('mouseTap',{button:1});
 }
 el.addEventListener('pointerup',e=>end(e,true));el.addEventListener('pointercancel',e=>end(e,false));el.addEventListener('lostpointercapture',e=>end(e,false));
 el.addEventListener('pointercancel',e=>{if(desktopChing(e)){clearChingHostCursor();send('chingHover')}});
 el.addEventListener('pointerleave',e=>{if(desktopChing(e)){clearChingHostCursor();send('chingHover')}if(!el.hasPointerCapture(e.pointerId))end(e,false)});
}
bindMouseSurface(canvas);bindMouseSurface($('mouse-pad'));
for(const b of document.querySelectorAll('[data-mouse-button]')){
 b.addEventListener('pointerdown',e=>{if(!playing||!ready)return;e.preventDefault();b.setPointerCapture(e.pointerId);if(e.pointerType!=='mouse')touchFeedback();mouseHeld.set('button:'+e.pointerId,Number(b.dataset.mouseButton));mouseMask()});
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,e=>{if(mouseHeld.delete('button:'+e.pointerId))mouseMask()});
 b.addEventListener('click',e=>{if(e.detail===0&&playing&&ready)send('mouseTap',{button:Number(b.dataset.mouseButton)})});
 b.addEventListener('contextmenu',e=>e.preventDefault());
}
function releaseTilt(){setKey('tilt-left','ArrowLeft',false);setKey('tilt-right','ArrowRight',false);tiltDir=0}
function setTiltState(v){tilt=v;releaseTilt();zero=null;filtered=0;$('tilt').textContent=t(v?'傾斜操作 ON':'傾斜操作 OFF');$('tilt').setAttribute('aria-pressed',String(v))}
let sensorSeen=0;
window.addEventListener('deviceorientation',e=>{
 if(!tilt||!playing||document.hidden)return;
 const a=((screen.orientation?.angle??window.orientation??0)+(virtualRotation?90:0)+360)%360;const value=lateral(e.beta,e.gamma,a);if(value===null)return;
 sensorSeen=performance.now();
 if(angle!==a||zero===null){zero=value;angle=a;filtered=0;releaseTilt();return}
 let delta=(value-zero+540)%360-180;filtered=filtered*.65+delta*.35;
 const next=direction(filtered,tiltDir,threshold);
 if(next!==tiltDir){releaseTilt();tiltDir=next;if(next<0)setKey('tilt-left',profile.controls==='game2'?'Numpad4':'ArrowLeft',true);if(next>0)setKey('tilt-right',profile.controls==='game2'?'Numpad6':'ArrowRight',true)}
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
// Android WebView/Chrome may select the arrow glyph after a long press.
document.addEventListener('selectstart',e=>{const target=e.target instanceof Element?e.target:e.target?.parentElement;if(playing&&target?.closest('.dpad,.right-controls,.function-keys,.native-special,.mouse-controls'))e.preventDefault()},{capture:true});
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
function syncHapticSetting(){
 $('haptic').checked=profile.haptic;
 $('haptic-state').textContent=profile.haptic?'ON':'OFF';
}
function touchFeedback(){
 if(!profile.haptic||!navigator.vibrate)return;
 const now=performance.now();if(now-lastHaptic<45)return;lastHaptic=now;
 try{navigator.vibrate(10)}catch{}
}
function syncSoundButtons(){
 const enabled=!!profile.sound,actual=enabled&&audioOn;
 $('sound-quick').textContent=t(actual?'音ON':enabled?'音開始':'音OFF');
 $('sound-quick').setAttribute('aria-label',t(actual?'ゲーム音を消す':enabled?'ゲーム音を開始':'ゲーム音を有効にする'));
 $('sound-quick').classList.toggle('audio-wait',enabled&&!actual);
 $('sound').textContent=t(actual?'音声 ON':enabled?'音声を開始':'音声 OFF');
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
// A selected folder is real user storage, never a directory on the web server.
let folderOwner=null,folderHandle=null,folderAllowed=false,folderKnown=new Map(),folderTimer=0,folderPending=0,folderBusy=false,folderManual=false,folderCandidate=null,folderLast=null,folderGeneration=0,folderExit=false,folderOutcome=null;
const folderText=message=>{$('folder-status').textContent=msg(message)};
const folderTitle=id=>id==='freedos'||id==='jwc';
const folderActive=()=>current?.id==='freedos'||current?.id==='jwc'&&folderAllowed;
function folderControls(){
 const supported=typeof window.showDirectoryPicker==='function';
 const location=$('work-folder-location');location.hidden=profileId!=='freedos';
 const workHandle=folderOwner==='freedos'?folderHandle:null;
 location.textContent=workHandle?'B: → '+workHandle.name+t(folderAllowed?'（同期）':'（要許可）'):t('B: → 端末内（フォルダ未設定）');
 location.title=location.textContent+t('／フォルダ名（絶対パスはブラウザから取得不可）');
 $('jwc-folder').hidden=!folderTitle(profileId);$('folder-label').textContent=t(profileId==='freedos'?'作業フォルダ（B:）':'図面の保存フォルダ');
 $('folder-select').disabled=!supported||folderBusy;
 $('folder-clear').hidden=!folderHandle;
 $('folder-clear').disabled=folderBusy;
 $('folder-save').disabled=!(folderActive()&&ready&&!folderBusy&&!folderPending);
 if(!supported)folderText('このブラウザは実フォルダの指定に対応していません。端末内の仮想ディスク保存は利用できます。');
}
function stopFolderPoll(){
 clearInterval(folderTimer);folderTimer=0;clearTimeout(folderPending);folderPending=0;folderCandidate=null;folderLast=null;folderManual=false;folderGeneration++;
}
function requestFolderSnapshot(manual=false){
 if(!folderActive()||!worker||!ready||folderBusy||folderPending)return;
 folderManual=manual;folderOutcome=null;send('folderSnapshot');
 folderPending=setTimeout(()=>{folderPending=0;folderManual=false;folderOutcome=false;folderText('ディスクの読み出しがタイムアウトしました。');folderControls()},5000);
 folderControls();
}
function startFolderPoll(){
 stopFolderPoll();
 if(folderActive()){folderTimer=setInterval(()=>requestFolderSnapshot(false),1500);requestFolderSnapshot(false)}
 folderControls();
}
async function prepareFolder(item){
 folderOwner=item.id;folderHandle=null;folderAllowed=false;folderKnown=new Map();
 if(!folderTitle(item.id)){folderControls();return item}
 const work=item.id==='freedos';
 if(work){
  try{const data=await folderSetting(undefined,'freedos-data');if(data instanceof Uint8Array&&data.length===TWO_HD)item={...item,dataDisk:data}}
  catch(e){folderText('作業ディスクを読み込めません: '+e.message)}
 }
 if(typeof window.showDirectoryPicker!=='function'){folderControls();return item}
 try{
  folderHandle=await folderSetting(undefined,item.id);
  if(!folderHandle){folderText('未設定');return item}
  folderAllowed=await folderHandle.queryPermission({mode:'readwrite'})==='granted';
  if(!folderAllowed){folderText(t('{0}：保存先を選び直してください',folderHandle.name));return item}
  const result=await importNewDrawings(folderHandle,work?item.dataDisk:item.bytes,work?workFileName:undefined);
  folderKnown=result.known;
  folderText(t('{0}：自動同期 ON',folderHandle.name)+(result.added?t('（{0}件読み込み）',result.added):'')+(result.conflicts.length?t('／同名の内容違い: ')+result.conflicts.join(', '):''));
  if(work){await folderSetting(result.bytes,'freedos-data');return {...item,dataDisk:result.bytes}}
  if(result.bytes!==item.bytes){const updated={...item,bytes:result.bytes};await dbOp('readwrite','put',updated);items.set(item.id,updated);return updated}
 }catch(e){folderAllowed=false;folderText('フォルダを利用できません: '+e.message)}
 finally{folderControls()}
 return item;
}
async function receiveFolderSnapshot(bytes,w){
 const manual=folderManual;
 clearTimeout(folderPending);folderPending=0;folderManual=false;
 if(!folderActive()||worker!==w||folderBusy){folderControls();return}
 if(!manual&&!sameBytes(folderCandidate,bytes)){folderCandidate=bytes;folderControls();return}
 if(!manual&&sameBytes(folderLast,bytes)){folderControls();return}
 folderBusy=true;folderControls();const generation=folderGeneration,dir=folderHandle,known=folderKnown;
 try{
  const work=current.id==='freedos',files=work?workFiles(bytes):drawings(bytes);
  // Persist a recovery copy before writing any external file.
  if(work){
   await folderSetting(bytes,'freedos-data');if(worker===w)current={...current,dataDisk:bytes};
  }else{
   const updated={...current,bytes};
   if(!sameBytes(current.bytes,bytes)){await dbOp('readwrite','put',updated);items.set(updated.id,updated);if(worker===w)current=updated}
  }
  if(generation!==folderGeneration||worker!==w)return;
  const result=folderAllowed&&dir?await exportDrawings(dir,files,known,work?workFileName:undefined):{conflicts:[],written:[]};
  if(generation!==folderGeneration||worker!==w)return;
  folderLast=bytes;folderCandidate=bytes;folderOutcome=result.conflicts.length===0;
  const message=result.conflicts.length?'同名ファイルを上書きせず保留: '+result.conflicts.join(', '):result.written.length?'保存完了: '+result.written.join(', '):t('自動同期 ON（{0}件）',files.length);
  folderText(folderAllowed&&dir?dir.name+'：'+msg(message):t('仮想B: 保存済み（{0}件）',files.length));
  if(manual||result.written.length||result.conflicts.length)status(message,true);
 }catch(e){
  if(generation===folderGeneration){folderOutcome=false;folderText('同期できません: '+e.message);if(e.name==='NotAllowedError'||e.name==='SecurityError'){folderAllowed=false;if(current?.id!=='freedos')clearInterval(folderTimer)}if(manual)status('フォルダに保存できません: '+e.message,true)}
 }finally{folderBusy=false;folderControls()}
}
$('folder-select').onclick=async()=>{
 if(!folderTitle(current?.id)||typeof window.showDirectoryPicker!=='function'||folderBusy)return;
 const w=worker,id=current.id;folderBusy=true;folderControls();
 try{
  const dir=await window.showDirectoryPicker({id:'pc98ish-'+id,mode:'readwrite',startIn:folderOwner===id&&folderHandle?folderHandle:'documents'});
  if(worker!==w||current?.id!==id)return;
  await folderSetting(dir,id);folderHandle=dir;folderAllowed=true;folderKnown=new Map();folderText(t('{0}：自動同期 ON（既存ファイルは一覧に戻り、再起動すると読み込み）',dir.name));startFolderPoll();
 }catch(e){if(e.name!=='AbortError')folderText('保存先を選べません: '+e.message)}
 finally{folderBusy=false;folderControls();if(folderActive()&&!folderPending)requestFolderSnapshot(false)}
};
$('work-folder-location').onclick=()=>{if(profileId==='freedos'){showSettings(true);$('jwc-folder').scrollIntoView({block:'nearest'})}};
$('folder-save').onclick=()=>requestFolderSnapshot(true);
$('folder-clear').onclick=async()=>{
 if(folderBusy)return;
 try{await folderSetting(null,current.id);stopFolderPoll();folderHandle=null;folderAllowed=false;folderKnown=new Map();folderText('未設定（外部ファイルはそのまま）');if(current?.id==='freedos')startFolderPoll()}catch(e){folderText('解除できません: '+e.message)}folderControls();
};
function stopWorker(){chingGuestCursor=null;clearChingHostCursor();stopFolderPoll();if(thumbSession?.best&&current?.id)saveLocalThumb(current.id,thumbSession.best);thumbSession=null;clearAudioQueue();clearTimeout(saveTimer);$('save-disk').disabled=true;clearTimeout(watchdog);worker?.terminate();worker=null;ready=false}
function showPlayer(title,isDemo=false,id='demo'){
 document.title=title;selectedOrientation=null;playing=true;demo=isDemo;document.body.classList.add('playing');$('library').hidden=true;$('player').hidden=false;$('game-title').textContent=title;$('overlay').hidden=!isDemo;$('reset').disabled=isDemo;
 releaseAll();setGameKeys(null);profileId=id;folderControls();quickOriginalControls=null;showQuickControls(false);directRight=false;profile=loadProfile(id);saveProfile();resetScreenZoom();showSymbolBank(true);applyProfile();$('save-disk').hidden=true;clearAudioQueue();syncAudioState();if(profile.sound&&!isDemo)requestAudio();
 canvas.width=640;canvas.height=400;ctx.fillStyle='#000';ctx.fillRect(0,0,640,400);
 settleViewport();void lockSelectedOrientation(profile.orientation);cancelAnimationFrame(raf);raf=requestAnimationFrame(tick);
}
// Android/Chrome controls the fullscreen safety notice; it cannot be hidden
// by web content. Only an explicit press on the Fullscreen button may request
// browser fullscreen. Ordinary launch, rotation and gameplay never do so.
async function enterFullscreen(direction=displayedOrientation()){
 if(!playing||fullscreenPending)return;
 fullscreenPending=true;
 try{
  if(!document.fullscreenElement&&document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();
  if(!playing){if(document.fullscreenElement)await document.exitFullscreen();return}
  await lockSelectedOrientation(selectedOrientation||direction);settleViewport();
 }catch{syncOrientation()}finally{fullscreenPending=false}
}
function closePlayer(force=false){
 selectedOrientation=null;syncOrientation();showQuickControls(false);nativeInput.blur();resetScreenZoom();showSettings(false);epoch++;download?.abort();download=null;launching=false;fileBusy=false;playing=false;cancelAnimationFrame(raf);stopWorker();releaseAll();setTiltState(false);syncAudioState();clearAudioQueue();audio?.suspend().catch(()=>{});
 if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});try{screen.orientation?.unlock?.()}catch{}
 document.body.classList.remove('playing');$('player').hidden=true;current=null;demo=false;
 if(force&&standalone&&document.body.dataset.game){
  // Some installed browsers refuse window.close(). Stay inside this title's scope.
  document.body.classList.add('game-ended');
  $('ended-title').textContent=document.title;
  $('ended').hidden=false;
  $('relaunch').focus();
  window.close();
  return;
 }
 document.title='PC98ish';$('library').hidden=false;
 // Leave the installed game's own URL before showing the shared catalog.
 if(document.body.dataset.game){location.replace(new URL('./',document.baseURI).href);return}
 const url=new URL(location.href);if(url.searchParams.has('game')){url.searchParams.delete('game');history.replaceState(null,'',url)}
 refresh().then(runAutoLibrary)
}
function setFunctionKeys(enabled){releaseAll();$('function-keys').hidden=!enabled;$('function-toggle').setAttribute('aria-pressed',String(enabled));$('function-toggle').textContent=t(enabled?'補助キー ON':'補助キー OFF')}
$('function-toggle').onclick=()=>{setFunctionKeys($('function-keys').hidden);showSettings(false)};
function startWorker(item){
 stopWorker();releaseAll();current=item;
 const m68k=['amiga','x68000'].includes(item.engine);
 const z80=['msx','pc6001'].includes(item.engine);
 if((z80||item.appleControls==='ajkl')&&profile.controls==='game'&&!profiles.get(item.id)?.overrides?.controls){
  profile={...profile,controls:'arcade'};applyProfile();
 }
 if(isOmfGame(item)&&!autoEntries?.some(e=>e.id===item.id)&&profile.controls==='game'&&!profiles.get(item.id)?.overrides?.controls){profile={...profile,controls:'game2'};applyProfile();}setGameKeys(item);ready=false;$('save-disk').hidden=!storageUsable||!items.has(item.id);status('起動中…',true);
 const apple=item.engine==='apple2',pcat=item.engine==='pcat';thumbSession=thumbId(item.id)&&!getLocalThumb(item.id)?playThumbSession():null;$('sound-board').parentElement.hidden=pcat||apple||z80||m68k;if(z80||m68k)$('save-disk').hidden=true;
 const w=m68k?new Worker(new URL('./m68k/worker.js?v=0.1.88',import.meta.url),{type:'module'}):z80?new Worker(new URL('./z80/worker.js?v=0.1.88',import.meta.url),{type:'module'}):apple?new Worker(new URL('./apple2-worker.js?v=0.1.88',import.meta.url),{type:'module'}):pcat?new Worker(new URL('./pcat-worker.js?v=0.1.88',import.meta.url)):new Worker(new URL('./player-worker.js?v=0.1.88',import.meta.url),{type:'module'});worker=w;
 let lastMessage=performance.now();
 const check=()=>{if(worker!==w)return;if(performance.now()-lastMessage>12000&&!document.hidden){chingGuestCursor=null;clearChingHostCursor();status('応答がありません。再起動または強制終了できます。',true)}watchdog=setTimeout(check,4000)};
 watchdog=setTimeout(check,4000);
 w.onmessage=({data:m})=>{if(worker!==w)return;lastMessage=performance.now();
  if(m.type==='ready'){ready=true;if(folderTitle(item.id))startFolderPoll();if(!item.archive||pcat)beginPlayThumb(thumbSession,performance.now());$('save-disk').disabled=m68k||z80||!storageUsable||!items.has(item.id);status(pcat?'PC/AT（DOSBox）起動中…':current?.archive?'FreeDOS起動中… ソフトを自動実行します。':'',true);send('audio',{enabled:audioOn});send('visible',{visible:!document.hidden});for(const k of held.keys())send('key',{key:k,on:true})}
  else if(m.type==='screen'){if(canvas.width!==m.width||canvas.height!==m.height){canvas.width=m.width;canvas.height=m.height}ctx.putImageData(new ImageData(m.rgba,m.width,m.height),0,0);if(item.id==='ching'){chingGuestCursor=m.chingCursor||null;syncChingHostCursor()}const thumb=samplePlayThumb(thumbSession,m,performance.now());if(thumb)saveLocalThumb(item.id,thumb);send('screenAck');}
  else if(m.type==='thumbnail'){/* Legacy worker thumbnails are superseded by play-based sampling. */}
  else if(m.type==='audio'){try{playAudio(m.samples,m.sampleRate)}catch{}}
  else if(m.type==='folder-snapshot'){receiveFolderSnapshot(m.bytes,w)}
  else if(m.type==='folder-snapshot-error'){clearTimeout(folderPending);folderPending=0;folderOutcome=false;folderText('ディスクを読み出せません: '+m.message);folderControls()}
  else if(m.type==='disk-saved'){
   if(!items.has(item.id)||!(m.bytes instanceof Uint8Array)||(pcat?m.bytes.length<1||m.bytes.length>64*1024*1024:m.bytes.length!==item.bytes.length)||$('save-disk').disabled===false)return;
   clearTimeout(saveTimer);const updated={...current,bytes:m.bytes};
   dbOp('readwrite','put',updated).then(()=>{items.set(updated.id,updated);if(worker===w){current=updated;$('save-disk').disabled=false;status('仮想ディスクを端末に保存しました。次回の起動に反映されます。',true)}}).catch(()=>{if(worker===w){$('save-disk').disabled=false;status('ディスクの保存に失敗しました。',true)}});
  }
  else if(m.type==='disk-save-error'){clearTimeout(saveTimer);$('save-disk').disabled=false;status('ディスクの保存に失敗: '+m.message,true)}
  else if(m.type==='status'){if(m.message.startsWith('DOS起動済み。'))beginPlayThumb(thumbSession,performance.now());status(m.message,true)}
  else if(m.type==='error'){stopWorker();releaseAll();status(t('実行エラー: {0}。再起動または強制終了できます。',msg(m.message)),true)}
 };
 w.onerror=e=>{if(worker!==w)return;stopWorker();releaseAll();status('エンジンの起動に失敗: '+e.message,true)};
 const {originalArchive,...launchData}=item;
 launchData.wantThumb=false;
 // The original TWINS uses the numeric keypad, not dedicated cursor keys.
 if(item.id==='twins'&&item.command==='TW1.BAT')launchData.keys={ArrowUp:'Numpad8',ArrowDown:'Numpad2',ArrowLeft:'Numpad4',ArrowRight:'Numpad6',KeyZ:'Enter'};
 if(['viper','gets','f1gp'].includes(item.id))launchData.keys={ArrowUp:'Numpad8',ArrowDown:'Numpad2',ArrowLeft:'Numpad4',ArrowRight:'Numpad6'};
 w.postMessage({type:'init',item:launchData,boot:boot||builtinBoot,soundBoard:profile.soundBoard,audioEnabled:audioOn});
}
$('save-disk').onclick=()=>{
 if(!worker||!ready||!current||!items.has(current.id))return;
 if(current.id==='jwc'&&folderAllowed){requestFolderSnapshot(true);return}
 $('save-disk').disabled=true;status('仮想ディスクを保存中…',true);send('saveDisk');
 clearTimeout(saveTimer);const w=worker;saveTimer=setTimeout(()=>{if(worker===w){$('save-disk').disabled=false;status('保存の応答がありません。強制終了できます。',true)}},8000);
};
$('back').onclick=async()=>{
 if(folderExit)return;
 if(!folderActive()||!ready){closePlayer();return}
 folderExit=true;$('back').disabled=true;const w=worker;
 try{
  status('ファイルを保存しています…',true);
  const until=performance.now()+10000,wait=async()=>{while(worker===w&&(folderBusy||folderPending)&&performance.now()<until)await new Promise(r=>setTimeout(r,100));};
  clearInterval(folderTimer);await wait();if(worker!==w)return;
  if(folderBusy||folderPending){status('同期が完了していません。再度お試しください。',true);return}
  requestFolderSnapshot(true);await wait();if(worker!==w)return;
  if(folderOutcome===true){closePlayer();return}
  status('ファイルの保存を確認できません。設定の保存先をご確認ください。',true);
 }finally{folderExit=false;$('back').disabled=false;if(worker===w&&folderActive())folderTimer=setInterval(()=>requestFolderSnapshot(false),1500)}
};
$('force').onclick=()=>closePlayer(true);
$('relaunch').onclick=()=>location.reload();
$('demo').onclick=()=>{stopWorker();releaseAll();demoX=320;demoY=200;showPlayer(t('操作確認'),true);status('方向キーで四角を動かす操作確認',true)};
$('reset').onclick=()=>{if(current){showPlayer(current.title,false,current.id);startWorker(current)}};
$('full').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});else enterFullscreen()};
document.addEventListener('fullscreenchange',()=>{$('full').textContent=t(document.fullscreenElement?'全画面解除':'全画面');settleViewport()});
function toggleOptions(){$('text-reset').disabled=$('reset').disabled;showSettings($('options').hidden)}
$('options-toggle').onclick=toggleOptions;$('text-options-toggle').onclick=toggleOptions;$('options-close').onclick=()=>showSettings(false);
function chooseOrientation(direction){
 releaseAll();profile.orientation=direction;selectedOrientation=direction;saveProfile();syncOrientation();
 // Rotate the layout immediately; use native orientation lock where supported.
 // Never enter browser fullscreen merely to obtain orientation lock.
 void lockSelectedOrientation(direction);
}
$('mode-switch').onclick=()=>chooseOrientation(oppositeOrientation(displayedOrientation()));
$('keyboard').onclick=()=>switchQuickControls('keyboard');
$('orientation-select').onchange=e=>chooseOrientation(e.target.value);
$('controls-select').onchange=e=>changeProfile({controls:e.target.value},{close:false});
$('screen-mouse').onchange=e=>changeProfile({screenMouse:e.target.checked},{close:false});
$('mouse-speed').oninput=e=>{profile.mouseSpeed=Number(e.target.value);saveProfile();syncSettings()};
$('tap-click').onchange=e=>{profile.tapClick=e.target.checked;saveProfile();syncSettings()};
$('volume').oninput=e=>{profile.volume=Number(e.target.value);saveProfile();syncSettings();syncAudioState()};
$('sound-board').onchange=e=>{profile.soundBoard=e.target.value;saveProfile();status('音源の変更は再起動すると反映されます。',true)};
$('haptic').onchange=e=>{profile.haptic=e.target.checked;saveProfile();syncHapticSetting();if(profile.haptic)touchFeedback();else try{navigator.vibrate?.(0)}catch{}};
$('profile-defaults').onclick=()=>{quickOriginalControls=null;profile=gameDefaults(profileId);saveProfile();applyProfile({close:false,lock:true});if(profile.sound)requestAudio();else{syncAudioState();audio?.suspend().catch(()=>{})}};
$('text-reset').onclick=()=>{$('reset').click()};
let storageUsable=true,dbOpening=null;
function disableStorage(){
 storageUsable=false;
 if(db){db.close();db=null}
 status('端末の保存領域を利用できません。このタブ内での利用のみ可能です。');
}
async function getDB(){
 if(!storageUsable)throw Error('端末保存を利用できません');
 if(db)return db;
 if(!dbOpening)dbOpening=new Promise((resolve,reject)=>{
  let q,finished=false,timer;
  const fail=e=>{if(finished)return;finished=true;clearTimeout(timer);reject(e)};
  try{q=indexedDB.open('pc98ish-v1',1)}catch(e){fail(e);return}
  timer=setTimeout(()=>fail(Error('保存領域の応答がありません')),3500);
  q.onblocked=()=>fail(Error('保存領域が使用中です'));
  q.onerror=()=>fail(q.error);
  q.onupgradeneeded=()=>{if(finished||!storageUsable)q.transaction.abort();else q.result.createObjectStore('files',{keyPath:'id'})};
  q.onsuccess=()=>{if(finished||!storageUsable){q.result.close();fail(Error('端末保存を利用できません'));return}finished=true;clearTimeout(timer);db=q.result;resolve(db)};
 }).finally(()=>{dbOpening=null});
 return dbOpening;
}
async function dbOp(mode,method,...arg){const d=await getDB();return new Promise((res,rej)=>{const t=d.transaction('files',mode),q=t.objectStore('files')[method](...arg);t.oncomplete=()=>res(q.result);t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error)})}
const items=new Map();
let autoEntries=loadLastAutoManifest(),autoRunning=false;
let shortcutGames=new Set(),shortcutSelection=null,shortcutOpenedAt=0,shortcutBackdropPress=false,shortcutJob=null;
const shortcutDialog=$('shortcut-dialog');
function showShortcutMenu(row,anchor,point){
 if(!canShortcut(row,shortcutGames)||playing||launching||fileBusy||shortcutDialog.open)return;
 shortcutJob?.abort();shortcutJob=null;$('shortcut-add').disabled=false;
 shortcutSelection=row;shortcutOpenedAt=performance.now();shortcutBackdropPress=false;$('shortcut-title').textContent=row.title;
 const manual=row.origin==='manual';
 $('shortcut-icon-note').hidden=manual?!!getLocalThumb(row.id):defaultThumbs.has(row.id);
 $('shortcut-share').hidden=manual;$('shortcut-copy').hidden=manual;
 $('shortcut-local-note').hidden=!manual;
 $('shortcut-share-status').textContent='';$('shortcut-url').hidden=true;
 shortcutDialog.showModal();
 const r=anchor.getBoundingClientRect(),w=shortcutDialog.offsetWidth,h=shortcutDialog.offsetHeight;
 const x=point?.x||r.left+r.width/2,y=point?.y||r.bottom;
 shortcutDialog.style.left=Math.max(8,Math.min(innerWidth-w-8,x-w/2))+'px';
 shortcutDialog.style.top=Math.max(8,Math.min(innerHeight-h-8,y+12))+'px';
}
$('shortcut-cancel').onclick=()=>{shortcutJob?.abort();shortcutDialog.close()};
shortcutDialog.addEventListener('close',()=>{if(!shortcutDialog.open)shortcutJob?.abort()});
shortcutDialog.addEventListener('pointerdown',e=>{shortcutBackdropPress=e.target===shortcutDialog});
shortcutDialog.addEventListener('click',e=>{if(e.target===shortcutDialog&&shortcutBackdropPress&&performance.now()-shortcutOpenedAt>300)shortcutDialog.close();shortcutBackdropPress=false});
$('shortcut-add').onclick=async()=>{
 const selected=shortcutSelection;if(!selected)return;
 if(selected.origin==='manual'){
  const button=$('shortcut-add');if(button.disabled)return;button.disabled=true;
  const job=new AbortController();shortcutJob=job;
  const notice=(text,...args)=>{if(shortcutJob===job&&!job.signal.aborted&&shortcutDialog.open)$('shortcut-share-status').textContent=t(text,...args)};
  let phase='storage';
  notice('ショートカットを準備しています…');
  try{
   if(!storageUsable||!navigator.serviceWorker||!globalThis.caches){notice('端末内の保存機能が利用できません。通常のブラウザで開いてください。');return}
   const preparation={storage:'端末の保存領域を確認中…',icon:'アイコンを作成中…',metadata:'起動情報を保存中…'};
   let url;
   for(let attempt=0;attempt<2;attempt++){
    if(job.signal.aborted)return;
    try{url=await prepareLocalShortcut(selected,getLocalThumb(selected.id),document.baseURI,caches,step=>{phase=step;notice(preparation[step])});break}
    catch(e){if(attempt===1||job.signal.aborted)throw e;notice('端末への保存を再試行中…')}
   }
   if(job.signal.aborted)return;
   phase='worker';
   const waiting={registering:'起動サービスを準備中…（{0}秒）',updating:'アプリの更新完了を待機中…（{0}秒）',manifest:'起動URLを確認中…（{0}秒）',retry:'起動URLの確認を再試行中…（{0}秒）'};
   await waitForLocalShortcut({container:navigator.serviceWorker,workerURL:new URL('sw.js?v=0.1.88',document.baseURI),installURL:url,id:selected.id,signal:job.signal,onState:(step,seconds)=>{phase=step;notice(waiting[step],seconds)}});
   if(!job.signal.aborted&&shortcutSelection===selected&&shortcutDialog.open){notice('準備完了。インストール画面を開きます…');shortcutDialog.close();location.assign(url.href)}
  }catch(e){if(e?.name!=='AbortError')notice(['storage','icon','metadata'].includes(phase)?'端末への保存に失敗しました。保存領域を確認してください。':['manifest','retry'].includes(phase)?'起動URLの確認が完了しませんでした。もう一度インストールを押してください。':'起動サービスの準備が完了しませんでした。通信を確認し、もう一度インストールを押してください。')}
  finally{if(shortcutJob===job){shortcutJob=null;button.disabled=false}}
  return;
 }
 const path=installLink(selected.id);if(!path)return;
 const publicId=publicSoftware(selected,autoEntries);if(publicId)analytics.record('install_request',publicId);
 const url=new URL(path,document.baseURI);
 // Modern browsers can install the selected app directly; older ones use its own install page.
 if(typeof navigator.install==='function'){
  const manifest=new URL('manifest.webmanifest',url);
  try{await navigator.install({manifest:manifest.href,manifestId:new URL(url.pathname,url.origin).href});shortcutDialog.close();return}
  catch(e){if(e?.name==='AbortError')return}
 }
 shortcutDialog.close();location.assign(url.href);
};
function selectedShareURL(){
 if(shortcutSelection?.origin==='manual')return null;
 const path=shareLink(shortcutSelection?.id);
 return path&&shortcutGames.has(shortcutSelection.id)?new URL(path,document.baseURI).href:null;
}
async function copyShortcutURL(){
 const url=selectedShareURL();if(!url)return;
 try{
  await navigator.clipboard.writeText(url);
  $('shortcut-share-status').textContent=t('URLをコピーしました。');
 }catch{
  const input=$('shortcut-url');input.value=url;input.hidden=false;input.focus();input.select();
  $('shortcut-share-status').textContent=t('選択したURLをコピーしてください。');
 }
}
$('shortcut-copy').onclick=copyShortcutURL;
$('shortcut-share').onclick=async()=>{
 const url=selectedShareURL();if(!url)return;
 if(typeof navigator.share==='function'){
  try{await navigator.share({title:shortcutSelection.title,url});shortcutDialog.close();return}
  catch(e){if(e?.name==='AbortError')return}
 }
 await copyShortcutURL();
};
const cardSettings=$('card-settings-dialog');let cardSettingsId=null,cardSettingsProfile=null;
function editCardProfile(row){
 if(playing||launching||fileBusy||cardSettings.open)return;
 cardSettingsId=row.id;cardSettingsProfile=loadProfile(row.id);
 $('card-settings-title').textContent=row.title;
 $('card-settings-status').textContent='';
 setCardProfileFields(cardSettingsProfile);
 cardSettings.showModal();
}
function setCardProfileFields(value){
 $('card-controls').value=value.controls;
 $('card-orientation').value=value.orientation;
 $('card-screen-mouse').checked=value.screenMouse||value.controls==='mouse';
 $('card-screen-mouse').disabled=value.controls==='mouse';
}
$('card-controls').onchange=()=>{const mouse=$('card-controls').value==='mouse';$('card-screen-mouse').disabled=mouse;if(mouse)$('card-screen-mouse').checked=true;else $('card-screen-mouse').checked=cardSettingsProfile.screenMouse};
$('card-profile-defaults').onclick=()=>{
 const defaults=gameDefaults(cardSettingsId);cardSettingsProfile={...cardSettingsProfile,controls:defaults.controls,orientation:defaults.orientation,screenMouse:defaults.screenMouse};setCardProfileFields(cardSettingsProfile);
};
$('card-settings-cancel').onclick=()=>cardSettings.close();
$('card-settings-save').onclick=()=>{
 if(!cardSettingsId||!cardSettingsProfile)return;
 const next=normalizeProfile({...cardSettingsProfile,controls:$('card-controls').value,orientation:$('card-orientation').value,screenMouse:$('card-controls').value==='mouse'?cardSettingsProfile.screenMouse:$('card-screen-mouse').checked},gameDefaults(cardSettingsId));
 if(writeProfile(cardSettingsId,next))cardSettings.close();
 else $('card-settings-status').textContent=t('設定を端末に保存できません。現在のページ内でのみ有効です。');
};
const autoAttempted=new Set(),autoPending=new Map();
async function addAuto(item){
 const d=await getDB();
 const stored=await new Promise((resolve,reject)=>{
  const t=d.transaction('files','readwrite'),store=t.objectStore('files'),q=store.get(item.id);let result;
  const timer=setTimeout(()=>{try{t.abort()}catch{}reject(Error('端末保存の応答がありません'))},6000);
  q.onsuccess=()=>{result=q.result||items.get(item.id)||item;if(!q.result&&!items.has(item.id))store.add(item)};
  t.oncomplete=()=>{clearTimeout(timer);resolve(result)};t.onerror=t.onabort=()=>{clearTimeout(timer);reject(t.error||Error('端末保存に失敗しました'))};
 });
 if(!items.has(item.id))items.set(item.id,stored);
 return items.get(item.id);
}
// The background installer and Play button share an in-flight promise for each title.
async function ensureAutoItem(entry){
 if(items.has(entry.id))return items.get(entry.id);
 if(autoPending.has(entry.id))return autoPending.get(entry.id);
 const task=(async()=>{
  const bytes=await fetchAutoFile(entry);
  if(items.has(entry.id))return items.get(entry.id);
  const file=new File([bytes],entry.path.split('/').pop());
  const parsed=await parseFile(file,false,entry.id,entry.type==='archive'?entry.command:null);
  if(entry.type==='archive'&&!parsed.archive)throw Error('書庫内にDOS実行ファイルがありません');
  const item={...parsed,id:entry.id,title:entry.title,autoInstalled:true,sourceHash:entry.sha256,...(entry.type==='archive'?{originalArchive:bytes,originalName:file.name}:{})};
  if(!storageUsable){items.set(item.id,item);return item}
  try{return await addAuto(item)}catch{disableStorage();items.set(item.id,item);return item}
 })();
 autoPending.set(entry.id,task);
 try{return await task}finally{autoPending.delete(entry.id)}
}
async function runAutoLibrary(){
 if(!storageUsable||!autoEntries||autoRunning||playing||fileBusy||launching)return;
 autoRunning=true;
 try{
  for(const entry of autoEntries){
   if(entry.type==='builtin')continue;
   if(!storageUsable||playing||fileBusy||launching)break;
   if(items.has(entry.id)||autoAttempted.has(entry.id))continue;
   autoAttempted.add(entry.id);
   try{await ensureAutoItem(entry)}catch{/* Play can retry a failed background download. */}
  }
 }finally{autoRunning=false;renderCatalog();if($('registration-dialog').open)renderRegistrationEditor()}
}
function renderCatalog(){
 const records=playableCatalog(items,autoEntries);
 for(const group of ['bio','games','utility','os']){
  const list=$('catalog-'+group);list.replaceChildren();
  const rows=records.filter(r=>r.group===group);
  $('group-'+group).hidden=!rows.length;
  for(const row of rows){
   const card=document.createElement('article');card.className='card origin-'+row.origin;card.id=row.id;
   const local=getLocalThumb(row.id);
   const standard=defaultThumbs.has(row.id)?'./thumbnails/'+row.id+'.png?v=0.1.88':'';
   const thumb=local||standard;
   if(thumb){
    const imagePlay=document.createElement('button');imagePlay.type='button';imagePlay.className='catalog-thumb-play';imagePlay.setAttribute('aria-label',t('{0}を遊ぶ',row.title));
    const img=document.createElement('img');img.className='catalog-thumb';img.src=thumb;img.alt=t('{0}の起動画面',row.title);img.loading='lazy';img.draggable=false;
    img.onerror=()=>{if(img.getAttribute('src')===standard){defaultThumbs.delete(row.id);imagePlay.remove()}else if(standard)img.src=standard;else imagePlay.remove()};
    imagePlay.append(img);card.append(imagePlay);
    if(canShortcut(row,shortcutGames))bindShortcutPress(imagePlay,(anchor,point)=>showShortcutMenu(row,anchor,point),{playButton:true});
    imagePlay.onclick=()=>playCatalogTitle(row);
   }
   const title=document.createElement('h3');title.textContent=row.title;
   const engine=platformFor(row.id,items.get(row.id),autoEntries?.find(e=>e.id===row.id));
   const mark=platformMark(engine);
   title.prepend(mark,' ');
   card.append(title);if(canShortcut(row,shortcutGames)){title.setAttribute('aria-label',mark.title+' '+t('{0}のショートカットメニュー',row.title));bindShortcutPress(title,(anchor,point)=>showShortcutMenu(row,anchor,point))}
   const origin=document.createElement('span');origin.className='origin-label';origin.textContent=t(row.origin==='manual'?'手動登録':'標準搭載');card.append(origin);
   if(row.description){const p=document.createElement('p');p.textContent=describe(row.description);card.append(p)}
   const button=document.createElement('button');button.className='primary play-button';button.textContent=t('遊ぶ');button.setAttribute('aria-label',t('{0}を遊ぶ',row.title));if(canShortcut(row,shortcutGames))bindShortcutPress(button,(anchor,point)=>showShortcutMenu(row,anchor,point),{playButton:true});button.onclick=()=>playCatalogTitle(row);
   const actions=document.createElement('div');actions.className='card-actions';actions.append(button);
   const gear=document.createElement('button');gear.type='button';gear.className='card-settings';gear.textContent='⚙';gear.setAttribute('aria-label',t('{0}の操作設定',row.title));gear.title=t('操作設定');gear.onclick=()=>editCardProfile(row);actions.append(gear);card.append(actions);list.append(card);
  }
 }
}
function renderRegistrationEditor(){
 const list=$('registration-list');list.replaceChildren();
 const rows=playableCatalog(items,autoEntries).filter(r=>r.origin==='manual');
 $('registration-empty').hidden=rows.length>0;
 for(const row of rows){
  const entry=autoEntries?.find(e=>e.id===row.id),standard=!!entry;
  const line=document.createElement('div');line.className='registration-row';
  const info=document.createElement('div');const name=document.createElement('strong');name.textContent=row.title;info.append(name);
  if(standard){const hint=document.createElement('span');hint.className='note';hint.textContent=t('標準版あり');info.append(hint)}
  const button=document.createElement('button');button.type='button';button.textContent=t(standard?'標準版に切替':'登録解除');button.className='registration-remove';
  button.disabled=fileBusy;button.onclick=()=>removeRegistration(row,standard);line.append(info,button);list.append(line);
 }
}
async function removeRegistration(row,standard){
 if(fileBusy||launching||playing||items.get(row.id)?.autoInstalled===true)return;
 const message=t('{0} の手動登録を解除しますか？\nこのソフトの仮想ディスク内のセーブ・ハイスコア・作図データも削除されます。',row.title)+(standard?'\n'+t('標準版は引き続き利用できます。'):'');
 if(!confirm(message))return;
 fileBusy=true;$('open').disabled=true;renderRegistrationEditor();
 try{
  const removed=await removeManualRegistration(items,row.id,id=>dbOp('readwrite','delete',id));
  if(removed){localThumbs.delete(row.id);try{localStorage.removeItem(thumbKey(row.id))}catch{}autoAttempted.delete(row.id);$('registration-status').textContent=t('{0} の手動登録を解除しました。',row.title);renderCatalog()}
 }catch{$('registration-status').textContent=t('登録解除に失敗しました。保存データは変更していません。')}
 finally{fileBusy=false;$('open').disabled=false;renderRegistrationEditor();runAutoLibrary()}
}
$('edit-library').onclick=()=>{if(playing||launching||fileBusy)return;$('registration-status').textContent='';renderRegistrationEditor();$('registration-dialog').showModal()};
$('registration-close').onclick=()=>$('registration-dialog').close();
function playCatalogTitle(row){
 if(playing||launching||fileBusy)return;
 const publicId=publicSoftware(row,autoEntries);if(publicId)analytics.record('software_launch',publicId);
 const item=items.get(row.id);if(item)return launch(item);
 const entry=autoEntries?.find(e=>e.id===row.id);
 if(entry?.type==='builtin')return loadBundled(row.id,entry.title);
 if(entry)return launch({id:entry.id,title:entry.title},entry);
}
async function save(item){
 // Even a re-import of a known archive must not replace a saved disk.
 if(items.has(item.id))return items.get(item.id);
 try{return await addAuto(item)}catch{disableStorage();items.set(item.id,item);return item}
}
async function refresh(){
 if(storageUsable)try{const all=await withDeadline(dbOp('readonly','getAll'),4500);for(const i of all)if(!items.has(i.id))items.set(i.id,i)}catch{disableStorage()}
 boot=items.get('boot')||null;renderCatalog();
}
async function updateCatalog(timeout){
 const doc=await jsonWithDeadline('./auto-library.json?v=0.1.88',timeout);
 autoEntries=validateAutoManifest(doc);
 rememberAutoManifest(autoEntries);
}
function retryCatalog(warning){
 // Do not delay startup or replace a newer player/import message.
 let pending=false;
 async function retry(){
  if(pending||!navigator.onLine)return;
  pending=true;
  try{await updateCatalog(15000)}catch{pending=false;return}
  clearTimeout(timer);
  window.removeEventListener('online',retry);
  if($('global-status').textContent===warning)status('');
  renderCatalog();
  if($('registration-dialog').open)renderRegistrationEditor();
  runAutoLibrary();
 }
 const timer=setTimeout(retry,2000);
 window.addEventListener('online',retry);
}
async function initAutoLibrary({autoStart=true}={}){
 let listError=false;
 await Promise.all([
  updateCatalog().catch(()=>{listError=true}),
  (async()=>{try{defaultThumbs=validateThumbManifest(await jsonWithDeadline('./thumbnails.json?v=0.1.88'))}catch{}})(),
  (async()=>{try{const ids=await jsonWithDeadline('./shortcut-games.json?v=0.1.88');if(Array.isArray(ids))shortcutGames=new Set(ids.filter(shortcutId))}catch{}})()
 ]);
 renderCatalog();$('edit-library').disabled=false;if($('registration-dialog').open)renderRegistrationEditor();
 if(listError){
  status(t(autoEntries===null?'標準搭載ソフトの一覧を取得できませんでした。端末に保存済みのソフトを表示しています。':'最新の一覧を取得できませんでした。最後に取得した一覧を表示しています。')+(!storageUsable?' '+t('端末保存も利用できません。'):''));
  retryCatalog($('global-status').textContent);
 }
 if(autoStart)runAutoLibrary();
}
$('open').onclick=()=>{if(fileBusy||launching||playing)return;const f=$('register-file');f.value='';f.click()};
$('register-file').onchange=e=>{const files=Array.from(e.target.files);e.target.value='';if(files.length&&$('registration-dialog').open)$('registration-dialog').close();importGames(files)};
async function importGames(files){
 if(!files.length||fileBusy||launching||playing)return;
 fileBusy=true;$('open').disabled=true;
 const errors=[],saved=[];
 try{
  validateFiles(files);
  for(const [i,f] of files.entries()){
   try{
    const platform=$('import-platform').value;
    const id=platform==='apple2'?crypto.randomUUID():pcatArchive(f.name)?recognize(f.name)||crypto.randomUUID():platform==='pcat'?crypto.randomUUID():recognize(f.name)||crypto.randomUUID();
    status((i+1)+' / '+files.length+' '+t('{0} を準備中…',f.name));
    if(items.has(id)){saved.push(await restoreManualRegistration(items,id,autoEntries,record=>dbOp('readwrite','put',record)));continue}
    const parsed=await parseFile(f,false,id,null,undefined,platform);
    const item={...parsed,id,title:names[id]||f.name.replace(/\.[^.]+$/,'')+(parsed.engine==='pcat'?'（PC/AT）':''),autoInstalled:false};
    saved.push(await save(item));
   }catch(e){errors.push(f.name+': '+msg(e.message))}
  }
  await refresh();
  status(errors.join('\n'));
 }catch(e){status(e.message)}
 finally{fileBusy=false;$('open').disabled=false;}
 if(files.length===1&&saved.length===1)await launch(saved[0]);
 else runAutoLibrary();
}
window.addEventListener('dragover',e=>{if(!playing&&e.dataTransfer?.types?.includes('Files'))e.preventDefault()});
window.addEventListener('drop',e=>{if(!playing&&e.dataTransfer?.files.length){e.preventDefault();if(!$('archive-dialog').open){if($('registration-dialog').open)$('registration-dialog').close();importGames(Array.from(e.dataTransfer.files))}}});
let launching=false;
async function loadBundled(id,title){
 if(launching||fileBusy||playing)return;
 const app=bundled[id];if(!app)return;fileBusy=true;
 const token=++epoch;download=new AbortController();const signal=download.signal;
 showPlayer(title||app.title,false,id);$('reset').disabled=true;status('起動ファイルを読み込んでいます…',true);
 try{
  const response=await fetch('./bundled/'+app.disk,{signal});if(!response.ok)throw Error('起動データがありません');
  let bytes=new Uint8Array(await response.arrayBuffer());if(bytes.length!==1261568)throw Error('起動データのサイズが正しくありません');
  if(id==='freedos'){status('実用ソフトを準備しています…',true);bytes=await assembleWorkstation(bytes,async path=>{const r=await fetch('./'+path,{signal});if(!r.ok)throw Error(t('{0} を読み込めません',path));return new Uint8Array(await r.arrayBuffer())})}
  let dataDisk;if(app.data){const resp=await fetch('./bundled/'+app.data,{signal});if(!resp.ok)throw Error('ゲームデータがありません');const data=new Uint8Array(await resp.arrayBuffer());dataDisk=makeFat12([{name:'MICROEF.BAS',data}])}
  if(token!==epoch)return;
  let item={...app,id,bytes,filename:app.disk,kind:'fdd',dataDisk};
  if(id==='freedos'){item.dataDisk=makeFat12([]);item=await prepareFolder(item)}
  if(token!==epoch)return;
  $('reset').disabled=false;startWorker(item);
 }catch(e){if(token===epoch)status('起動できません: '+e.message,true)}finally{if(token===epoch){fileBusy=false;download=null}}
}
async function launch(item,entry=null){
 if(launching||playing)return;launching=true;const token=++epoch;
 try{
  showPlayer(item.title,false,item.id);
  if(entry){
   $('reset').disabled=true;status('ゲームを準備しています…',true);
   item=await ensureAutoItem(entry);
   if(token!==epoch)return;
  }
  if(item.archive&&item.engine!=='pcat'&&!boot&&!builtinBoot){
   $('reset').disabled=true;status('起動しています…',true);
   download=new AbortController();
   const response=await fetch('./bundled/freedos.hdm',{signal:download.signal});if(!response.ok)throw Error('内蔵FreeDOSを取得できません');
   const bytes=new Uint8Array(await response.arrayBuffer());
   if(bytes.length!==TWO_HD)throw Error('内蔵FreeDOSのサイズが正しくありません');
   if(token!==epoch)return;
   builtinBoot={id:'builtin-freedos',title:'FreeDOS(98)',filename:'freedos.hdm',bytes,kind:'fdd'};
  }
  if(token!==epoch)return;
  item=await prepareFolder(item);if(token!==epoch)return;
  $('reset').disabled=false;startWorker(item);status('')
 }catch(e){
  if(token===epoch)status(t('起動できません: {0}。一覧に戻って再度お試しください。',msg(e.message)),true)
 }finally{if(token===epoch){launching=false;download=null}}
}
// Browser installation is handled by the browser, not an extra library action.
try{if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js?v=0.1.88',{type:'module',updateViaCache:'none'}).catch(()=>{})}catch{}
const startupURL=new URL(location.href);
const startupGame=!startupURL.searchParams.has('shared')&&!startupURL.searchParams.has('shareError')?(shortcutId(document.body.dataset.game)?document.body.dataset.game:directGame(startupURL.href)):null;
if(startupGame)$('catalog-groups').hidden=true;
refresh().then(async()=>{
 $('open').disabled=false;
 const url=new URL(location.href),token=url.searchParams.get('shared'),err=url.searchParams.get('shareError');
 const game=startupGame;
 if(token||err){
  url.searchParams.delete('shared');url.searchParams.delete('shareError');history.replaceState(null,'',url);
  if(err)status('共有ファイルを読み込めませんでした。');
  else try{const files=await takeSharedFiles(token);if(!files.length)throw Error('共有ファイルが見つかりません');await importGames(files)}
  catch(e){status(e.message)}
 }
 await initAutoLibrary({autoStart:!game});
 $('catalog-loading').hidden=true;$('catalog-groups').hidden=false;
 if(game){
  const row=playableCatalog(items,autoEntries).find(r=>r.id===game&&(!document.body.dataset.localGame||r.origin==='manual'));
  if(row)playCatalogTitle(row);
  else{status('指定されたソフトがありません。ライブラリから選んでください。');runAutoLibrary()}
 }
}).catch(()=>{
 $('catalog-loading').hidden=true;$('catalog-groups').hidden=false;$('edit-library').disabled=false;$('open').disabled=false;
 status('起動処理に失敗しました。ページを再読み込みしてください。');
});
