import test from 'node:test';
import assert from 'node:assert/strict';
import {makeFat12} from '../site/fat.js';
import {readRoot,drawings,drawingName,workFileName,workFiles,exportDrawings,importNewDrawings} from '../site/folder-sync.js';
const b=s=>new TextEncoder().encode(s);
const file=(name,s)=>({name,data:b(s)});
function fakeDir(initial={}){
 const files=new Map(Object.entries(initial).map(([k,v])=>[k,b(v)]));
 const handle=name=>({kind:'file',name,async getFile(){return new Blob([files.get(name)])},async createWritable(){let data;return {async write(d){data=d.slice()},async close(){files.set(name,data)},async abort(){}}}});
 return {files,async *entries(){for(const name of files.keys())yield [name,handle(name)]},async getFileHandle(name,{create=false}={}){if(!files.has(name)){if(!create)throw Object.assign(Error('missing'),{name:'NotFoundError'});files.set(name,new Uint8Array())}return handle(name)}};
}
test('FAT12 reader copies actual multi-cluster drawing bytes and never exports program files',()=>{
 const data=new Uint8Array(3500).map((_,i)=>i%251),disk=makeFat12([file('JW_CAD.EXE','exe'),{name:'PLAN.JWC',data},file('OUT.DXF','dxf')]);
 assert.deepEqual(readRoot(disk)[1].data,data);assert.deepEqual(drawings(disk).map(f=>f.name),['PLAN.JWC','OUT.DXF']);
 for(const n of ['../A.JWC','A/B.JWC','NUL.JWC','A.EXE','longfilename.JWC'])assert.equal(drawingName(n),false);
 const corrupt=disk.slice();corrupt[1024+4]^=1;assert.throws(()=>drawings(corrupt),/書き込み中/);
});
test('folder export creates real drawing files, overwrites only known content, never overwrites conflicts',async()=>{
 const dir=fakeDir({'plan.jwc':'unrelated','KEEP.TXT':'keep'}),known=new Map();
 let result=await exportDrawings(dir,[file('PLAN.JWC','mine'),file('NEW.JWC','new')],known);
 assert.deepEqual(result,{conflicts:['PLAN.JWC'],written:['NEW.JWC']});assert.deepEqual(dir.files.get('plan.jwc'),b('unrelated'));assert.ok(!dir.files.has('PLAN.JWC'));
 result=await exportDrawings(dir,[file('NEW.JWC','next')],known);assert.deepEqual(result.written,['NEW.JWC']);assert.deepEqual(dir.files.get('NEW.JWC'),b('next'));
 dir.files.set('NEW.JWC',b('changed outside'));result=await exportDrawings(dir,[file('NEW.JWC','third')],known);assert.deepEqual(result.conflicts,['NEW.JWC']);assert.deepEqual(dir.files.get('NEW.JWC'),b('changed outside'));assert.deepEqual(dir.files.get('KEEP.TXT'),b('keep'));
});
test('directory startup imports new drawings, preserves executables and differing virtual copies',async()=>{
 const dir=fakeDir({'NEW.JWC':'draw','old.jwc':'external','JW_CAD.EXE':'bad'}),disk=makeFat12([file('JW_CAD.EXE','original'),file('OLD.JWC','local')]);
 const result=await importNewDrawings(dir,disk);assert.equal(result.added,1);assert.deepEqual(result.conflicts,['OLD.JWC']);
 assert.deepEqual(readRoot(result.bytes),[file('JW_CAD.EXE','original'),file('OLD.JWC','local'),file('NEW.JWC','draw')]);
});

test('FreeDOS working disk imports and exports normal data without changing CAD filtering or real deletions',async()=>{
 const dir=fakeDir({'hello.bas':'10 PRINT 1','NOTES.TXT':'original','CON.TXT':'device','Long filename.txt':'skip'});
 const result=await importNewDrawings(dir,makeFat12([]),workFileName);
 assert.deepEqual(workFiles(result.bytes).map(f=>f.name),['HELLO.BAS','NOTES.TXT']);
 assert.deepEqual(drawings(result.bytes),[]);assert.equal(workFileName('NUL'),false);
 const out=await exportDrawings(dir,[file('NOTES.TXT','updated'),file('NEW.DAT','new')],result.known,workFileName);
 assert.deepEqual(out.written,['NOTES.TXT','NEW.DAT']);assert.deepEqual(dir.files.get('hello.bas'),b('10 PRINT 1'));
 dir.files.set('NOTES.TXT',b('external edit'));
 assert.deepEqual((await exportDrawings(dir,[file('NOTES.TXT','local edit')],result.known,workFileName)).conflicts,['NOTES.TXT']);
});
