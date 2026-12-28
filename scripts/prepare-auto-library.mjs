import {readFile,writeFile,readdir,rm} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {buildCatalog} from './catalog-registry.mjs';
import {bundled} from '../site/bundled.js';
import {parseFile} from '../public/import-file.js';
const root='public';
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const config=JSON.parse(await readFile(join(root,'approved-packages.json'),'utf8'));
const bootStatus=JSON.parse(await readFile(join(root,'bundled/boot-status.json'),'utf8'));
const entries=await buildCatalog(config,bootStatus,path=>readFile(join(root,path)));
const publishEntries=config.entries.filter(e=>e.publish!==false);
const approvedEntries=entries.filter(e=>e.type==='archive');
// Exclude pending and unlisted archives from the staged Pages artifact only.
// Source archives and existing local registrations are never deleted.
const approvedFiles=new Set(approvedEntries.map(e=>e.path.split('/').pop()));
for(const file of await readdir(join(root,'approved'),{withFileTypes:true}))
 if(!file.isFile()||!approvedFiles.has(file.name))await rm(join(root,'approved',file.name),{recursive:true,force:true});
await writeFile(join(root,'approved-packages.json'),JSON.stringify({schema:1,entries:publishEntries},null,2)+'\n');
for(const e of approvedEntries){
 const bytes=await readFile(join(root,e.path));
 if(bytes.length!==e.size||sha(bytes)!==e.sha256)throw Error('Approved original archive checksum mismatch: '+e.id);
 const parsed=await parseFile(new File([bytes],e.path.split('/').pop()),false,e.id,e.command,async p=>new Uint8Array(await readFile(join(root,p))));
 if(!parsed.archive)throw Error('Approved package is not a DOS executable archive: '+e.id);
}
await writeFile(join(root,'auto-library.json'),JSON.stringify({schema:1,entries},null,2)+'\n');
// Offline shell: only app/engine assets and existing approved built-ins, not arbitrary archives.
async function walk(dir){
 const out=[];
 for(const d of await readdir(join(root,dir),{withFileTypes:true})){
  const path=dir+'/'+d.name;
  if(d.isDirectory())out.push(...await walk(path));
  else if(/\.(js|wasm|bmp)$/.test(path))out.push(path);
 }
 return out;
}
const appFiles=(await readdir(root,{withFileTypes:true})).filter(e=>e.isFile()&&/\.(js|css|webmanifest|png)$/.test(e.name)).map(e=>e.name);
// Internal tests still use these fixtures before staging. Publish/cache only
// registered built-ins and the FreeDOS dependency required by archive imports.
const builtinAssets=new Set(['freedos.hdm']);
for(const e of entries){
 if(e.type==='builtin'||e.type==='disk'){
  const spec=bundled[e.id];
  builtinAssets.add(spec.disk);
  if(spec.data)builtinAssets.add(spec.data);
 }
}
const testAssets=new Set(Object.values(bundled).flatMap(a=>[a.disk,a.data].filter(Boolean)));
for(const file of testAssets)if(!builtinAssets.has(file))await rm(join(root,'bundled',file),{force:true});
const visibleIds=new Set(entries.map(e=>e.id));
for(const file of await readdir(join(root,'thumbnails')))if(file.endsWith('.png')&&!visibleIds.has(file.slice(0,-4)))await rm(join(root,'thumbnails',file),{force:true});
const assets=['index.html','auto-library.json',...appFiles,...await walk('engine'),...await walk('deps'),...Array.from(builtinAssets,f=>'bundled/'+f),'bundled/boot-status.json'];
await writeFile(join(root,'offline-assets.json'),JSON.stringify([...new Set(assets)].sort())+'\n');
console.log('Auto-install packages:',entries.map(e=>e.id).join(', '));

