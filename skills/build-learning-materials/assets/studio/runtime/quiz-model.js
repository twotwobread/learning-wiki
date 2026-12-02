'use strict';
const LearningModel = (()=>{
 const grade=(selected,correct)=>selected.length===correct.length&&new Set(selected).size===selected.length&&correct.every(i=>selected.includes(i));
 const failure=(code,message)=>Object.assign(new Error(message),{code});
 const fresh=(mode,ids,identity)=>({version:2,kind:'learning-studio-quiz',identity,mode,phase:'active',ids,current:0,answers:Object.create(null),visited:[ids[0]],started:new Date().toISOString()});
 function validate(s,bank,identity){
  if(typeof identity!=='string'||!identity||!s||s.identity!==identity)throw failure('QUIZ_IDENTITY_MISMATCH','과정 또는 문제 집합이 맞지 않습니다.');
  if(s.version!==2||s.kind!=='learning-studio-quiz'||!['study','exam'].includes(s.mode)||!['active','finished'].includes(s.phase)||!Array.isArray(s.ids)||!s.ids.length||new Set(s.ids).size!==s.ids.length||s.ids.some(id=>typeof id!=='string'||!Object.hasOwn(bank,id))||!Number.isInteger(s.current)||s.current<0||s.current>=s.ids.length||!Array.isArray(s.visited)||s.visited.some(id=>!s.ids.includes(id))||!s.answers||typeof s.answers!=='object'||Array.isArray(s.answers))throw failure('INVALID_QUIZ_RECORD','기록 형식이 맞지 않습니다.');
  const clean=fresh(s.mode,[...s.ids],identity);Object.assign(clean,{phase:s.phase,current:s.current,visited:[...new Set(s.visited)]});
  for(const [id,a] of Object.entries(s.answers)){
   const q=Object.hasOwn(bank,id)?bank[id]:null;if(!s.ids.includes(id)||!q||!a||!Array.isArray(a.selected)||typeof a.submitted!=='boolean'||new Set(a.selected).size!==a.selected.length||a.selected.some(i=>!Number.isInteger(i)||i<0||i>=q.options.length)||a.selected.length>q.correct.length||(a.submitted&&a.selected.length!==q.correct.length))throw failure('INVALID_QUIZ_ANSWER','답안 형식이 올바르지 않습니다.');
   clean.answers[id]={selected:[...a.selected],submitted:a.submitted};
  }
  return clean;
 }
 const pending=s=>s.ids.filter(id=>!s.answers[id]?.submitted);
 const visible=(s,id)=>s.phase==='finished'||s.mode==='study'&&s.answers[id]?.submitted===true;
 const status=(s,id)=>s.answers[id]?.submitted?'submitted':s.answers[id]?.selected.length?'draft':s.visited.includes(id)?'visited':'unseen';
 return {grade,fresh,validate,pending,visible,status};
})();
if(typeof module!=='undefined')module.exports=LearningModel;
