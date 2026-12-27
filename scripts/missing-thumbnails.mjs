// Generate thumbnails for newly approved original archives without a bespoke game test.
// A failed, slow, text-only or unsuitable title must never prevent the website from publishing.
import {readFile,unlink} from 'node:fs/promises';
import {PC98} from '../public/engine/dist/index.js';
import {parseFile} from '../public/import-file.js';
import {validateAutoManifest} from '../public/auto-library.js';
import {thumbnailPixels,thumbnailScore} from '../site/thumbnail.js';
import {writeThumbnail,readGeneratedThumbnail} from './thumbnail-image.mjs';
const root=new URL('../public/',import.meta.url);
const read=async path=>new Uint8Array(await readFile(new URL(path,root)));
const entries=validateAutoManifest(JSON.parse(await readFile(new URL('auto-library.json',root),'utf8')));
const boot=await read('bundled/freedos.hdm');
for(const e of entries.filter(x=>x.type==='archive')){
 const png=new URL('thumbnails/'+e.id+'.png',root);
 try{const existing=readGeneratedThumbnail(await readFile(png));if(thumbnailScore(existing)>0)continue;await unlink(png)}catch{}
 try{
  const item=await parseFile(new File([await read(e.path)],e.path.split('/').pop()),false,e.id,e.command,read);
  if(item.engine==='pcat')continue;
  const pc=await PC98.create({config:{cpu:'i286',clockMultiple:4,soundBoard:'86'}});
  pc.insertDisk('fdd',0,'freedos.hdm',boot);pc.insertDisk('fdd',1,item.filename,item.bytes);pc.reset();
  let commandFrame=-1,best=null,bestScore=0;
  for(let i=0;i<9000;i+=30){
   pc.runFrames(30);pc.drainAudio();
   if(commandFrame<0&&/[A-Z]:\\>/i.test(pc.textScreen())){
    commandFrame=pc.frames;pc.typeText('B:\n'+e.command+'\n');
   }
   if(commandFrame<0||pc.frames-commandFrame<1200||i%120!==0)continue;
   const last=pc.textScreen().trimEnd().split(/\r?\n/).pop()?.trim()||'';
   if(/^[A-Z]:\\[^>]*>\s*$/i.test(last))continue;
   const screen=pc.screen(),rgba=thumbnailPixels(screen),score=thumbnailScore(rgba);
   if(score>bestScore){bestScore=score;best={width:screen.width,height:screen.height,rgba:screen.rgba.slice()}}
  }
  if(best&&writeThumbnail(e.id,best))console.log('Automatic thumbnail:',e.id,bestScore);
  else console.warn('Thumbnail deferred until first play:',e.id);
 }catch(error){console.warn('Thumbnail deferred until first play:',e.id,error.message)}
}
