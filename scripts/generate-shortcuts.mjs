import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {shortcutCatalog,shortcutManifest} from '../site/shortcut-core.js';
import {readGeneratedThumbnail,pngRGBA} from './thumbnail-image.mjs';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Remove dark outer padding from the existing thumbnail, then crop to a square.
 // Both ordinary and maskable icons have full-bleed artwork; the launcher can
 // crop the corners to a circle without exposing an added black background.
export function iconCrop(rgba){
 if(!rgba||rgba.length!==160*100*4)throw Error('Invalid thumbnail pixels');
 let left=160,right=-1,top=100,bottom=-1;
 for(let y=0;y<100;y++)for(let x=0;x<160;x++){
  const i=(y*160+x)*4;
  if(rgba[i+3]>0&&Math.max(rgba[i],rgba[i+1],rgba[i+2])>12){
   left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
  }
 }
 // Very sparse or blank captures should not magnify a single pixel.
 if(right-left<15||bottom-top<15){left=0;right=159;top=0;bottom=99}
 const side=Math.min(right-left+1,bottom-top+1);
 return {x:Math.floor((left+right+1-side)/2),y:Math.floor((top+bottom+1-side)/2),side};
}
export function squareIcon(rgba,size,maskable){
 const {x:ox,y:oy,side}=iconCrop(rgba);
 const result=new Uint8Array(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const s=((oy+Math.min(side-1,Math.floor(y*side/size)))*160+ox+Math.min(side-1,Math.floor(x*side/size)))*4;
  const d=(y*size+x)*4;result[d]=rgba[s];result[d+1]=rgba[s+1];result[d+2]=rgba[s+2];result[d+3]=255;
 }
 return pngRGBA(result,size,size);
}
export function launcherHTML(id,title,icon,version){
 return `<!doctype html>
<html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#172235"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="${esc(title)}"><title>${esc(title)}</title><script>window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();window.pc98InstallPrompt=e;window.dispatchEvent(new Event("pc98-install-ready"))})</script><link rel="manifest" href="manifest.webmanifest?v=${version}"><link rel="icon" href="${esc(icon)}"><link rel="apple-touch-icon" href="${esc(icon)}"><link rel="stylesheet" href="../../style.css?v=${version}"></head>
<body data-game="${esc(id)}" class="shortcut-page"><main id="shortcut-setup" hidden><img class="shortcut-icon" src="${esc(icon)}" width="96" height="96" alt=""><h1 data-no-i18n>${esc(title)}</h1><button class="primary" id="shortcut-install-native" hidden>インストール</button><button class="primary" id="shortcut-install-help" type="button">インストール方法</button><p id="shortcut-instructions" hidden></p><p class="status" id="shortcut-install-message" role="status" tabindex="-1"></p><a id="shortcut-play" href="play.html">ゲームを起動</a><a id="shortcut-back" href="../../">PC98ishに戻る</a></main><script type="module" src="../../shortcut-page.js?v=${version}"></script><noscript><a href="play.html">ゲームを起動</a></noscript></body></html>\n`;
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
 const entries=(await readJSON('auto-library.json')).entries;
 const base=await readFile(join(root,'index.html'),'utf8');const version=base.match(/Preview (\d+\.\d+\.\d+)/)?.[1];if(!version)throw Error('Missing release version');
 const parent=await readJSON('manifest.webmanifest'),baseIcons=parent.icons;
 const records=shortcutCatalog(entries),assets=await readJSON('offline-assets.json');
 for(const {id,title} of records){
  const dir='launch/'+id;await mkdir(join(root,dir),{recursive:true});
  let rgba;try{rgba=readGeneratedThumbnail(await readFile(join(root,'thumbnails',id+'.png')))}catch{}
  const icons=[];
  if(rgba){
   for(const maskable of [false,true])for(const size of [192,512]){
    const src=(maskable?'maskable-fill-':'icon-fill-')+size+'.png';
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
