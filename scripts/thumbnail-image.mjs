import {mkdirSync,writeFileSync} from 'node:fs';
import {deflateSync,inflateSync} from 'node:zlib';
import {thumbnailPixels,THUMB_WIDTH,THUMB_HEIGHT,thumbId} from '../site/thumbnail.js';
const u32=n=>{const b=Buffer.alloc(4);b.writeUInt32BE(n>>>0);return b};
function crc32(b){let c=0xffffffff;for(const v of b){c^=v;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0)}return (c^0xffffffff)>>>0}
function chunk(type,data){const b=Buffer.concat([Buffer.from(type),data]);return Buffer.concat([u32(data.length),b,u32(crc32(b))])}
export function pngThumbnail(rgba){return pngRGBA(rgba,THUMB_WIDTH,THUMB_HEIGHT)}
export function pngRGBA(rgba,width,height){
 if(rgba.length!==width*height*4)throw Error('Invalid RGBA size');
 const header=Buffer.concat([u32(width),u32(height),Buffer.from([8,6,0,0,0])]);
 const stride=width*4,scan=Buffer.alloc((stride+1)*height);
 for(let y=0;y<height;y++)scan.set(rgba.subarray(y*stride,(y+1)*stride),y*(stride+1)+1);
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),chunk('IDAT',deflateSync(scan)),chunk('IEND',Buffer.alloc(0))]);
}
export function writeThumbnail(id,screen){
 if(!thumbId(id))throw Error('Invalid thumbnail ID');
 const rgba=thumbnailPixels(screen);if(!rgba)return false;
 const dir=new URL('../public/thumbnails/',import.meta.url);mkdirSync(dir,{recursive:true});
 writeFileSync(new URL(id+'.png',dir),pngThumbnail(rgba));return true;
}

// Read only the small, filter-0 RGBA PNGs created by this module (build artifacts).
export function readGeneratedThumbnail(png){
 if(png.length<33||png.readUInt32BE(16)!==THUMB_WIDTH||png.readUInt32BE(20)!==THUMB_HEIGHT)return null;
 const chunks=[];let off=8;
 while(off+12<=png.length){const n=png.readUInt32BE(off),end=off+12+n;if(end>png.length)return null;const type=png.toString('ascii',off+4,off+8);if(type==='IDAT')chunks.push(png.subarray(off+8,off+8+n));off=end;if(type==='IEND')break}
 const stride=THUMB_WIDTH*4,scan=inflateSync(Buffer.concat(chunks),{maxOutputLength:(stride+1)*THUMB_HEIGHT});if(scan.length!==(stride+1)*THUMB_HEIGHT)return null;
 const rgba=new Uint8Array(stride*THUMB_HEIGHT);
 for(let y=0;y<THUMB_HEIGHT;y++){if(scan[y*(stride+1)]!==0)return null;rgba.set(scan.subarray(y*(stride+1)+1,(y+1)*(stride+1)),y*stride)}return rgba;
}

