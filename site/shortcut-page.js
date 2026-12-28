import {shortcutId,installMode} from './shortcut-core.js?v=0.1.57';
const id=document.body.dataset.game;
const root=new URL('../../',location.href);
const target=new URL('play.html',location.href);
const standalone=matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches||navigator.standalone===true;
let promptEvent=null;
const install=document.getElementById('shortcut-install-native');
const message=document.getElementById('shortcut-install-message');
const instructions=document.getElementById('shortcut-instructions');
let fallbackText='';
function available(){
 const ready=!!(promptEvent||typeof navigator.install==='function');
 install.hidden=!ready;
 instructions.textContent=ready?'「ホーム画面に追加」を押すと、ブラウザの確認画面が開きます。':fallbackText;
}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();promptEvent=e;available()});
window.addEventListener('appinstalled',()=>{promptEvent=null;install.hidden=true;message.textContent='追加しました。ホーム画面から起動できます。'});
if(shortcutId(id)){
 if(!installMode(location.href,standalone)){location.replace(target.href)}
 else{
  // A browser-created URL shortcut must point at the clean game launch URL.
  const clean=new URL(location.href);clean.searchParams.delete('install');history.replaceState(null,'',clean);
  document.getElementById('shortcut-setup').hidden=false;
  document.getElementById('shortcut-play').href=target.href;
  document.getElementById('shortcut-back').href=root.href;
  if('serviceWorker' in navigator)navigator.serviceWorker.register(new URL('sw.js?v=0.1.57',root),{type:'module',updateViaCache:'none'}).catch(()=>{});
  install.addEventListener('click',async()=>{
   try{
    if(promptEvent){const e=promptEvent;promptEvent=null;await e.prompt();const choice=await e.userChoice;if(choice?.outcome==='accepted')message.textContent='追加しました。ホーム画面から起動できます。';else message.textContent='追加をキャンセルしました。';}
    else if(typeof navigator.install==='function'){await navigator.install();message.textContent='追加しました。ホーム画面から起動できます。'}
   }catch{message.textContent='ブラウザのメニューからホーム画面への追加をお試しください。'}
   available();
  });
  const ua=navigator.userAgent;
  const appleMobile=/iPhone|iPad|iPod/i.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  fallbackText=appleMobile?'Safariの共有メニュー →「ホーム画面に追加」。':/Android/i.test(ua)?'Chromeの︙ →「アプリをインストール」を選択。表示されない場合は「ホーム画面に追加」（通常のショートカットになります）。':/Macintosh/i.test(ua)?'Safariのファイル →「Dockに追加」、またはChromeのインストールメニュー。':'Chrome / Edge のメニュー →「アプリをインストール」。';
  available();
 }
}else location.replace(root.href);
