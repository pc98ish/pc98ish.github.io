import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {makeFat12} from '../site/fat.js';
import {readRoot} from '../site/folder-sync.js';
const b=s=>new TextEncoder().encode(s);
test('workstation keeps game boot disk unchanged, installs licensed VZ and generates working menu scripts',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'pc98-work-'));
 try{
  for(const name of ['public/bundled','public/licenses','vz-upstream/VZ-PC98'])await mkdir(join(dir,name),{recursive:true});
  const original=makeFat12([{name:'KERNEL.SYS',data:b('kernel')},{name:'COMMAND.COM',data:b('shell')},{name:'AUTOEXEC.BAT',data:b('@ECHO OFF\r\n')}]);
  await writeFile(join(dir,'public/bundled/freedos.hdm'),original);
  await writeFile(join(dir,'vz-upstream/VZ-PC98/VZ.COM'),b('fixture program'));
  await writeFile(join(dir,'vz-upstream/VZ-PC98/VZ.DEF'),b('fixture config'));
  await writeFile(join(dir,'vz-upstream/LICENSE'),b('fixture license'));
  execFileSync(process.execPath,[fileURLToPath(new URL('../scripts/make-freedos-work.mjs',import.meta.url))],{cwd:dir});
  assert.deepEqual(new Uint8Array(await readFile(join(dir,'public/bundled/freedos.hdm'))),original);
  const work=new Uint8Array(await readFile(join(dir,'public/bundled/freedos-work.hdm')));
  assert.deepEqual(work.slice(0,1024),original.slice(0,1024));
  const files=new Map(readRoot(work).map(f=>[f.name,new TextDecoder().decode(f.data)]));
  assert.equal(files.get('VZ.COM'),'fixture program');assert.equal(files.get('VZ-LIC.TXT'),'fixture license');
  assert.ok(files.get('AUTOEXEC.BAT').includes('CALL A:\\MENU.BAT'));
  assert.ok(files.get('MENU.BAT').includes('2. VZ Editor'));
  assert.ok(files.get('2.BAT').includes('B:\r\nA:\\VZ.COM'));
 }finally{await rm(dir,{recursive:true,force:true})}
});

test('FreeDOS shows the B drive mapping without exposing an invented absolute path',async()=>{
 const app=await readFile(new URL('../site/app.js',import.meta.url),'utf8');
 const html=await readFile(new URL('../site/index.html',import.meta.url),'utf8');
 assert.ok(html.includes('id="work-folder-location"'));
 assert.ok(app.includes("location.hidden=profileId!=='freedos'"));
 assert.ok(app.includes("workHandle.name"));
 assert.ok(app.includes("（フォルダ未設定）"));
 assert.ok(app.includes("$('work-folder-location').onclick="));
});
