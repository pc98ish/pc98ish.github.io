import {storeSharedFiles} from './share-inbox.js';
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='POST'||e.request.url!==new URL('share-target/',self.registration.scope).href)return;
 e.respondWith((async()=>{
  try{const form=await e.request.formData(),files=form.getAll('games');const token=await storeSharedFiles(files);return Response.redirect(new URL('?shared='+token,self.registration.scope),303)}
  catch{return Response.redirect(new URL('?shareError=1',self.registration.scope),303)}
 })());
});
