import {MEASUREMENT_ID,ADMIN_ANALYTICS_URL} from './analytics-config.js?v=0.1.76';
import {shortcutId} from './shortcut-core.js?v=0.1.76';
import {t} from './i18n.js?v=0.1.76';
export const CONSENT_KEY='pc98ish-analytics-consent-v1';
export const measurementIdValid=id=>typeof id==='string'&&/^G-[A-Z0-9]{6,20}$/.test(id);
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
const canonical={page_location:'https://pc98ish.github.io/',page_title:'PC98ish',page_referrer:''};
const softwareEvents=new Set(['software_launch','install_request','install_success']);
export function createAnalytics({win=globalThis.window,doc=globalThis.document,measurementId=MEASUREMENT_ID,context}={}){
 const enabled=measurementIdValid(measurementId)&&!!context;
 let started=false,pageCounted=false,script=null;
 const hasConsent=()=>{try{return enabled&&win.localStorage.getItem(CONSENT_KEY)==='yes'}catch{return false}};
 const canSend=()=>hasConsent()&&win.navigator.onLine!==false;
 function gtag(){win.dataLayer=win.dataLayer||[];win.dataLayer.push(arguments)}
 function ready(){
  if(!canSend())return false;
  if(started)return true;
  try{
   win['ga-disable-'+measurementId]=false;
   gtag('consent','default',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
   gtag('js',new Date());
   gtag('config',measurementId,{...canonical,send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false});
   script=doc.createElement('script');script.async=true;script.referrerPolicy='no-referrer';
   script.src='https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(measurementId);
   doc.head.append(script);started=true;return true;
  }catch{return false}
 }
 function record(event,id){
  if(event==='page_view'){
   if(context?.kind!=='library'||pageCounted||!ready())return false;
   pageCounted=true;
  }else{
   if(!softwareEvents.has(event)||!shortcutId(id))return false;
   if(event==='install_success'&&(context?.kind!=='setup'||context.id!==id))return false;
   if(event!=='install_success'&&context?.kind==='setup')return false;
   if(!ready())return false;
  }
  try{gtag('event',event,{...canonical,...(event!=='page_view'?{software_id:id}:{})});return true}catch{return false}
 }
 function setConsent(accepted){
  if(!enabled)return;
  try{win.localStorage.setItem(CONSENT_KEY,accepted?'yes':'no')}catch{return}
  win['ga-disable-'+measurementId]=!accepted;
  if(accepted){
   if(started)gtag('consent','update',{analytics_storage:'granted'});
   if(context.kind==='setup')ready();else record('page_view');
  }else if(started)gtag('consent','update',{analytics_storage:'denied'});
 }
 // Inline notice is in the footer/setup only; never show it on an installed app.
 function mountSettings(parent){
  if(!enabled||!parent)return;
  const details=doc.createElement('details');details.className='analytics-privacy';
  const summary=doc.createElement('summary');summary.textContent=t('プライバシー・アクセス統計');
  const explanation=doc.createElement('p');explanation.textContent=t('同意するとGoogle Analyticsでサイト閲覧、標準搭載ソフトの起動・インストールを集計します。手動登録ソフトの情報は送信せず、専用アプリの利用は計測しません。');
  const label=doc.createElement('label'),checkbox=doc.createElement('input');checkbox.type='checkbox';checkbox.checked=hasConsent();
  label.append(checkbox,doc.createTextNode(' '+t('アクセス統計に協力する')));
  checkbox.addEventListener('change',()=>{setConsent(checkbox.checked);checkbox.checked=hasConsent()});
  const privacy=doc.createElement('a');privacy.href='https://policies.google.com/privacy';privacy.target='_blank';privacy.rel='noopener noreferrer';privacy.textContent=t('Googleのプライバシーポリシー');
  details.append(summary,explanation,label,doc.createElement('br'),privacy);parent.append(details);
  if(context.kind==='setup'&&hasConsent())ready();
 }
 return {enabled,record,setConsent,hasConsent,mountSettings};
}
// No admin data or credentials are hosted here. Google authenticates viewers.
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
