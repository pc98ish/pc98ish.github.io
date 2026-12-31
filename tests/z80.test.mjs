import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {machine} from '../site/z80/machine.js';
import {parseFile} from '../site/import-file.js';

const read=name=>readFile(new URL('../site/z80/'+name,import.meta.url));
const parse=(name,data,platform)=>parseFile({name,size:data.length,arrayBuffer:async()=>data},false,'',null,undefined,platform);
function cartridge(code){
 const data=new Uint8Array(16384);
 data.set([65,66,16,64]);data.set(code,16);
 return data;
}
test('MSX1 boots through C-BIOS and handles stick and keyboard release',async()=>{
 const data=cartridge([243,62,9,50,0,192,195,22,64]);
 const item=await parse('demo.ROM',data);
 assert.equal(item.engine,'msx');
 const m=await machine(item,read);
 for(let i=0;i<220;i++)m.step();
 assert.equal(m.p.ram[49152],9);
 m.key('ArrowUp',true);m.key('KeyZ',true);m.step();
 assert.equal(m.p.psg.joy,238);assert.equal(m.p.keys[8],223);
 m.release();m.step();assert.equal(m.p.psg.joy,255);assert.equal(m.p.keys[8],255);
});
test('PC-6001 AB cartridges can override .rom detection and write video memory',async()=>{
 const data=cartridge([243,62,32,50,0,128,62,80,50,0,130,195,27,64]);
 const item=await parse('demo.rom',data,'pc6001');
 assert.equal(item.engine,'pc6001');
 assert.equal((await parse('demo.p6rom',data)).engine,item.engine);
 const m=await machine(item,read);
 for(let i=0;i<80;i++)m.step();
 const {ram,off}=m.p.vdg.getVramPage();
 assert.equal(ram[off+512],80);
 await assert.rejects(parse('demo.p6',data));
 await assert.rejects(parse('demo.rom',new Uint8Array(16384)));
});
test('PC-6001 reads and runs a BASIC tape without manual commands',async()=>{
 const tape=Uint8Array.from([...Array(10).fill(211),...Buffer.from('HELLO '),255,255,10,0,149,34,72,73,34,...Array(15).fill(0)]);
 const m=await machine(await parse('demo.p6',tape),read);
 for(let i=0;i<220;i++)m.step();
 const {ram,off}=m.p.vdg.getVramPage();
 assert.match(Buffer.from(ram.slice(off+512,off+1024)).toString(),/RUN +HI +Ok/);
});
