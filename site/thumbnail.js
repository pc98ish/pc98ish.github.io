// A small pixel-art thumbnail of the actual guest framebuffer, never the surrounding UI.
export const THUMB_WIDTH=160,THUMB_HEIGHT=100;
export function thumbnailPixels(screen){
 const {width,height,rgba}=screen;
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||rgba?.length!==width*height*4)return null;
 const out=new Uint8Array(THUMB_WIDTH*THUMB_HEIGHT*4),scale=Math.min(THUMB_WIDTH/width,THUMB_HEIGHT/height);
 const w=Math.max(1,Math.round(width*scale)),h=Math.max(1,Math.round(height*scale)),ox=Math.floor((THUMB_WIDTH-w)/2),oy=Math.floor((THUMB_HEIGHT-h)/2);
 const counts=new Map();let dominant=0;
 for(let i=3;i<out.length;i+=4)out[i]=255;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const sx=Math.min(width-1,Math.floor((x+.5)*width/w)),sy=Math.min(height-1,Math.floor((y+.5)*height/h));
  const a=(sy*width+sx)*4,b=((y+oy)*THUMB_WIDTH+x+ox)*4;
  const r=rgba[a],g=rgba[a+1],bl=rgba[a+2];out[b]=r;out[b+1]=g;out[b+2]=bl;
  const key=(r>>4)*256+(g>>4)*16+(bl>>4),count=(counts.get(key)||0)+1;counts.set(key,count);if(count>dominant)dominant=count;
 }
 // Do not record black, solid-color, or nearly empty startup frames.
 return w*h-dominant>=Math.max(40,w*h*.008)?out:null;
}
export function canCaptureThumbnail({frames,archive,commandFrame,text,previousSample}){
 if(!Number.isFinite(frames)||frames-previousSample<120)return false;
 if(archive){
  if(!Number.isFinite(commandFrame)||frames-commandFrame<300||frames-commandFrame>5400)return false;
  const last=String(text||'').trimEnd().split(/\r?\n/).pop()?.trim()||'';
  if(/^[A-Z]:\\[^>]*>\s*$/i.test(last))return false;
 }else if(frames<600||frames>5400)return false;
 return true;
}
export const thumbId=id=>typeof id==='string'&&/^[a-z0-9][a-z0-9-]{0,79}$/.test(id);
export function validateThumbManifest(value){
 if(!Array.isArray(value))return new Set();
 return new Set(value.filter(thumbId));
}

// Score a playable title candidate, rejecting empty and mostly monochrome frames.
// The score rewards actual image detail rather than a large solid background.
export function thumbnailScore(rgba){
 if(!(rgba instanceof Uint8Array)||rgba.length!==THUMB_WIDTH*THUMB_HEIGHT*4)return 0;
 const counts=new Map();let largest=0;
 for(let i=0;i<rgba.length;i+=4){const key=(rgba[i]>>4)*256+(rgba[i+1]>>4)*16+(rgba[i+2]>>4);const count=(counts.get(key)||0)+1;counts.set(key,count);largest=Math.max(largest,count)}
 const meaningful=[...counts.values()].filter(n=>n>=8).length;
 const detail=THUMB_WIDTH*THUMB_HEIGHT-largest;
 return meaningful>=3&&detail>=120?detail+Math.min(meaningful,32)*60:0;
}
