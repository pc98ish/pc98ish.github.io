import {messages} from './i18n-messages.js?v=0.1.79';
export const languages={ja:'日本語',en:'English',fr:'Français',es:'Español',pt:'Português',ko:'한국어',zh:'中文'};
export const LANGUAGE_KEY='pc98ish-language';
const supported=code=>Object.hasOwn(languages,code);
export function resolveLanguage(preference,browserLanguage){
 if(supported(preference))return preference;
 const base=String(browserLanguage||'').toLowerCase().split(/[-_]/)[0];
 return supported(base)?base:'en';
}
function readPreference(){
 try{const override=new URL(globalThis.location.href).searchParams.get('lang');if(override==='auto'||supported(override))return override}catch{}
 try{return globalThis.localStorage.getItem(LANGUAGE_KEY)||'auto'}catch{return 'auto'}
}
export const preference=readPreference();
export const language=resolveLanguage(preference,globalThis.navigator?.language);
const order=['en','fr','es','pt','ko','zh'];
export function translate(lang,key,...args){
 const value=lang==='ja'?key:(Object.hasOwn(messages,key)?messages[key][order.indexOf(lang)]||messages[key][0]:key);
 return value.replace(/\{(\d+)\}/g,(match,i)=>i<args.length?String(args[i]):match);
}
export const t=(key,...args)=>translate(language,key,...args);
// Error/status messages arrive from workers in their original language. Translate
// known messages at the display boundary; leave arbitrary guest/file data alone.
const prefixes=Object.keys(messages).filter(key=>key.endsWith(': ')&&!key.includes('{')).sort((a,b)=>b.length-a.length);
export function translateMessage(lang,message){
 if(typeof message!=='string'||lang==='ja')return message;
 if(Object.hasOwn(messages,message))return translate(lang,message);
 for(const prefix of prefixes)if(message.startsWith(prefix)){
  const detail=message.slice(prefix.length);
  return translate(lang,prefix)+translateMessage(lang,detail);
 }
 return message;
}
export const msg=message=>translateMessage(language,message);
export function describe(text){
 return text.split(' · ').map(part=>t(part)).join(' · ');
}
export function localizeStatic(root=document){
 root.documentElement.lang=language;
 // Only run before dynamic catalog/user content is inserted. Keep key values
 // and markup intact; translate text nodes, accessible labels and placeholders.
 const walker=root.createTreeWalker(root.body,NodeFilter.SHOW_TEXT);
 for(let node=walker.nextNode();node;node=walker.nextNode()){
  if(node.parentElement.closest('script,style,select#language-select,[data-no-i18n]'))continue;
  const value=node.nodeValue,trimmed=value.trim();
  if(trimmed)node.nodeValue=value.replace(trimmed,()=>t(trimmed));
 }
 for(const el of root.querySelectorAll('[title],[aria-label],[placeholder],meta[name="description"]')){
  for(const attr of ['title','aria-label','placeholder','content'])if(el.hasAttribute(attr))el.setAttribute(attr,t(el.getAttribute(attr)));
 }
 if(!root.body.dataset.game)root.title=t(root.title);
}
export function setupLanguageSelect(select,canChange=()=>true){
 if(!select)return;
 select.replaceChildren();
 for(const [value,label] of [['auto',t('ブラウザの言語')],...Object.entries(languages)]){
  const option=document.createElement('option');option.value=value;option.textContent=label;select.append(option);
 }
 select.value=supported(preference)?preference:'auto';
 select.setAttribute('aria-label',t('言語'));
 select.title=t('言語');
 select.addEventListener('change',()=>{
  if(!canChange()){select.value=supported(preference)?preference:'auto';return}
  const next=select.value,url=new URL(location.href);
  try{localStorage.setItem(LANGUAGE_KEY,next);url.searchParams.delete('lang')}
  catch{url.searchParams.set('lang',next)}
  // Reload only the library page: never restart a running guest.
  location.replace(url.href);
 });
}
