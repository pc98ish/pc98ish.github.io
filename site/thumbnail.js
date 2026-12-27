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
 const counts=new Map();let largest=0,white=0,green=0,orange=0;
 for(let i=0;i<rgba.length;i+=4){const r=rgba[i],g=rgba[i+1],b=rgba[i+2];if(r>210&&g>210&&b>210)white++;if(g>100&&g>r+60&&g>b+60)green++;if(r>160&&g>40&&g<200&&b<80&&r>g+60)orange++;const key=(r>>4)*256+(g>>4)*16+(b>>4),count=(counts.get(key)||0)+1;counts.set(key,count);largest=Math.max(largest,count)}
 // The shared Bio_100% splash has a distinctive white/green/orange palette.
 // Use broad color coverage, not stored logo artwork or a fixed screenshot.
 const total=THUMB_WIDTH*THUMB_HEIGHT;if(white>total*.35&&green>total*.20&&orange>total*.025)return 0;
 const meaningful=[...counts.values()].filter(n=>n>=8).length;
 const detail=THUMB_WIDTH*THUMB_HEIGHT-largest;
 return meaningful>=3&&detail>=120?detail+Math.min(meaningful,32)*60:0;
}

// Capture only after real play. Mouse motion is throttled so a single swipe
// cannot count as dozens of independent actions. Random jitter avoids a fixed scene.
export function playThumbSession(){return {startedAt:null,actions:0,lastMotion:-Infinity,lastAction:-Infinity,eligibleAt:null,nextSample:0,samples:0,best:null,score:0,done:false}}
export function beginPlayThumb(s,now){if(s&&s.startedAt===null)s.startedAt=now}
export function notePlayThumb(s,type,data,now,random=Math.random){
 if(!s||s.done||s.startedAt===null)return;
 const motion=type==='mouseMove'&&(Math.abs(data.dx||0)+Math.abs(data.dy||0)>=4);
 const action=type==='key'&&data.on===true||type==='tap'||type==='text'&&!!data.text||type==='mouseTap'||type==='mouseButtons'&&!!data.buttons||type==='directMouse'||type==='chingTouch'||type==='cursorTap';
 if(!motion&&!action)return;
 if(motion){if(now-s.lastMotion<250)return;s.lastMotion=now}
 else if(now-s.lastAction<45)return;
 s.lastAction=now;s.actions++;
 if(s.actions>=8&&s.eligibleAt===null){s.eligibleAt=Math.max(s.startedAt+15000,now)+2500+random()*3500;s.nextSample=s.eligibleAt}
}
export function samplePlayThumb(s,screen,now){
 if(!s||s.done||s.eligibleAt===null||now<s.nextSample)return null;
 s.nextSample=now+1500;s.samples++;
 const pixels=thumbnailPixels(screen),score=thumbnailScore(pixels);
 if(score>s.score){s.best=pixels;s.score=score}
 if(s.samples>=3&&s.best){s.done=true;return s.best}
 if(s.samples>=5){s.samples=0;s.nextSample=now+4000}
 return null;
}
