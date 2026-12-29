// Dedicated classic Worker: the DOSBox engine never executes on the UI thread.
// js-dos expects a window-like global for its browser WASM module loader.
self.window=self;
const post=self.postMessage.bind(self);
self.postMessage=(message,transfer)=>typeof transfer==='string'||message?.name==='ws-sync-sleep'||message?.name==='wc-sync-sleep'
 ?setTimeout(()=>self.dispatchEvent(new MessageEvent('message',{data:message})),0)
 :post(message,transfer||[]);
let thumbnailHelper=null,wantThumb=false,thumbAfter=0;
let ci=null,ready=false,screenReady=true,audioEnabled=false,visible=true,mouseMask=0,queue=Promise.resolve(),generation=0,helper=null;
const held=new Set(),presses=new Set();
const send=(type,extra={})=>post({type,...extra});
const delay=ms=>new Promise(r=>setTimeout(r,ms));
function release(){generation++;for(const k of new Set([...held,...presses]))ci?.sendKeyEvent(k,false);held.clear();presses.clear();setMouse(0)}
function setMouse(mask){for(const [bit,button] of [[1,0],[2,1]])if((mask&bit)!==(mouseMask&bit))ci?.sendMouseButton(button,!!(mask&bit));mouseMask=mask}
function frame(rgb,rgba){
 if(!screenReady||!visible||!ci)return;
 const width=ci.width(),height=ci.height(),input=rgb??rgba;
 if(!input||width<1||height<1||width*height>4000000)return;
 const stride=rgb?3:4;if(input.length!==width*height*stride)return;
 const out=new Uint8ClampedArray(width*height*4);
 for(let i=0,j=0;i<out.length;i+=4,j+=stride){out[i]=input[j];out[i+1]=input[j+1];out[i+2]=input[j+2];out[i+3]=255}
 if(wantThumb&&thumbnailHelper&&Date.now()>=thumbAfter){
  thumbAfter=Date.now()+1000;const rgba=thumbnailHelper.thumbnailPixels({width,height,rgba:out});
  if(rgba&&thumbnailHelper.thumbnailScore(rgba)>0){wantThumb=false;post({type:'thumbnail',rgba},[rgba.buffer])}
 }
 screenReady=false;post({type:'screen',width,height,rgba:out},[out.buffer]);
}
async function tap(key,shift=false,ctrl=false){
 if(!ci||key==null||!visible)return;
 const modifiers=[...(shift?[340]:[]),...(ctrl?[341]:[])].filter(k=>!held.has(k));
 for(const k of modifiers){presses.add(k);ci.sendKeyEvent(k,true)}
 if(!held.has(key)){presses.add(key);ci.sendKeyEvent(key,true);await delay(45);ci.sendKeyEvent(key,false);presses.delete(key)}
 for(const k of modifiers){ci.sendKeyEvent(k,false);presses.delete(k)}await delay(20);
}
async function init(m){
 helper=await import('./pcat-support.js?v=0.1.65');
 wantThumb=m.item.wantThumb===true;thumbnailHelper=await import('./thumbnail.js');thumbAfter=Date.now()+6000;
 importScripts('./deps/dosbox/emulators.js');
 self.emulators.pathPrefix=new URL('./deps/dosbox/',self.location.href).href;
 ci=await self.emulators.dosboxDirect(await helper.withPcatSound(m.item.bytes));
 audioEnabled=m.audioEnabled===true;ready=true;
 ci.events().onFrame(frame);
 ci.events().onSoundPush(samples=>{
  if(!audioEnabled||!visible||!samples?.length)return;
  const pcm=new Int16Array(samples.length*2);for(let i=0;i<samples.length;i++){const v=Math.max(-32768,Math.min(32767,Math.round(samples[i]*32767)));pcm[i*2]=pcm[i*2+1]=v}
  post({type:'audio',samples:pcm,sampleRate:ci.soundFrequency()},[pcm.buffer]);
 });
 ci.events().onExit(()=>send('status',{message:'DOSBoxを終了しました。'}));
 setInterval(()=>{if(ready)send('heartbeat')},2000);
 send('ready');send('status',{message:'PC/AT（DOSBox）で起動しました。'});
}
self.addEventListener('message',async({data:m})=>{
 if(!m||!m.type)return;
 try{
 if(m.type==='init'){await init(m);return}
 if(!ci||!ready)return;
 if(m.type==='screenAck')screenReady=true;
 else if(m.type==='key'){const k=helper.pcatKey(m.key);if(k!==null){if(m.on&&!held.has(k)){held.add(k);ci.sendKeyEvent(k,true)}else if(!m.on&&held.delete(k))ci.sendKeyEvent(k,false)}}
 else if(m.type==='tap'){const s=m.char?helper.pcatChar(m.char):{key:helper.pcatKey(m.code)};if(s){const g=generation;queue=queue.then(()=>{if(g===generation)return tap(s.key,s.shift&&!m.ctrl,m.ctrl===true)})}}
 else if(m.type==='text'){const strokes=[...String(m.text).slice(0,256)].map(helper.pcatChar).filter(Boolean);const g=generation;queue=queue.then(async()=>{for(const s of strokes){if(g!==generation)break;await tap(s.key,s.shift)}})}
 else if(m.type==='release')release();
 else if(m.type==='audio'){audioEnabled=!!m.enabled}
 else if(m.type==='visible'){visible=!!m.visible;if(!visible){release();ci.pause()}else{screenReady=true;ci.resume()}}
 else if(m.type==='mouseMove')ci.sendMouseRelativeMotion(m.dx,m.dy);
 else if(m.type==='mouseButtons')setMouse(Number(m.buttons)&3);
 else if(m.type==='mouseTap'){let bit=Number(m.button)&3;setMouse(mouseMask|bit);setTimeout(()=>setMouse(mouseMask&~bit),75)}
 else if(m.type==='saveDisk'){
  try{const bytes=await ci.persist(false);if(!(bytes instanceof Uint8Array)||!bytes.length)throw Error('保存データがありません');post({type:'disk-saved',bytes},[bytes.buffer])}
  catch(e){send('disk-save-error',{message:e.message})}
 }
 }catch(e){send('error',{message:e?.message||String(e)})}
});
