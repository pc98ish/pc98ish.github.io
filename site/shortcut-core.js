// Stable IDs and per-game entry URLs. Never treat a game ID as an arbitrary URL.
export const shortcutId=id=>typeof id==='string'&&/^[a-z0-9][a-z0-9-]{0,79}$/.test(id)&&id!=='boot';
export function gameLink(id){return shortcutId(id)?'./?game='+encodeURIComponent(id):null}
export function shareLink(id){return shortcutId(id)?'./launch/'+encodeURIComponent(id)+'/':null}
export function installLink(id){return shortcutId(id)?'./launch/'+encodeURIComponent(id)+'/?install=1':null}
export function directGame(url){const id=new URL(url,'https://pc98ish.github.io/').searchParams.get('game');return shortcutId(id)?id:null}
export function installMode(url,standalone=false){return !standalone&&new URL(url,'https://pc98ish.github.io/').searchParams.get('install')==='1'}
export function shortcutManifest(id,title,icons){
 if(!shortcutId(id)||typeof title!=='string'||!title.trim())throw Error('Invalid shortcut');
 return {id:'/launch/'+id+'/',name:title,short_name:title,start_url:'./play.html',scope:'./',display:'standalone',theme_color:'#172235',background_color:'#f5f4ef',icons};
}
export function shortcutCatalog(entries){
 const records=new Map();
 for(const e of entries)if(shortcutId(e.id)&&typeof e.title==='string'&&e.title.trim())records.set(e.id,{id:e.id,title:e.title});
 return [...records.values()];
}

const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function launcherHTML(id,title,icon,version,local=false){
 return `<!doctype html>
<html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#172235"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="${esc(title)}"><title>${esc(title)}</title><script>window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();window.pc98InstallPrompt=e;window.dispatchEvent(new Event("pc98-install-ready"))})</script><link rel="manifest" href="manifest.webmanifest?v=${version}"><link rel="icon" href="${esc(icon)}"><link rel="apple-touch-icon" href="${esc(icon)}"><link rel="stylesheet" href="../../style.css?v=${version}"></head>
<body data-game="${esc(id)}" class="shortcut-page"><main id="shortcut-setup" hidden><img class="shortcut-icon" src="${esc(icon)}" width="96" height="96" alt=""><h1 data-no-i18n>${esc(title)}</h1><button class="primary" id="shortcut-install-native" hidden>インストール</button><button class="primary" id="shortcut-install-help" type="button">インストール方法</button><p id="shortcut-instructions" hidden></p><p class="status" id="shortcut-install-message" role="status" tabindex="-1"></p>${local?'<a id="local-open-browser" target="_blank" rel="noopener" hidden>ブラウザで開く</a><button id="local-copy-url" type="button" hidden>URLをコピー</button><input id="local-copy-input" readonly hidden aria-label="URLをコピー">':''}<a id="shortcut-play" href="play.html">ゲームを起動</a><a id="shortcut-back" href="../../">PC98ishに戻る</a></main><script type="module" src="../../shortcut-page.js?v=${version}"></script><noscript><a href="play.html">ゲームを起動</a></noscript></body></html>\n`;
}
// The actual player stays inside this game's own installed-app scope.
export function playerHTML(base,id,title,icon,version,local=false){
 const path=(local?'local-launch/':'launch/')+id+'/';
 return base.replace('<head>','<head><base href="../../">')
  .replace(/<title>[^<]*<\/title>/,()=>'<title>'+esc(title)+'</title>')
  .replace(/(<link rel="manifest" href=")[^"]+/, '$1'+path+'manifest.webmanifest?v='+version)
  .replace(/(<link rel="icon"[^>]*href=")[^"]+/, '$1'+path+esc(icon))
  .replace(/(<link rel="apple-touch-icon" href=")[^"]+/, '$1'+path+esc(icon))
  .replace('<body>','<body data-game="'+esc(id)+'"'+(local?' data-local-game="true"':'')+'>');
}
