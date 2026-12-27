import test from 'node:test';
import assert from 'node:assert/strict';
import {thumbnailPixels,thumbnailScore,canCaptureThumbnail,validateThumbManifest,THUMB_WIDTH,THUMB_HEIGHT} from '../site/thumbnail.js';
import {pngThumbnail} from '../scripts/thumbnail-image.mjs';
test('actual guest screen scales to a tiny PNG and skips solid startup frames',()=>{
 const width=640,height=400,rgba=new Uint8Array(width*height*4);assert.equal(thumbnailPixels({width,height,rgba}),null);
 for(let y=0;y<height;y++)for(let x=0;x<width/2;x++){const i=(y*width+x)*4;rgba[i]=255;rgba[i+3]=255}
 const p=thumbnailPixels({width,height,rgba});assert.equal(p.length,160*100*4);assert.deepEqual([...p.slice(0,4)],[255,0,0,255]);assert.deepEqual([...p.slice(159*4,160*4)],[0,0,0,255]);
 const png=pngThumbnail(p);assert.equal(png.readUInt32BE(16),THUMB_WIDTH);assert.equal(png.readUInt32BE(20),THUMB_HEIGHT);
});
test('manual archives cannot capture DOS startup or command prompt',()=>{
 const base={frames:800,archive:true,commandFrame:400,previousSample:650,text:''};
 assert.equal(canCaptureThumbnail(base),true);
 assert.equal(canCaptureThumbnail({...base,commandFrame:undefined}),false);
 assert.equal(canCaptureThumbnail({...base,frames:500}),false);
 assert.equal(canCaptureThumbnail({...base,text:'FreeDOS\nB:\\>'}),false);
 assert.equal(canCaptureThumbnail({...base,frames:6000}),false);
 assert.equal(canCaptureThumbnail({frames:610,archive:false,previousSample:400}),true);
});
test('default thumbnail manifest rejects injected paths',()=>{assert.deepEqual([...validateThumbManifest(['jwc','../a','ching','http://bad','abc/def'])],['jwc','ching'])});

test('automatic capture selects detailed colorful screens, not solid or monochrome frames',()=>{
 const rgba=new Uint8Array(THUMB_WIDTH*THUMB_HEIGHT*4);assert.equal(thumbnailScore(rgba),0);
 for(let i=0;i<rgba.length;i+=4){rgba[i+3]=255;if(i%12===0)rgba[i]=255;else if(i%12===4)rgba[i+1]=255}
 assert.ok(thumbnailScore(rgba)>0);
});
