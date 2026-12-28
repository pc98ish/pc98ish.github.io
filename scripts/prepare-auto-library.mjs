import {readFile,writeFile,readdir,rm} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {validateAutoManifest} from '../site/auto-library.js';
import {parseFile} from '../public/import-file.js';
const root='public';
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const config=JSON.parse(await readFile(join(root,'approved-packages.json'),'utf8'));
if(config.schema!==1||!Array.isArray(config.entries))throw Error('Invalid approved package registry');
const entries=[];
for(const [id,title] of [['starchase','Star Chase'],['numberdash','Number Dash']]){
 const path='bundled/'+id+'.hdm',bytes=await readFile(join(root,path));
 entries.push({id,title,type:'disk',path,size:bytes.length,sha256:sha(bytes),permission:'PC98ish original game'});
}
// Original archives are supplied and reviewed separately. Never fetch them from the web.
validateAutoManifest({schema:1,entries:[...entries,...config.entries]});
const publishEntries=config.entries.filter(e=>e.publish!==false);
// Exclude pending and unlisted archives from the staged Pages artifact only.
// Source archives and existing local registrations are never deleted.
const approvedFiles=new Set(publishEntries.map(e=>e.path.split('/').pop()));
for(const file of await readdir(join(root,'approved'),{withFileTypes:true}))
 if(!file.isFile()||!approvedFiles.has(file.name))await rm(join(root,'approved',file.name),{recursive:true,force:true});
await writeFile(join(root,'approved-packages.json'),JSON.stringify({schema:1,entries:publishEntries},null,2)+'\n');
for(const e of publishEntries){
 if(e.type!=='archive')throw Error('Approved package registry is for original archives only');
 const bytes=await readFile(join(root,e.path));
 if(bytes.length!==e.size||sha(bytes)!==e.sha256)throw Error('Approved original archive checksum mismatch: '+e.id);
 const parsed=await parseFile(new File([bytes],e.path.split('/').pop()),false,e.id,e.command,async p=>new Uint8Array(await readFile(join(root,p))));
 if(!parsed.archive)throw Error('Approved package is not a DOS executable archive: '+e.id);
 entries.push(e);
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
const assets=['index.html','auto-library.json',...appFiles,...await walk('engine'),...await walk('deps'),'bundled/freedos.hdm','bundled/elks.hdm','bundled/microef.bas','bundled/hello98.hdm','bundled/starchase.hdm','bundled/numberdash.hdm','bundled/boot-status.json'];
await writeFile(join(root,'offline-assets.json'),JSON.stringify([...new Set(assets)].sort())+'\n');
console.log('Auto-install packages:',entries.map(e=>e.id).join(', '));

