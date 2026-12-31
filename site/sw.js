import {localRoute,serveLocalShortcut} from './local-shortcut.js?v=0.1.81';
import {t} from './i18n.js?v=0.1.81';
import {storeSharedFiles} from './share-inbox.js?v=0.1.81';
const VERSION='0.1.81',CACHE='pc98ish-offline-'+VERSION,scope=self.registration.scope;
self.addEventListener('install',e=>e.waitUntil((async()=>{
 // Cache the release's engine and DOS disk so already registered games can start offline.
 // A cache failure must not disable the existing Android file share target.
 try{
  const response=await fetch(new URL('offline-assets.json',scope),{cache:'reload'});
  if(!response.ok)throw Error('Asset list unavailable');
  const files=await response.json();
  if(!Array.isArray(files)||files.some(p=>typeof p!=='string'||! /^[A-Za-z0-9_./-]+$/.test(p)||p.includes('..')||p.startsWith('/')))throw Error('Invalid offline list');
  const cache=await caches.open(CACHE);
  await cache.addAll(files.map(path=>new Request(new URL(path,scope),{cache:'reload'})));
 }catch{}
 await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 try{const cache=await caches.open(CACHE);
 if(await cache.match(new URL('index.html',scope)))for(const name of await caches.keys())if(name.startsWith('pc98ish-offline-')&&name!==CACHE)await caches.delete(name)}catch{}
 await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
 if(e.request.method==='POST'&&e.request.url===new URL('share-target/',scope).href){
  e.respondWith((async()=>{
   try{const form=await e.request.formData(),files=form.getAll('games');const token=await storeSharedFiles(files);return Response.redirect(new URL('?shared='+token,scope),303)}
   catch{return Response.redirect(new URL('?shareError=1',scope),303)}
  })());return;
 }
 if(e.request.method!=='GET'||!e.request.url.startsWith(scope))return;
 const url=new URL(e.request.url);
 const local=localRoute(url,scope);
 if(local){
  e.respondWith(serveLocalShortcut(local,scope,VERSION,name=>caches.open(name),async()=>{
   // Use the current release shell; never keep old player HTML in the private cache.
   const cache=await caches.open(CACHE),cached=await cache.match(new URL('index.html',scope));
   if(cached)return cached.text();
   const r=await fetch(new URL('index.html',scope),{cache:'no-store'});if(!r.ok)throw Error('Player unavailable');return r.text();
  }).catch(()=>new Response('Local shortcut unavailable',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}})));
  return;
 }
 if(e.request.mode==='navigate'){
  e.respondWith((async()=>{
   try{return await fetch(e.request,{cache:'no-store'})}catch{
    try{const cache=await caches.open(CACHE);url.search='';const path=url.pathname.endsWith('/')?new URL(url.href+'index.html'):url;const page=await cache.match(path)||await cache.match(new URL('index.html',scope));if(page)return page}catch{}
    return new Response(t('オフラインのため起動できません。最初のアクセスは通信が必要です。'),{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
   }
  })());return;
 }
 // An earlier worker must not return its old app.js to a newer release.
 if(url.search&&url.search!=='?v='+VERSION)return;
 // These lists may be edited independently of a player release. Revalidate online,
 // keep the last working list available when offline.
 const freshList=['auto-library.json','thumbnails.json','shortcut-games.json','bundled/boot-status.json'].some(p=>url.pathname===new URL(p,scope).pathname);
 if(freshList){
  e.respondWith((async()=>{
   url.search='';
   try{
    const response=await fetch(e.request,{cache:'no-store'});
    if(response.ok){try{const cache=await caches.open(CACHE);await cache.put(url.href,response.clone())}catch{}return response}
   }catch{}
   try{const cache=await caches.open(CACHE),cached=await cache.match(url.href);if(cached)return cached}catch{}
   return new Response('Library list unavailable',{status:503});
  })());return;
 }
 e.respondWith((async()=>{
  try{const cache=await caches.open(CACHE);url.search='';const cached=await cache.match(url.href);if(cached)return cached}catch{}
  return fetch(e.request);
 })());
});

