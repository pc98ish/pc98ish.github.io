// Local routes were introduced in 0.1.73; maskable icons in 0.1.74.
// Permit every compatible active worker, not just this page's exact release.
export function supportsLocalShortcut(worker){
 if(!worker||worker.state!=='activated')return false;
 try{
  const u=new URL(worker.scriptURL),v=u.searchParams.get('v')?.match(/^(\d+)\.(\d+)\.(\d+)$/);
  return u.pathname.endsWith('/sw.js')&&!!v&&(Number(v[1])>0||Number(v[2])>1||(Number(v[2])===1&&Number(v[3])>=74));
 }catch{return false}
}
const abortError=()=>new DOMException('Aborted','AbortError');
function checkAbort(signal){if(signal?.aborted)throw abortError()}
function pause(ms,signal){
 checkAbort(signal);
 return new Promise((resolve,reject)=>{
  const done=()=>{clearTimeout(timer);signal?.removeEventListener('abort',abort);resolve()};
  const abort=()=>{clearTimeout(timer);signal?.removeEventListener('abort',abort);reject(abortError())};
  const timer=setTimeout(done,ms);signal?.addEventListener('abort',abort,{once:true});
 });
}
async function bounded(task,ms,signal){
 checkAbort(signal);
 let timer,abort;
 const result=Promise.resolve().then(task);
 try{return await Promise.race([result,new Promise((_,reject)=>{
  timer=setTimeout(()=>reject(Error('Shortcut operation timed out')),ms);
  abort=()=>reject(abortError());signal?.addEventListener('abort',abort,{once:true});
 })])}finally{clearTimeout(timer);signal?.removeEventListener('abort',abort)}
}
export function validLocalManifest(manifest,id){
 return manifest?.id==='/local-launch/'+id+'/'&&manifest.start_url==='./play.html'&&manifest.scope==='./'&&
  Array.isArray(manifest.icons)&&[192,512].every(n=>manifest.icons.some(i=>i.sizes===n+'x'+n&&i.purpose?.split(' ').includes('maskable')));
}
// Registration/update is best effort: an already active compatible worker
// must work even when offline or while a newer release precaches.
export async function waitForLocalShortcut({container,workerURL,installURL,id,signal,
 onState=()=>{},fetcher=fetch,timeout=120000,now=Date.now,sleep=pause}){
 const started=now();let nextRegister=-Infinity,registrationPending=false,lastState='';
 const state=phase=>{const seconds=Math.floor((now()-started)/1000),key=phase+':'+seconds;if(key!==lastState){lastState=key;onState(phase,seconds)}};
 while(now()-started<timeout){
  checkAbort(signal);
  let registration;
  try{registration=await bounded(()=>container.getRegistration(installURL.href),2500,signal)}catch(e){checkAbort(signal)}
  const active=registration?.active;
  if(supportsLocalShortcut(active)&&installURL.href.startsWith(registration.scope)){
   state('manifest');
   const controller=container.controller;
   // A force reload may leave this document uncontrolled, or the controller
   // may still be the old worker. A fresh navigation uses the active worker.
   if(!controller||controller.scriptURL!==active.scriptURL)return installURL;
   try{
    const probe=new AbortController();
    let timer=setTimeout(()=>probe.abort(),3500);
    try{
     const manifest=await bounded(async()=>{
      const r=await fetcher(new URL('manifest.webmanifest',installURL),{cache:'no-store',signal:probe.signal});
      if(!r.ok)throw Error('Manifest unavailable');
      return r.json();
     },4000,signal);
     if(validLocalManifest(manifest,id))return installURL;
    }finally{clearTimeout(timer);probe.abort()}
   }catch(e){checkAbort(signal)}
  }
  state(supportsLocalShortcut(active)?'retry':registration?.installing||registration?.waiting?'updating':'registering');
  if(now()>=nextRegister&&!registrationPending&&!registration?.installing&&!registration?.waiting){
   nextRegister=now()+8000;registrationPending=true;
   // Do not wait for register() to finish before checking active workers.
   Promise.resolve().then(()=>container.register(workerURL,{type:'module',updateViaCache:'none'}))
    .catch(()=>{}).finally(()=>{registrationPending=false});
  }
  await sleep(700,signal);
 }
 checkAbort(signal);
 throw Error('Shortcut worker not ready');
}
