// PC-98 standard 80 x 25 text mode. Match the visible hardware cursor, not a
// guessed position from the input buffer (the guest owns editing and wrapping).
export function guestCell(point,rect,zoom,imageWidth,imageHeight){
 if(imageWidth!==640||imageHeight!==400||rect.width<=0||rect.height<=0)return null;
 const fit=Math.min(rect.width/imageWidth,rect.height/imageHeight)*zoom.scale;
 const x=(point.x-rect.left-rect.width/2-zoom.x)/fit+imageWidth/2;
 const y=(point.y-rect.top-rect.height/2-zoom.y)/fit+imageHeight/2;
 if(x<0||x>=imageWidth||y<0||y>=imageHeight)return null;
 return {col:Math.floor(x/8),row:Math.floor(y/16)};
}
function rgb(data,offset){return (data[offset]<<16)|(data[offset+1]<<8)|data[offset+2]}
function bright(color){return Math.max(color>>16,(color>>8)&255,color&255)>=96}
export function visibleCursor(screen,row,line){
 if(screen.width!==640||screen.height!==400||!Number.isInteger(row)||row<0||row>=25||typeof line!=='string'||!/^[\x20-\x7e]*$/.test(line))return null;
 const candidates=[];
 for(let col=0;col<=Math.min(line.length,79);col++){
  const counts=new Map();let bottomRows=0;
  for(let y=0;y<16;y++){
   let first=null,solid=true;
   for(let x=0;x<8;x++){
    const color=rgb(screen.rgba,((row*16+y)*640+col*8+x)*4);
    counts.set(color,(counts.get(color)||0)+1);
    if(x===0)first=color;else if(color!==first)solid=false;
   }
   if(y>=13&&solid&&bright(first))bottomRows++;
  }
  const block=[...counts].some(([color,n])=>bright(color)&&n>=80);
  // An underline cursor at the end of a line is safe to distinguish from
  // typed underscores; do not guess on an occupied cell in underline mode.
  if(block||(bottomRows>=2&&(line[col]===undefined||line[col]===' ')))candidates.push(col);
 }
 return candidates.length===1?candidates[0]:null;
}
export function cursorStep(screen,text,target,previous=null){
 const line=text.split(/\r?\n/)[target.row];
 if(line===undefined||!Number.isInteger(target.col)||target.col<0||target.col>=80)return null;
 const col=visibleCursor(screen,target.row,line);
 if(col===null||previous!==null&&col!==previous||col===target.col)return null;
 const end=Math.min(line.trimEnd().length,79);
 const destination=Math.min(target.col,Math.max(end,col));
 if(destination===col)return null;
 const direction=destination>col?1:-1;
 return {key:direction>0?'ArrowRight':'ArrowLeft',expected:col+direction};
}
