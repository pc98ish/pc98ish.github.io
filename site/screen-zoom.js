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

 // Undo the canvas' object-fit letterboxing and the pinch/pan transform.
export function guestPoint(point,rect,zoom,imageWidth,imageHeight){
 if(!Number.isFinite(point.x)||!Number.isFinite(point.y)||rect.width<=0||rect.height<=0||imageWidth<=0||imageHeight<=0)return null;
 const fit=Math.min(rect.width/imageWidth,rect.height/imageHeight)*zoom.scale;
 if(!Number.isFinite(fit)||fit<=0)return null;
 const x=(point.x-rect.left-rect.width/2-zoom.x)/fit+imageWidth/2;
 const y=(point.y-rect.top-rect.height/2-zoom.y)/fit+imageHeight/2;
 if(x<0||x>=imageWidth||y<0||y>=imageHeight)return null;
 return {x:Math.floor(x),y:Math.floor(y)};
}

// A held, stationary finger is a temporary right click; the L/R toggle persists until game exit.
export function directButton(ms,right,enabled,cad){return enabled?(cad&&(ms>=450||right)?2:1):0}

// Suppress the host pointer only if both pointers are in the visible guest
// image. Letterbox margins and a guest pointer cropped by zoom are excluded.
export function chingHideHostCursor(point,rect,zoom,width,height,guest){
 const inRect=p=>p.x>=rect.left&&p.x<rect.left+rect.width&&p.y>=rect.top&&p.y<rect.top+rect.height;
 if(!point||!guest||!inRect(point)||!guestPoint(point,rect,zoom,width,height))return false;
 if(!Number.isFinite(guest.x)||!Number.isFinite(guest.y)||guest.x<0||guest.x>=width||guest.y<0||guest.y>=height)return false;
 const fit=Math.min(rect.width/width,rect.height/height)*zoom.scale;
 return inRect({x:rect.left+rect.width/2+zoom.x+(guest.x-width/2)*fit,y:rect.top+rect.height/2+zoom.y+(guest.y-height/2)*fit});
}
