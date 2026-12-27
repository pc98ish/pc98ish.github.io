export const catalog=[
 ['superdepth','Super Depth','Bio_100% · DEPTH100.LZH',['DEPTH100'],['DEPTH.EXE'],'super-depth'],
 ['car2','Car II GRANDPRIX','Bio_100% · C2GP100.LZH',['C2GP100'],['C2GP.EXE'],'carii-grandprix'],
 ['kanimiso','蟹味噌','Bio_100% · KANI123.LZH',['KANI123'],['KANI.EXE'],'kanimiso'],
 ['nyahax93',"NyaHaX'93",'Bio_100% · NX93_100 / NX93_110',['NX93_100','NX93_110'],['NX93.EXE'],'nyahax93'],
 ['goggle2','GOGGLE-II','Bio_100% · GGL2_100.LZH',['GGL2_100'],['GGL2.EXE','GOGGLE2.EXE'],'goggle2','https://www.vector.co.jp/soft/dl/dos/game/se000069.html'],
 ['sc','Stardust Chaser','Bio_100% · SC098.LZH',['SC098'],['SC.EXE'],'','https://www.vector.co.jp/soft/dl/dos/game/se000078.html'],
 ['viper','Viper','Bio_100% · VIPER083.LZH',['VIPER083'],['VIPER.EXE'],'','https://www.vector.co.jp/soft/dl/dos/game/se002174.html'],
 ['snowwars',"metys’s SnowWars",'Bio_100% · METYS100.LZH',['METYS100','METYS'],['METYS.EXE'],'snowwars'],
 ['train','GO!GO! うさちゃん列車','PC-98 · パズル',[],[],'','https://www.vector.co.jp/magazine/special/pc98/','作品紹介'],
 ['blocken',"BLOCKEN'S SPECTER",'PC-98 · アクション',['BSA'],['BSA.EXE'],'','https://www.vector.co.jp/soft/dl/dos/game/se017726.html']
].map(([id,title,description,archives,commands,slug,url,label])=>({id,title,description,archives,commands,info:slug?'https://fonts.pronama.jp/bio100/games/'+slug:'',url,label}));
export const names=Object.fromEntries(catalog.map(g=>[g.id,g.title]));
export function recognize(name){
 const m=String(name).match(/^(.+?)(?: \(\d+\))?\.(?:lzh|lha|zip)$/i);
 return m?catalog.find(g=>g.archives.includes(m[1].toUpperCase()))?.id||'':'';
}
export function chooseCommand(commands,id){
 const preferred=catalog.find(g=>g.id===id)?.commands||[];
 const exact=preferred.filter(c=>commands.includes(c));
 return exact.length===1?exact[0]:commands.length===1?commands[0]:null;
}
export function flatNames(entries){
 const parts=entries.map(e=>e.name.replace(/\\/g,'/').split('/'));
 if(parts.some(p=>p.some(s=>!s||s==='.'||s==='..'||s.includes(':'))))throw Error('安全でないファイル名です');
 if(parts.every(p=>p.length===2&&p[0]===parts[0][0]))parts.forEach(p=>p.shift());
 if(parts.some(p=>p.length!==1))throw Error('複数階層の書庫は未対応です');
 const names=parts.map(p=>p[0]), unique=new Set(names.map(s=>s.toUpperCase()));
 if(unique.size!==names.length)throw Error('同じ名前のファイルがあります');
 return names;
}
