// Zoom offsets are measured from the center of the untransformed display.
export const initialZoom=()=>({scale:1,x:0,y:0});
export function constrainZoom(state,width,height,imageWidth,imageHeight){
 const scale=Math.max(1,Math.min(4,state.scale));
 const fit=Math.min(width/Math.max(1,imageWidth),height/Math.max(1,imageHeight));
 const xLimit=Math.max(0,(imageWidth*fit*scale-width)/2);
 const yLimit=Math.max(0,(imageHeight*fit*scale-height)/2);
 return {scale,x:Math.max(-xLimit,Math.min(xLimit,state.x)),y:Math.max(-yLimit,Math.min(yLimit,state.y))};
}
export function gestureZoom(start,from,to,width,height,imageWidth,imageHeight){
 const scale=Math.max(1,Math.min(4,start.scale*(from.distance>0?to.distance/from.distance:1)));
 const ratio=scale/start.scale;
 return constrainZoom({scale,x:to.x-ratio*(from.x-start.x),y:to.y-ratio*(from.y-start.y)},width,height,imageWidth,imageHeight);
}
