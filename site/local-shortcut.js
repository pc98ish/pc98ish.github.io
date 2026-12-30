// Local-only PWA shortcuts. Cache Storage holds only a title and icon images;
// the original registration and virtual disk remain in the existing IndexedDB.
import {withDeadline} from './startup.js?v=0.1.79';
import {shortcutId,shortcutManifest,launcherHTML,playerHTML} from './shortcut-core.js?v=0.1.79';
export const LOCAL_SHORTCUT_CACHE='pc98ish-local-shortcuts-v1';
export const localShortcutPath=id=>shortcutId(id)?'local-launch/'+id+'/':null;
export const localInstallLink=id=>localShortcutPath(id)?'./'+localShortcutPath(id)+'?install=1':null;
export function canShortcut(row,standardIds){
 return shortcutId(row?.id)&&(row.origin==='manual'||standardIds.has(row.id));
}
export function localRoute(url,scope){
 if(!url.href.startsWith(scope))return null;
 const relative=url.pathname.slice(new URL(scope).pathname.length);
 const match=/^local-launch\/([^/]+)\/(|index\.html|play\.html|manifest\.webmanifest|icon-(?:maskable-)?(?:192|512)\.png)$/.exec(relative);
 return match&&shortcutId(match[1])?{id:match[1],file:match[2]||'index.html'}:null;
}
const commonIcons=[192,512].flatMap(n=>[
 {src:'../../icon-compact-v6-'+n+'.png',sizes:n+'x'+n,type:'image/png',purpose:'any'},
 {src:'../../icon-compact-maskable-v6-'+n+'.png',sizes:n+'x'+n,type:'image/png',purpose:'maskable'}
]);
export function localManifest(id,title,custom){
 // Android adds a large white inset to ordinary legacy icons. Offer a full-
 // bleed maskable image at each size, just as the standard game shortcuts do.
 const icons=custom?[192,512].flatMap(n=>[
  {src:'icon-'+n+'.png',sizes:n+'x'+n,type:'image/png',purpose:'any'},
  {src:'icon-maskable-'+n+'.png',sizes:n+'x'+n,type:'image/png',purpose:'maskable'}
 ]):commonIcons;
 return {...shortcutManifest(id,title,icons),id:'/local-launch/'+id+'/'};
}
function metaURL(root,id){return new URL(localShortcutPath(id)+'metadata.json',root).href}
const validMeta=m=>m&&typeof m.title==='string'&&m.title.trim()&&m.title.length<=300&&typeof m.custom==='boolean';
const response=(body,type,status=200)=>new Response(body,{status,headers:{'Content-Type':type,'Cache-Control':'no-store'}});
export async function serveLocalShortcut({id,file},scope,version,openCache,loadIndex){
 const cache=await openCache(LOCAL_SHORTCUT_CACHE);
 let meta;try{meta=await (await cache.match(metaURL(scope,id)))?.json()}catch{}
 if(!validMeta(meta)){
  // Nothing from the local registration is published. A clean browser gets
  // only a generic link back to the library, not a private name or file.
  return response('<!doctype html><meta charset="utf-8"><title>PC98ish</title><p>Local shortcut not found. Open PC98ish on the device where it was registered.</p><a href="../../">PC98ish</a>','text/html; charset=utf-8',404);
 }
 const manifest=localManifest(id,meta.title,meta.custom);
 if(file==='manifest.webmanifest')return response(JSON.stringify(manifest),'application/manifest+json; charset=utf-8');
 if(file.startsWith('icon-')){
  // Both variants use the same opaque, edge-to-edge image. Aliasing keeps
  // pre-0.1.74 cached thumbnails valid without regenerating or deleting data.
  const storedFile=file.replace('icon-maskable-','icon-');
  const icon=await cache.match(new URL(localShortcutPath(id)+storedFile,scope).href);
  return icon||response('Icon not found','text/plain; charset=utf-8',404);
 }
 const icon=manifest.icons.find(i=>i.sizes==='192x192'&&i.purpose==='any').src;
 if(file==='play.html'){
  const base=await loadIndex();
  return response(playerHTML(base,id,meta.title,icon,version,true),'text/html; charset=utf-8');
 }
 return response(launcherHTML(id,meta.title,icon,version,true),'text/html; charset=utf-8');
}
async function thumbnailIcons(src){
 if(!src)return null;
 try{
  const img=new Image();img.src=src;await withDeadline(img.decode(),5000);
  const side=Math.min(img.naturalWidth,img.naturalHeight);
  if(!side)return null;
  return await Promise.all([192,512].map(async size=>{
   const c=document.createElement('canvas');c.width=c.height=size;
   const ctx=c.getContext('2d',{alpha:false});ctx.fillStyle='#000';ctx.fillRect(0,0,size,size);ctx.imageSmoothingEnabled=false;
   ctx.drawImage(img,(img.naturalWidth-side)/2,(img.naturalHeight-side)/2,side,side,0,0,size,size);
   const blob=await withDeadline(new Promise(resolve=>c.toBlob(resolve,'image/png')),5000);
   if(!blob)throw Error('Icon conversion failed');
   return {size,blob};
  }));
 }catch{return null}
}
export async function prepareLocalShortcut(row,src,root,cacheStorage=caches,onState=()=>{}){
 if(!localShortcutPath(row.id)||typeof row.title!=='string'||!row.title.trim())throw Error('Invalid local registration');
 onState('storage');
 const cache=await withDeadline(cacheStorage.open(LOCAL_SHORTCUT_CACHE),5000);
 onState('icon');
 const icons=await thumbnailIcons(src);
 let custom=!!icons;
 if(icons)try{for(const {size,blob} of icons){
  await withDeadline(cache.put(new URL(localShortcutPath(row.id)+'icon-'+size+'.png',root).href,response(blob,'image/png')),5000);
 }}catch{custom=false}
 onState('metadata');
 const metadata={title:row.title.slice(0,300),custom};
 // Publish locally only after both generated icons are ready.
 await withDeadline(cache.put(metaURL(root,row.id),response(JSON.stringify(metadata),'application/json; charset=utf-8')),5000);
 return new URL(localInstallLink(row.id),root);
}
