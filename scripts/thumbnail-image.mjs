import {mkdirSync,writeFileSync} from 'node:fs';
import {deflateSync} from 'node:zlib';
import {thumbnailPixels,THUMB_WIDTH,THUMB_HEIGHT,thumbId} from '../site/thumbnail.js';
const u32=n=>{const b=Buffer.alloc(4);b.writeUInt32BE(n>>>0);return b};
function crc32(b){let c=0xffffffff;for(const v of b){c^=v;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0)}return (c^0xffffffff)>>>0}
function chunk(type,data){const b=Buffer.concat([Buffer.from(type),data]);return Buffer.concat([u32(data.length),b,u32(crc32(b))])}
export function pngThumbnail(rgba){
 const header=Buffer.concat([u32(THUMB_WIDTH),u32(THUMB_HEIGHT),Buffer.from([8,6,0,0,0])]);
 const stride=THUMB_WIDTH*4,scan=Buffer.alloc((stride+1)*THUMB_HEIGHT);
 for(let y=0;y<THUMB_HEIGHT;y++)scan.set(rgba.subarray(y*stride,(y+1)*stride),y*(stride+1)+1);
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),chunk('IDAT',deflateSync(scan)),chunk('IEND',Buffer.alloc(0))]);
}
export function writeThumbnail(id,screen){
 if(!thumbId(id))throw Error('Invalid thumbnail ID');
 const rgba=thumbnailPixels(screen);if(!rgba)return false;
 const dir=new URL('../public/thumbnails/',import.meta.url);mkdirSync(dir,{recursive:true});
 writeFileSync(new URL(id+'.png',dir),pngThumbnail(rgba));return true;
}
