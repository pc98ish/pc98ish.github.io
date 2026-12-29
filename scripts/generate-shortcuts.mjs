import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {shortcutCatalog,shortcutManifest,launcherHTML,playerHTML} from '../site/shortcut-core.js';
export {launcherHTML,playerHTML};
import {readGeneratedThumbnail,pngRGBA} from './thumbnail-image.mjs';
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
