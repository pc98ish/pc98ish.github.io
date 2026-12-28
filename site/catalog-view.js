// Build a single playable catalog, preferring the user's existing disk data.
import {allCatalog} from './game-catalog.js?v=0.1.56';
import {bundled} from './bundled.js';
const known=new Map(allCatalog.map(g=>[g.id,g]));
const builtinGroups={microef:'games',starchase:'games',numberdash:'games',freedos:'os',basic:'os',elks:'os'};
const descriptions={microef:'森を守るミニゲーム',starchase:'方向キーで星を集める',numberdash:'数字を合わせるパズル',freedos:'DOSコマンド',basic:'プログラミング',elks:'小型Linux系OS'};
const confirmedDefaults={starchase:true,numberdash:true,freedos:true};
export function playableCatalog(items,entries,bootStatus=confirmedDefaults){
 const result=[],seen=new Set();
 // null means no validated list is available (legacy offline fallback).
 const packages=new Map((entries??[]).map(e=>[e.id,e]));
 function include(id,group,description=''){
  if(seen.has(id)||id==='boot')return;
  const item=items.get(id),entry=packages.get(id),built=builtinGroups[id]&&bootStatus[id]===true?bundled[id]:null;
  // A downloaded default is a saved disk, not a permanent catalog entry.
  // Keep the disk unchanged; a successful current list controls its visibility.
  if(item?.autoInstalled===true&&entries!==null&&!entry&&!built)return;
  const source=item?'local':entry?'package':built?'bundled':null;
  if(!source)return;
  seen.add(id);
  // Local storage alone is not evidence of manual registration: default downloads are stored there too.
  const origin=item&&item.autoInstalled!==true?'manual':'default';
  result.push({id,group,title:(item||entry||built).title,description,source,origin});
 }
 for(const g of allCatalog)if(!g.utility)include(g.id,/^(PC-98|PC\/AT) ·/.test(g.description)?'games':'bio',g.description);
 for(const id of ['microef','starchase','numberdash'])include(id,'games',descriptions[id]);
 for(const g of allCatalog)if(g.utility)include(g.id,'utility',g.description);
 for(const id of ['freedos','basic','elks'])include(id,'os',descriptions[id]);
 for(const entry of entries??[])if(!known.has(entry.id))include(entry.id,'games');
 for(const item of items.values())if(!known.has(item.id))include(item.id,builtinGroups[item.id]||'games');
 return result;
}

// Delete only a manually registered local disk, and only after persistent deletion succeeds.
export async function removeManualRegistration(items,id,deleteStored){
 const item=items.get(id);
 if(!item||id==='boot'||item.autoInstalled===true)return false;
 await deleteStored(id);items.delete(id);return true;
}


// An explicit local import may restore a hidden automatic copy as a manual
// registration without replacing the saved disk or its settings.
export async function restoreManualRegistration(items,id,entries,persist){
 const item=items.get(id);
 if(!item||item.autoInstalled!==true||!Array.isArray(entries)||entries.some(e=>e.id===id))return item;
 const updated={...item,autoInstalled:false};
 await persist(updated);
 items.set(id,updated);
 return updated;
}
