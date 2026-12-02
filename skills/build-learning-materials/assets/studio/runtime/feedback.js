'use strict';
(()=>{
 const key='learning-materials:'+window.LESSON.id+':'+window.LESSON.revision+':feedback';
 const prefix=key+':entry:', entries=new Map(), $=s=>document.querySelector(s);
 const dialog=$('#feedback-dialog');
 const valid=e=>e&&typeof e.text==='string'&&typeof e.section==='string';
 function status(code,text){$('#feedback-status').dataset.code=code;$('#feedback-status').textContent=text;}
 function refresh(){
  let failed=false;
  const attempt=fn=>{try{fn();}catch(error){failed=true;}};
  attempt(()=>{
   const raw=localStorage.getItem(key);
   if(raw){const old=JSON.parse(raw);if(!Array.isArray(old))throw Error();old.forEach((e,i)=>{if(valid(e))entries.set('legacy:'+i,e);else failed=true;});}
  });
  try{
   for(let i=0;i<localStorage.length;i++){
    const name=localStorage.key(i);if(!name?.startsWith(prefix))continue;
    attempt(()=>{
    const value=JSON.parse(localStorage.getItem(name));if(!valid(value)||typeof value.id!=='string'||name!==prefix+value.id)throw Error();
    entries.set(value.id,value);
    });
   }
  }catch(error){failed=true;}
  if(failed)status('STORAGE_READ_FAILED','일부 저장 기록을 읽지 못했습니다. 원본은 유지하며 현재 의견은 파일로 내보낼 수 있습니다.');
 }
 function draw(){const list=$('#feedback-list');list.replaceChildren(...[...entries.values()].map(e=>{const li=document.createElement('li');li.textContent=`${e.section} · ${e.category||''}: ${e.text}`;return li;}));$('#feedback-count').textContent=entries.size+'개 의견';}
 function open(section){refresh();draw();$('#feedback-section').value=section||'전체';dialog.showModal();$('#feedback-text').focus();}
 document.querySelectorAll('[data-feedback]').forEach(b=>b.onclick=()=>open(b.dataset.feedback));
 window.addEventListener('storage',event=>{if(event.key===null||event.key===key||event.key?.startsWith(prefix)){refresh();draw();}});
 $('#feedback-close').onclick=()=>dialog.close();
 $('#feedback-save').onclick=()=>{
  const text=$('#feedback-text').value.trim();if(!text){status('EMPTY_FEEDBACK','의견을 입력해 주세요.');return;}
  const id=crypto.randomUUID?crypto.randomUUID():Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('');
  const entry={id,section:$('#feedback-section').value,category:$('#feedback-category').value,text,at:new Date().toISOString(),page:location.pathname.split('/').pop(),simulation:window.getSimulationSnapshot?.()||null};
  entries.set(id,entry);$('#feedback-text').value='';
  // Each append has its own key: no read/modify/write race on a shared array.
  refresh();status('SAVED','이 브라우저에 의견을 저장했습니다. 파일을 내보내 작성자에게 전달하세요.');
  try{localStorage.setItem(prefix+id,JSON.stringify(entry));}catch(error){status('STORAGE_WRITE_FAILED','브라우저 저장 실패 · 화면을 닫기 전에 피드백 파일을 내보내세요.');}
  draw();
 };
 $('#feedback-export').onclick=()=>{
  refresh();draw();const draft=$('#feedback-text').value.trim();
  const notes={...window.getLearningNotes?.(),...Object.fromEntries([...document.querySelectorAll('[data-note]')].map(e=>[e.dataset.note,e.value]))};
  const data={schemaVersion:1,lesson:window.LESSON.id,lessonRevision:window.LESSON.revision,exportedAt:new Date().toISOString(),entries:[...entries.values()],draft:draft?{section:$('#feedback-section').value,text:draft}:null,notes};
  const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.href=url;a.download='learning-feedback.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 };
 refresh();draw();
})();
