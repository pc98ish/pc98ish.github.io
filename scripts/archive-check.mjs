// Run after the website's pinned decompression libraries have been assembled.
import assert from 'node:assert/strict';
import {openArchive} from '../public/archive-core.js';
const enc=new TextEncoder();
const data=Uint8Array.of(0x93,0xfa,0x96,0x7b,0x8c,0xea,13,10);
function crc16(bytes){let crc=0;for(const b of bytes){crc^=b;for(let i=0;i<8;i++)crc=(crc&1)?(crc>>>1)^0xa001:crc>>>1}return crc}
function member(filename,original,packed=original,method='-lh0-'){
 const name=enc.encode(filename),header=new Uint8Array(24+name.length),view=new DataView(header.buffer);
 header[0]=header.length-2;header.set(enc.encode(method),2);
 view.setUint32(7,packed.length,true);view.setUint32(11,original.length,true);
 header[19]=0x20;header[20]=0;header[21]=name.length;header.set(name,22);view.setUint16(22+name.length,crc16(original),true);
 header[1]=header.slice(2).reduce((a,b)=>(a+b)&255,0);
 const out=new Uint8Array(header.length+packed.length);out.set(header);out.set(packed,header.length);return out;
}
// A valid LH5 block of 64 identical literals (single-symbol Huffman trees).
const bits=[[64,16],[0,5],[0,5],[0,9],[65,9],[0,4],[0,4]].map(([v,n])=>v.toString(2).padStart(n,'0')).join('');
const padded=bits.padEnd(Math.ceil(bits.length/8)*8,'0');
const packed=Uint8Array.from(padded.match(/.{8}/g),x=>parseInt(x,2));
const repeated=new Uint8Array(64).fill(65);
const files=[member('README.TXT',data),member('TEST.TXT',repeated,packed,'-lh5-')];
const lzh=new Uint8Array(files.reduce((n,f)=>n+f.length,1));let offset=0;
for(const f of files){lzh.set(f,offset);offset+=f.length}
const input=await openArchive('TEST.LZH',lzh);
try{
 assert.equal(input.entries.length,2);
 assert.equal(input.entries[0].name,'README.TXT');assert.equal(input.entries[0].size,data.length);
 assert.deepEqual(await input.get(0),data);assert.deepEqual(await input.get(1),repeated);
 assert.deepEqual(await input.get(0),data); // previewing does not consume the file
 const zip=await input.zip(),output=await openArchive('TEST.ZIP',zip);
 try{assert.equal(output.entries[0].name,'README.TXT');assert.deepEqual(await output.get(0),data);assert.deepEqual(await output.get(1),repeated)}finally{await output.close()}
 console.log('LZH -lh0-/-lh5- extraction, repeated reads and ZIP conversion verified');
}finally{await input.close()}
