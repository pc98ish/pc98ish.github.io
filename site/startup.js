// An embedded browser may leave IndexedDB or a fetch pending indefinitely.
export function withDeadline(promise,ms,message='応答がありません'){
 let timer;
 return Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error(message)),ms)})]).finally(()=>clearTimeout(timer));
}
export async function jsonWithDeadline(url,timeout=6000,fetcher=fetch){
 const controller=new AbortController();
 try{
  return await withDeadline((async()=>{
   const response=await fetcher(url,{cache:'no-store',signal:controller.signal});
   if(!response.ok)throw Error('一覧を取得できません: '+response.status);
   return response.json();
  })(),timeout,'一覧取得がタイムアウトしました');
 }finally{controller.abort()}
}
