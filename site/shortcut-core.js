// Stable IDs and per-game entry URLs. Never treat a game ID as an arbitrary URL.
export const shortcutId=id=>typeof id==='string'&&/^[a-z0-9][a-z0-9-]{0,79}$/.test(id)&&id!=='boot';
export function gameLink(id){return shortcutId(id)?'./?game='+encodeURIComponent(id):null}
export function installLink(id){return shortcutId(id)?'./launch/'+encodeURIComponent(id)+'/?install=1':null}
export function directGame(url){const id=new URL(url,'https://pc98ish.github.io/').searchParams.get('game');return shortcutId(id)?id:null}
export function installMode(url,standalone=false){return !standalone&&new URL(url,'https://pc98ish.github.io/').searchParams.get('install')==='1'}
export function shortcutManifest(id,title,icons){
 if(!shortcutId(id)||typeof title!=='string'||!title.trim())throw Error('Invalid shortcut');
 return {id:'/launch/'+id+'/',name:title,short_name:title,start_url:'./play.html',scope:'./',display:'standalone',theme_color:'#172235',background_color:'#f5f4ef',icons};
}
export function shortcutCatalog(entries,boot,bundled){
 const records=new Map();
 for(const e of entries)if(shortcutId(e.id)&&typeof e.title==='string'&&e.title.trim())records.set(e.id,{id:e.id,title:e.title});
 for(const id of ['microef','starchase','numberdash','freedos','basic','elks'])if(boot?.[id]===true&&bundled[id]&&!records.has(id))records.set(id,{id,title:bundled[id].title});
 return [...records.values()];
}
