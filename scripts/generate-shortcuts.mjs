import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {shortcutCatalog,shortcutManifest} from '../site/shortcut-core.js';
import {bundled} from '../site/bundled.js';
import {readGeneratedThumbnail,pngRGBA} from './thumbnail-image.mjs';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Render the supplied, existing game thumbnail into an opaque square icon.
// Android maskable icons deliberately keep the entire 8:5 picture within the safe zone.
export function squareIcon(rgba,size,maskable){
 if(!rgba||rgba.length!==160*100*4)throw Error('Invalid thumbnail pixels');
 const w=Math.round(size*(maskable ? 0.61 : 0.96)),h=Math.round(w*100/160),ox=Math.floor((size-w)/2),oy=Math.floor((size-h)/2);
 const result=new Uint8Array(size*size*4);
 for(let i=0;i<result.length;i+=4){result[i]=9;result[i+1]=12;result[i+2]=18;result[i+3]=255}
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const s=(Math.min(99,Math.floor(y*100/h))*160+Math.min(159,Math.floor(x*160/w)))*4;
  const d=((oy+y)*size+ox+x)*4;result[d]=rgba[s];result[d+1]=rgba[s+1];result[d+2]=rgba[s+2];
 }
 return pngRGBA(result,size,size);
}
export function launcherHTML(id,title,icon,version){
 return `<!doctype html>
<html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#172235"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="${esc(title)}"><title>${esc(title)}</title><link rel="manifest" href="manifest.webmanifest?v=${version}"><link rel="icon" href="${esc(icon)}"><link rel="apple-touch-icon" href="${esc(icon)}"><link rel="stylesheet" href="../../style.css?v=${version}"></head>
<body data-game="${esc(id)}" class="shortcut-page"><main id="shortcut-setup" hidden><img class="shortcut-icon" src="${esc(icon)}" width="96" height="96" alt=""><h1>${esc(title)}</h1><button class="primary" id="shortcut-install-native" hidden>ホーム画面に追加</button><p id="shortcut-instructions"></p><p class="status" id="shortcut-install-message" role="status"></p><a id="shortcut-play" href="play.html">ゲームを起動</a><a id="shortcut-back" href="../../">PC98ishに戻る</a></main><script type="module" src="../../shortcut-page.js?v=${version}"></script><noscript><a href="play.html">ゲームを起動</a></noscript></body></html>\n`;
}
// The actual player stays inside this game's own installed-app scope.
export function playerHTML(base,id,title,icon,version){
 const path='launch/'+id+'/';
 return base.replace('<head>','<head><base href="../../">')
  .replace(/<title>[^<]*<\/title>/,'<title>'+esc(title)+'</title>')
  .replace(/(<link rel="manifest" href=")[^"]+/, '$1'+path+'manifest.webmanifest?v='+version)
  .replace(/(<link rel="icon"[^>]*href=")[^"]+/, '$1'+path+esc(icon))
  .replace(/(<link rel="apple-touch-icon" href=")[^"]+/, '$1'+path+esc(icon))
  .replace('<body>','<body data-game="'+esc(id)+'">');
}
export async function generateShortcuts(root){
 const readJSON=async path=>JSON.parse(await readFile(join(root,path),'utf8'));
 const entries=(await readJSON('auto-library.json')).entries,boot=await readJSON('bundled/boot-status.json');
 const base=await readFile(join(root,'index.html'),'utf8');const version=base.match(/Preview (\d+\.\d+\.\d+)/)?.[1];if(!version)throw Error('Missing release version');
 const parent=await readJSON('manifest.webmanifest'),baseIcons=parent.icons;
 const records=shortcutCatalog(entries,boot,bundled),assets=await readJSON('offline-assets.json');
 for(const {id,title} of records){
  const dir='launch/'+id;await mkdir(join(root,dir),{recursive:true});
  let rgba;try{rgba=readGeneratedThumbnail(await readFile(join(root,'thumbnails',id+'.png')))}catch{}
  const icons=[];
  if(rgba){
   for(const maskable of [false,true])for(const size of [192,512]){
    const src=(maskable?'maskable-':'icon-')+size+'.png';
    await writeFile(join(root,dir,src),squareIcon(rgba,size,maskable));assets.push(dir+'/'+src);
    icons.push({src,sizes:size+'x'+size,type:'image/png',purpose:maskable?'maskable':'any'});
   }
  }else for(const i of baseIcons)icons.push({...i,src:'../../'+i.src});
  const icon=icons.find(i=>i.purpose==='any'&&i.sizes==='192x192').src;
  await writeFile(join(root,dir,'manifest.webmanifest'),JSON.stringify(shortcutManifest(id,title,icons),null,2)+'\n');
  await writeFile(join(root,dir,'index.html'),launcherHTML(id,title,icon,version));
  await writeFile(join(root,dir,'play.html'),playerHTML(base,id,title,icon,version));
  assets.push(dir+'/index.html',dir+'/play.html',dir+'/manifest.webmanifest');
 }
 await writeFile(join(root,'shortcut-games.json'),JSON.stringify(records.map(r=>r.id))+'\n');
 assets.push('shortcut-games.json');
 await writeFile(join(root,'offline-assets.json'),JSON.stringify([...new Set(assets)].sort())+'\n');
 console.log('Game shortcuts:',records.map(r=>r.id).join(', '));
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1])await generateShortcuts('public');
