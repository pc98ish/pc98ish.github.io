import {COUNTER_SITE,ADMIN_ANALYTICS_URL} from './analytics-config.js?v=0.1.88';
import {shortcutId} from './shortcut-core.js?v=0.1.88';
import {t} from './i18n.js?v=0.1.88';
// Retain an explicit previous opt-out. No visitor ID or cookie is created.
export const CONSENT_KEY='pc98ish-analytics-consent-v1';
export const counterSiteValid=site=>typeof site==='string'&&/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(site);
// Never initialize analytics in a private route, share-import session or PWA.
export function analyticsContext(href,standalone=false){
 if(standalone)return null;
 const u=new URL(href);
 if(u.origin!=='https://pc98ish.github.io'||u.searchParams.has('shared')||u.searchParams.has('shareError'))return null;
 if(u.pathname==='/'||u.pathname==='/index.html'){
  return {kind:u.searchParams.has('game')?'direct':'library'};
 }
 const match=u.pathname.match(/^\/launch\/([^/]+)\/(?:index\.html|play\.html)?$/);
 return match&&shortcutId(match[1])?{kind:u.pathname.endsWith('/play.html')?'direct':'setup',id:match[1]}:null;
}
export function publicSoftware(row,entries){
 return row?.origin==='default'&&shortcutId(row.id)&&Array.isArray(entries)&&entries.some(e=>e.id===row.id)?row.id:null;
}
const softwareEvents=new Set(['software_launch','install_request','install_success']);
export function createAnalytics({win=globalThis.window,doc=globalThis.document,counterSite=COUNTER_SITE,context,fetcher=globalThis.fetch}={}){
 const enabled=counterSiteValid(counterSite)&&!!context;
 let pageCounted=false,override=null;
 const isAllowed=()=>{
  if(!enabled||win?.navigator?.globalPrivacyControl===true||win?.navigator?.doNotTrack==='1'||win?.doNotTrack==='1')return false;
  if(override!==null)return override;
  try{return win?.localStorage.getItem(CONSENT_KEY)!=='no'}catch{return true}
 };
 const canSend=()=>isAllowed()&&win?.navigator?.onLine!==false&&typeof fetcher==='function';
 function record(event,id){
  if(event==='page_view'){
   if(context?.kind!=='library'||pageCounted||!canSend())return false;
  }else{
   if(!softwareEvents.has(event)||!shortcutId(id)||!canSend())return false;
   if(event==='install_success'&&(context?.kind!=='setup'||context.id!==id))return false;
   if(event!=='install_success'&&context?.kind==='setup')return false;
  }
  // Only a fixed event label and a validated public software ID leave the app.
  // Never read document.title, location.search, referrer, or private filenames.
  const url=new URL('https://'+counterSite+'.goatcounter.com/count');
  // GoatCounter's own count.js maps no_session to ns; bypass session grouping.
  url.searchParams.set('ns','1');
  if(event==='page_view'){url.searchParams.set('p','/');url.searchParams.set('t','PC98ish')}
  else{url.searchParams.set('p',event+'/'+id);url.searchParams.set('e','1');url.searchParams.set('t',event+': '+id)}
  try{
   Promise.resolve(fetcher(url.href,{method:'GET',mode:'no-cors',credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',keepalive:true})).catch(()=>{});
   if(event==='page_view')pageCounted=true;
   return true;
  }catch{return false}
 }
 function setAllowed(accepted){
  if(!enabled)return;
  override=!!accepted;
  try{win.localStorage.setItem(CONSENT_KEY,accepted?'yes':'no')}catch{}
  if(accepted)record('page_view');
 }
 // A visible privacy notice, with an optional opt-out. No upfront dialog.
 function mountSettings(parent){
  if(!enabled||!parent)return;
  const details=doc.createElement('details');details.className='analytics-privacy';
  const summary=doc.createElement('summary');summary.textContent=t('プライバシー・アクセス統計');
  const explanation=doc.createElement('p');explanation.textContent=t('Cookieや個人識別IDを使わず、GoatCounterで閲覧数と標準搭載ソフトの起動・インストール回数を集計します。手動登録ソフトや専用アプリの利用は計測しません。集計は設定から停止できます。');
  const label=doc.createElement('label'),checkbox=doc.createElement('input');checkbox.type='checkbox';checkbox.checked=isAllowed();
  label.append(checkbox,doc.createTextNode(' '+t('アクセス統計に協力する')));
  checkbox.addEventListener('change',()=>{setAllowed(checkbox.checked);checkbox.checked=isAllowed()});
  const privacy=doc.createElement('a');privacy.href='https://www.goatcounter.com/help/privacy';privacy.target='_blank';privacy.rel='noopener noreferrer';privacy.textContent=t('GoatCounterのプライバシーポリシー');
  details.append(summary,explanation,label,doc.createElement('br'),privacy);parent.append(details);
 }
 return {enabled,record,setAllowed,isAllowed,mountSettings};
}
// No admin data or credentials are hosted here; the counter service authenticates viewers.
// Keep the logo text as the ordinary home link; only the icon gets a gesture.
export function bindAnalyticsAdmin(brand,{win=globalThis.window,open=()=>win.open(ADMIN_ANALYTICS_URL,'_blank','noopener,noreferrer')}={}){
 const icon=brand?.querySelector('img');if(!icon)return;
 let start=null,suppressUntil=0,single=null;
 icon.draggable=false;
 icon.addEventListener('contextmenu',e=>e.preventDefault());
 icon.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'&&e.isPrimary)start={x:e.clientX,y:e.clientY,time:Date.now(),id:e.pointerId}});
 icon.addEventListener('pointermove',e=>{if(start&&Math.hypot(e.clientX-start.x,e.clientY-start.y)>12)start=null});
 icon.addEventListener('pointercancel',()=>{start=null});
 icon.addEventListener('pointerup',e=>{
  if(start&&e.pointerId===start.id&&Date.now()-start.time>=650){suppressUntil=Date.now()+1200;open()}
  start=null;
 });
 // The first mouse click must not navigate before a second click arrives.
 icon.addEventListener('click',e=>{
  if(Date.now()<suppressUntil){e.preventDefault();return}
  if(e.pointerType==='touch'||e.pointerType==='pen'||e.sourceCapabilities?.firesTouchEvents||e.detail===0)return;
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  e.preventDefault();
  if(single){clearTimeout(single);single=null;open();return}
  single=setTimeout(()=>{single=null;win.location.assign(brand.href)},450);
 });
}
