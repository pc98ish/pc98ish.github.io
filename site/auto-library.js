import {bundled} from './bundled.js?v=0.1.88';
import {CONTROL_MODES} from './control-profile.js';
// Only project-hosted, reviewed packages may be automatically installed.
export function validateAutoManifest(doc){
 if(doc?.schema!==1||!Array.isArray(doc.entries)||doc.entries.length>100)throw Error('自動登録リストが不正です');
 const ids=new Set();let total=0;
 for(const e of doc.entries){
  if(!e||typeof e.id!=='string'||! /^[a-z0-9][a-z0-9-]{0,69}$/.test(e.id)||e.id==='boot'||ids.has(e.id))throw Error('自動登録IDが不正です');
  ids.add(e.id);
  if(typeof e.title!=='string'||!e.title.trim()||e.title.length>120)throw Error('自動登録タイトルが不正です');
  if(e.group!==undefined&&!['bio','games','utility','os'].includes(e.group))throw Error('自動登録グループが不正です');
  if(e.screenMouse!==undefined&&typeof e.screenMouse!=='boolean')throw Error('画面マウス設定が不正です: '+e.id);
  if(e.controls!==undefined&&!CONTROL_MODES.includes(e.controls))throw Error('操作方法が不正です: '+e.id);
  if(e.orientation!==undefined&&!['landscape','portrait'].includes(e.orientation))throw Error('画面方向が不正です: '+e.id);
  if(e.type==='builtin'){
   if(!Object.hasOwn(bundled,e.id)||!e.group)throw Error('内蔵ソフトIDまたはグループが不正です: '+e.id);
   continue;
  }
  const archive=e.type==='archive',disk=e.type==='disk';
  const pathOK=archive?/^approved\/[A-Za-z0-9_.-]+\.(lzh|lha|zip)$/i.test(e.path):disk&&(
   /^bundled\/[A-Za-z0-9_.-]+\.hdm$/i.test(e.path)||
   (['amiga','x68000'].includes(bundled[e.id]?.engine)&&e.path==='bundled/'+bundled[e.id].disk&&e.size<=0x30000)||
   (bundled[e.id]?.engine==='apple2'&&e.path==='bundled/'+bundled[e.id].disk&&e.size===143360));
  if(!pathOK||e.path.includes('..')||typeof e.title!=='string'||!e.title.trim()||e.title.length>120||!Number.isSafeInteger(e.size)||e.size<1||e.size>64*1024*1024||(total+=e.size)>128*1024*1024||! /^[a-f0-9]{64}$/.test(e.sha256))throw Error('自動登録ファイル情報が不正です');
  if(archive&&(!/^[A-Z0-9_!#$%&'()@^~-]{1,8}\.(EXE|COM|BAT)$/.test(e.command)||typeof e.permission!=='string'||!e.permission.trim()||typeof e.audioRights!=='string'||!e.audioRights.trim()))throw Error('自動登録の確認情報がありません');
 }
 return doc.entries;
}
export async function fetchAutoFile(entry,fetcher=fetch){
 const response=await fetcher('./'+entry.path,{redirect:'error'});
 if(!response.ok)throw Error('ファイルを取得できません');
 const bytes=new Uint8Array(await response.arrayBuffer());
 if(bytes.length!==entry.size)throw Error('ファイルサイズが一致しません');
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
 if(digest!==entry.sha256)throw Error('ファイルの照合に失敗しました');
 return bytes;
}
// A caller-provided atomic add prevents overwriting manually registered games or saves.
export async function installAutoQueue(entries,{has,skipped,attempted,canContinue,read,prepare,add,onResult}){
 for(const entry of entries){
  if(!canContinue())break;
  if(entry.type==='builtin')continue;
  if(has(entry.id)||skipped(entry.id)||attempted.has(entry.id))continue;
  attempted.add(entry.id);
  try{
   const bytes=await read(entry);
   if(has(entry.id)||skipped(entry.id))continue;
   const item=await prepare(entry,bytes);
   if(has(entry.id)||skipped(entry.id))continue;
   const added=await add({...item,id:entry.id,title:entry.title,autoInstalled:true,sourceHash:entry.sha256});
   onResult(entry,added?'added':'exists');
  }catch(error){onResult(entry,'failed',error)}
 }
}


// Persist only validated manifest metadata, not game or save bytes. An empty
// successful manifest is distinct from never having received a manifest.
const catalogCacheKey='pc98ish-last-auto-manifest-v1';
export function loadLastAutoManifest(storage){
 try{
  const raw=(storage??globalThis.localStorage).getItem(catalogCacheKey);
  return raw===null?null:validateAutoManifest(JSON.parse(raw));
 }catch{return null}
}
export function rememberAutoManifest(entries,storage){
 try{
  const doc={schema:1,entries};
  validateAutoManifest(doc);
  (storage??globalThis.localStorage).setItem(catalogCacheKey,JSON.stringify(doc));
  return true;
 }catch{return false}
}
