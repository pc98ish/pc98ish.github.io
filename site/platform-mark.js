import {pcatArchive} from './pcat-support.js?v=0.1.88';
import {bundled} from './bundled.js?v=0.1.88';

export function platformFor(id,item,entry){
 if(item)return item.engine||'pc98';
 if(bundled[id]?.engine)return bundled[id].engine;
 return pcatArchive(entry?.path?.split('/').pop()||'')?'pcat':'pc98';
}

const marks={
 x68000:['X68000','#222835','1001001110/1001010000/0110010000/0110011100/0110010010/1001010010/1001001100'],
 amiga:['Amiga','#2445a5','0000110000/0001111000/0011001100/0011001100/0111111110/0110000110/1100000011'],
 pc98:['PC-98','#1655ae','0110001100/1001010010/1001010010/0111001100/0001010010/0001010010/0110001100'],
 pcat:['PC/AT','#087049','0111011111/1000100100/1000100100/1111100100/1000100100/1000100100/1000100100'],
 msx:['MSX1','#fff','10101110101/11101000101/10101110010/10100010101/10101110101'],
 pc6001:['PC-6001','#d85a00','1110001110/1001010000/1001010000/1110011100/1000010010/1000010010/1000001100'],
 apple2:['Apple II','#f9f7ed','0000000220/0000032200/0111030110/1111111111/1411111111/1411111111/1111111111/0111111110/0011001100']
};
export function platformMark(engine){
 const [name,bg,art]=marks[engine];
 const mark=document.createElement('span');
 mark.className='platform-mark';
 mark.title=name;
 mark.setAttribute('role','img');
 mark.setAttribute('aria-label',name);
 const ink=engine==='msx'?['','#16243b']:engine==='apple2'?['','#dc2534','#32823f','#65391c','#ffe4ca']:['','#fff'];
 const rows=art.split('/');
 const ns='http://www.w3.org/2000/svg';
 const svg=document.createElementNS(ns,'svg');
 svg.setAttribute('viewBox','0 0 12 11');
 svg.setAttribute('aria-hidden','true');
 svg.style.backgroundColor=bg;
 rows.forEach((row,y)=>[...row].forEach((pixel,x)=>{
  if(pixel==='0')return;
  const dot=document.createElementNS(ns,'rect');
  for(const [key,value] of Object.entries({x:x+(12-row.length)/2,y:y+(11-rows.length)/2,width:1,height:1,fill:ink[pixel]}))dot.setAttribute(key,value);
  svg.append(dot);
 }));
 mark.append(svg);
 return mark;
}
