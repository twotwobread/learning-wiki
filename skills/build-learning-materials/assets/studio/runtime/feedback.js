'use strict';
(()=>{
 const key='learning-materials:'+window.LESSON.id+':'+window.LESSON.revision+':feedback', $=s=>document.querySelector(s);let entries=[],blocked=false;
 try{const raw=localStorage.getItem(key);if(raw){const parsed=JSON.parse(raw);if(!Array.isArray(parsed)||parsed.some(x=>!x||typeof x.text!=='string'||typeof x.section!=='string'))throw Error();entries=parsed;}}catch(e){blocked=true;$('#feedback-status').textContent='기존 기록을 읽지 못해 덮어쓰지 않습니다. 새 의견은 현재 화면에서 내보낼 수 있습니다.';}
 const dialog=$('#feedback-dialog');
 function draw(){const list=$('#feedback-list');list.replaceChildren(...entries.map(e=>{const li=document.createElement('li');li.textContent=`${e.section} · ${e.category}: ${e.text}`;return li;}));$('#feedback-count').textContent=entries.length+'개 의견';}
 function store(){if(blocked)return;try{localStorage.setItem(key,JSON.stringify(entries));}catch(e){$('#feedback-status').textContent='브라우저 저장 실패 · 화면을 닫기 전에 피드백 파일을 내보내세요.';}}
 function open(section){$('#feedback-section').value=section||'전체';dialog.showModal();$('#feedback-text').focus();}
 document.querySelectorAll('[data-feedback]').forEach(b=>b.onclick=()=>open(b.dataset.feedback));
 $('#feedback-close').onclick=()=>dialog.close();
 $('#feedback-save').onclick=()=>{const text=$('#feedback-text').value.trim();if(!text){$('#feedback-status').textContent='의견을 입력해 주세요.';return;}entries.push({section:$('#feedback-section').value,category:$('#feedback-category').value,text,at:new Date().toISOString(),page:location.pathname.split('/').pop(),simulation:window.getSimulationSnapshot?.()||null});$('#feedback-text').value='';$('#feedback-status').textContent='이 브라우저에 의견을 저장했습니다. 파일 내보내기 후 대화에 첨부해 주세요.';store();draw();};
 $('#feedback-export').onclick=()=>{const draft=$('#feedback-text').value.trim();const notes=Object.fromEntries([...document.querySelectorAll('[data-note]')].map(e=>[e.dataset.note,e.value]));const data={schemaVersion:1,lesson:window.LESSON.id,lessonRevision:window.LESSON.revision,exportedAt:new Date().toISOString(),entries,draft:draft?{section:$('#feedback-section').value,text:draft}:null,notes};const a=document.createElement('a');const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.href=url;a.download='learning-feedback.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
 draw();
})();
