import {t,msg} from './i18n.js?v=0.1.84';
import {archiveKind,byteSize,downloadName,looksBinary,decodeText,hexDump,MAX_ARCHIVE} from './archive-utils.js';
const $=id=>document.getElementById(id);
let worker=null,entries=[],archiveName='',active=null,preview=null,busy=false;
const dialog=$('archive-dialog'),fileInput=$('archive-file'),list=$('archive-list');
const status=message=>$('archive-status').textContent=msg(message);
function setBusy(value){
 busy=value;$('archive-zip').disabled=busy||!entries.length;
 $('archive-download').disabled=busy||active===null;
 for(const b of list.querySelectorAll('button'))b.disabled=busy;
}
function stop(){worker?.terminate();worker=null;busy=false}
function reset(){
 stop();entries=[];active=null;preview=null;archiveName='';
 list.replaceChildren();$('archive-detail').hidden=true;
 $('archive-name').textContent='';$('archive-info').textContent='';
 $('archive-zip').disabled=true;$('archive-download').disabled=true;
}
function choose(){fileInput.value='';fileInput.click()}
$('archive-open').onclick=()=>{reset();dialog.showModal();status('ダウンロードしたLZH・LHA・ZIPを選んでください。');choose()};
$('archive-choose').onclick=choose;
$('archive-close').onclick=()=>dialog.close();
dialog.addEventListener('close',reset);
fileInput.onchange=()=>{
 const file=fileInput.files?.[0];fileInput.value='';if(!file||!dialog.open)return;
 reset();archiveName=file.name;$('archive-name').textContent=archiveName;
 try{archiveKind(file.name);if(file.size>MAX_ARCHIVE)throw Error('書庫ファイルは64MBまでです。');
  const w=new Worker(new URL('./archive-worker.js?v=0.1.84',import.meta.url),{type:'module'});worker=w;
  setBusy(true);status('書庫を読み込んでいます…');
  w.onmessage=({data:m})=>{
   if(worker!==w)return;
   setBusy(false);
   if(m.type==='list'){
    entries=m.entries;$('archive-info').textContent=t('{0} ファイル · 解凍後 {1}',entries.length,byteSize(m.total));
    renderList();setBusy(false);status(entries.length?'ファイルを選ぶと中身を表示できます。':'書庫にファイルがありません。');
   }else if(m.type==='preview'){
    if(active!==m.id)return;preview={bytes:m.bytes,total:m.total};
    $('archive-preview-mode').value=looksBinary(m.bytes,entries[m.id].name)?'hex':'text';
    $('archive-encoding').value='auto';renderPreview();status('');
   }else if(m.type==='download'){
    saveBytes(m.bytes,downloadName(entries[m.id].name));status('保存を開始しました。');
   }else if(m.type==='zip'){
    saveBytes(m.bytes,downloadName(archiveName.replace(/\.(lzh|lha|zip)$/i,'')+'_extracted.zip'),'application/zip');status('ZIPの保存を開始しました。');
   }else if(m.type==='error'){
    if(m.operation==='open'){stop();entries=[];setBusy(false)}
    if(m.operation==='preview')$('archive-preview').textContent=msg('表示できません: '+m.message);
    status('処理できません: '+m.message);
   }
  };
  w.onerror=e=>{if(worker===w){reset();status('解凍処理が停止しました。別の書庫を選び直してください。')}};
  w.postMessage({type:'open',file});
 }catch(e){stop();setBusy(false);status(e.message)}
};
function renderList(){
 list.replaceChildren();
 for(const entry of entries){
  const b=document.createElement('button');b.type='button';b.className='archive-entry';
  b.setAttribute('aria-pressed',String(active===entry.id));
  const name=document.createElement('span');name.textContent=entry.name;
  const size=document.createElement('small');size.textContent=byteSize(entry.size);
  b.append(name,size);b.onclick=()=>select(entry.id);list.append(b);
 }
}
function select(id){
 if(busy||!worker)return;
 active=id;preview=null;
 $('archive-detail').hidden=false;$('archive-selected').textContent=entries[id].name;
 $('archive-preview').textContent=t('読み込み中…');$('archive-preview-info').textContent='';
 renderList();setBusy(true);status('選択したファイルを解凍しています…');
 worker.postMessage({type:'preview',id});
}
function renderPreview(){
 if(!preview)return;
 const {bytes,total}=preview,isHex=$('archive-preview-mode').value==='hex';
 $('archive-encoding').disabled=isHex;
 if(isHex){
  $('archive-preview').textContent=hexDump(bytes)||t('（空のファイル）');
  $('archive-preview-info').textContent=t('{0} / {1} を16進数表示',byteSize(Math.min(total,4096)),byteSize(total));
 }else{
  const {text,encoding}=decodeText(bytes,$('archive-encoding').value);
  $('archive-preview').textContent=text||t('（空のファイル）');
  $('archive-preview-info').textContent=t('{0} を表示',(encoding==='shift_jis'?'Shift-JIS':encoding.toUpperCase())+' · '+byteSize(bytes.length)+' / '+byteSize(total));
 }
}
$('archive-preview-mode').onchange=renderPreview;
$('archive-encoding').onchange=renderPreview;
$('archive-download').onclick=()=>{if(busy||active===null||!worker)return;setBusy(true);status('ファイルを解凍しています…');worker.postMessage({type:'download',id:active})};
$('archive-zip').onclick=()=>{if(busy||!entries.length||!worker)return;setBusy(true);status('まとめてZIPを作成しています…');worker.postMessage({type:'zip'})};
function saveBytes(bytes,name,type='application/octet-stream'){
 const url=URL.createObjectURL(new Blob([bytes],{type})),a=document.createElement('a');
 a.href=url;a.download=name;document.body.append(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),60000);
}

// The archive utility is kept off the game list; it can be opened directly.
if(new URL(location.href).searchParams.get('archive')==='1'){
 reset();dialog.showModal();status('LZH・LHA・ZIPを選んでください。');
}

