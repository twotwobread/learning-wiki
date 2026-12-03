'use strict';
(()=>{
 const prefix='learning-materials:'+window.LESSON.id+':'+window.LESSON.revision+':', notice=document.querySelector('#storageNotice');
 function get(key){try{return localStorage.getItem(prefix+key);}catch(e){notice.textContent='브라우저 저장소를 사용할 수 없습니다. 피드백 파일로 메모를 내보내세요.';return null;}}
 function save(key,value){try{localStorage.setItem(prefix+key,value);}catch(e){notice.textContent='저장 실패 · 화면을 닫기 전에 피드백 파일로 메모를 내보내세요.';}}
 const toggle=document.querySelector('#outlineToggle'),outline=document.querySelector('#outline');
 function wide(value){document.body.classList.toggle('wide',value);outline.hidden=value;toggle.setAttribute('aria-expanded',String(!value));toggle.textContent=value?'목차 펼치기':'목차 접기';}
 const preference=get('wide');wide(preference===null?matchMedia('(max-width:700px)').matches:preference==='true');toggle.onclick=()=>{const value=!document.body.classList.contains('wide');wide(value);save('wide',String(value));};
 document.querySelectorAll('[data-note]').forEach(el=>{el.value=get('note:'+el.dataset.note)||'';el.oninput=()=>save('note:'+el.dataset.note,el.value);});
})();
