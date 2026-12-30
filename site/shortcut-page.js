import {analyticsContext,createAnalytics} from './analytics.js?v=0.1.79';
import {t,localizeStatic} from './i18n.js?v=0.1.79';
localizeStatic();
import {shortcutId,installMode} from './shortcut-core.js?v=0.1.79';
const id=document.body.dataset.game;
const local=new URL(location.href).pathname.includes('/local-launch/');
const root=new URL('../../',location.href);
const target=new URL('play.html',location.href);
const standalone=matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches||navigator.standalone===true;
const install=document.getElementById('shortcut-install-native');
const help=document.getElementById('shortcut-install-help');
const message=document.getElementById('shortcut-install-message');
const instructions=document.getElementById('shortcut-instructions');
let installed=false,busy=false,successCounted=false;
const analytics=createAnalytics({context:analyticsContext(location.href,standalone)});
function countSuccess(){
 if(!local&&!successCounted&&analytics.record('install_success',id))successCounted=true;
}
function available(){
 const ready=!!(window.pc98InstallPrompt||typeof navigator.install==='function');
 install.hidden=installed||!ready;
 help.hidden=installed||ready;
 if(ready||installed)instructions.hidden=true;
}
window.addEventListener('pc98-install-ready',available);
window.addEventListener('appinstalled',()=>{
 installed=true;countSuccess();window.pc98InstallPrompt=null;available();
 message.textContent=t('追加しました。');message.focus();
});
if(shortcutId(id)){
 if(!installMode(location.href,standalone&&!local)){location.replace(target.href)}
 else{
  // Keep manually created shortcuts on the clean launch URL.
  const clean=new URL(location.href);clean.searchParams.delete('install');history.replaceState(null,'',clean);
  document.getElementById('shortcut-setup').hidden=false;
  analytics.mountSettings(document.getElementById('shortcut-setup'));
  document.getElementById('shortcut-play').href=target.href;
  document.getElementById('shortcut-back').href=root.href;
  // A shortcut requested from the already installed parent PWA must still
  // display installation controls. Its menu may be absent, so offer a URL
  // that can be opened in the same browser/profile instead.
  if(local&&standalone){
   const open=document.getElementById('local-open-browser'),copy=document.getElementById('local-copy-url'),input=document.getElementById('local-copy-input');
   const setup=new URL(location.href);setup.searchParams.set('install','1');
   open.href=setup.href;open.hidden=false;copy.hidden=false;
   copy.onclick=async()=>{try{await navigator.clipboard.writeText(setup.href);message.textContent=t('URLをコピーしました。')}catch{input.hidden=false;input.value=setup.href;input.focus();input.select();message.textContent=t('選択したURLをコピーしてください。')}};
  }
  if('serviceWorker' in navigator)navigator.serviceWorker.register(new URL('sw.js?v=0.1.79',root),{type:'module',updateViaCache:'none'}).catch(()=>{});
  const ua=navigator.userAgent;
  const appleMobile=/iPhone|iPad|iPod/i.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  const fallbackText=appleMobile?t('共有 → ホーム画面に追加'):/Android/i.test(ua)?t('Chromeの︙ → アプリをインストール（またはホーム画面に追加）'):/Macintosh/i.test(ua)?t('Safari：ファイル → Dockに追加／Chrome：︙ → インストール'):t('ブラウザのメニュー → アプリをインストール');
  function showHelp(){instructions.textContent=fallbackText;instructions.hidden=false}
  help.addEventListener('click',showHelp);
  install.addEventListener('click',async()=>{
   if(busy||installed)return;
   busy=true;install.disabled=true;
   try{
    if(window.pc98InstallPrompt){
     const e=window.pc98InstallPrompt;window.pc98InstallPrompt=null;
     await e.prompt();const choice=await e.userChoice;
     if(choice?.outcome==='accepted'){installed=true;countSuccess();message.textContent=t('追加しました。')}
     else message.textContent=t('キャンセルしました。');
    }else if(typeof navigator.install==='function'){
     await navigator.install();installed=true;message.textContent=t('インストール完了、または既存アプリを開きました。');
    }
   }catch{message.textContent=t('ブラウザのメニューから追加してください。')}
   finally{busy=false;install.disabled=false;available();if(!installed&&install.hidden)showHelp();if(installed)message.focus()}
  });
  available();
 }
}else location.replace(root.href);
