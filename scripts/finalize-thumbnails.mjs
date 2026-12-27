import {readdir,readFile,writeFile} from 'node:fs/promises';
const root=new URL('../public/',import.meta.url);
const ids=(await readdir(new URL('thumbnails/',root))).filter(p=>/^[a-z0-9][a-z0-9-]*\.png$/.test(p)).map(p=>p.slice(0,-4)).sort();
await writeFile(new URL('thumbnails.json',root),JSON.stringify(ids)+'\n');
const url=new URL('offline-assets.json',root),assets=JSON.parse(await readFile(url,'utf8'));
await writeFile(url,JSON.stringify([...new Set([...assets,'thumbnails.json',...ids.map(id=>'thumbnails/'+id+'.png')])].sort())+'\n');
console.log('Thumbnails:',ids.join(', '));
