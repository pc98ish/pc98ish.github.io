import {openArchive} from './archive-core.js';
import {makeFat12} from './fat.js';
export const JWC_REQUIRED='JW_CAD.EXE JW_CAD.DOC JW_CAD.HLP JWP.DOC JW_VER.DOC JW_MNU.DOC JW_OPT1.DAT JW_OPT1B.DAT JW_OPT1C.DAT JW_OPT1D.DAT JW_OPT2.DAT JW_OPT2B.DAT JW_OPT2C.DAT JW_OPT3.DAT JW_OPT3B.DAT JW_OPT3C.DAT JW_OPT3D.DAT DXF_HDR.DAT NEW_SMPL.JWP SAMPLE.JWF'.split(' ');
export const JWC_COMMAND='JWCSTART.BAT';
const driverHash='88e1ce25ea7d743ee787044450d7dfb5e092d174225edd2bdb3e4460d85b4264';
async function pick(archive,names){
 const result=[];
 for(const name of names){
  const matches=archive.entries.filter(e=>e.name.toUpperCase()===name);
  if(matches.length!==1)throw Error('必要なファイルがありません: '+name);
  result.push({name,data:await archive.get(matches[0].id)});
 }
 return result;
}
export async function prepareJwc(outer,readAuxiliary){
 const [innerFile]=await pick(outer,['JW_CAD.LZH']);
 const inner=await openArchive(innerFile.name,innerFile.data);
 let files;
 try{files=await pick(inner,JWC_REQUIRED)}finally{await inner.close()}
 const driver=await readAuxiliary('approved/CHING25.LZH');
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',driver)),x=>x.toString(16).padStart(2,'0')).join('');
 if(driver.length!==129496||hash!==driverHash)throw Error('マウスドライバ書庫の検証に失敗しました');
 const archive=await openArchive('CHING25.LZH',driver);
 try{files.push(...await pick(archive,['ZUMI.COM','MOUSE.DOC']))}finally{await archive.close()}
 files.push({name:JWC_COMMAND,data:new TextEncoder().encode('@echo off\r\nZUMI /x1 /y1 /n /a /0 /s\r\nJW_CAD\r\n')});
 return {bytes:makeFat12(files),filename:'jwc.hdm',kind:'fdd',archive:true,command:JWC_COMMAND};
}
