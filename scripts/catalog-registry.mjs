// The maintained registry is the only authority for standard catalog inclusion.
import {createHash} from 'node:crypto';
import {validateAutoManifest} from '../site/auto-library.js';
import {bundled} from '../site/bundled.js';
export function validateRegistry(doc){
 const entries=validateAutoManifest(doc);
 for(const e of entries){
  if(!['archive','builtin'].includes(e.type))throw Error('Unsupported registry type: '+e.id);
  if(e.publish!==undefined&&typeof e.publish!=='boolean')throw Error('publish must be boolean: '+e.id);
  if(e.type==='archive'&&Object.hasOwn(bundled,e.id))throw Error('Built-in ID requires type builtin: '+e.id);
 }
 return entries;
}
export async function buildCatalog(doc,bootStatus,readBytes){
 const entries=[];
 for(const e of validateRegistry(doc)){
  if(e.publish===false)continue;
  if(e.type==='archive'){entries.push(e);continue}
  const spec=bundled[e.id];
  if(bootStatus[e.id]!==true)throw Error('Registered built-in did not pass boot verification: '+e.id);
  if(spec.autoDisk){
   const path='bundled/'+spec.disk,bytes=await readBytes(path);
   entries.push({...e,type:'disk',path,size:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex'),permission:spec.permission||'PC98ish original game'});
  }else entries.push(e);
 }
 return validateAutoManifest({schema:1,entries});
}
