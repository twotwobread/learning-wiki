import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, readFile, writeFile, rm, symlink, stat} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const script=fileURLToPath(new URL('../skills/build-learning-materials/scripts/create-course.mjs',import.meta.url));
test('installed authoring kit creates an independent, editable course; refuses replacement',async()=>{
 const temp=await mkdtemp(join(tmpdir(),'learning-materials-'));
 try{
  const target=join(temp,'한글 course $(literal)');
  const init=spawnSync(process.execPath,[script,target,'paper'],{cwd:temp,encoding:'utf8'});
  assert.equal(init.status,0,init.stderr);
  const lesson=JSON.parse(await readFile(join(target,'source/lesson.json'),'utf8'));
  assert.equal(lesson.profile,'paper');
  const build=()=>spawnSync('python3',['-B',join(target,'studio/build.py'),join(target,'source'),join(target,'preview')],{cwd:temp,encoding:'utf8',env:{...process.env,LC_ALL:'C',PYTHONUTF8:'0',PYTHONCOERCECLOCALE:'0'}});
  const result=build();assert.equal(result.status,0,result.stderr);
  for(const name of ['index.html','labs.html','quiz.html','review.html'])assert.ok((await stat(join(target,'preview',name))).isFile());
  // The project owns its content; repeated creation cannot overwrite edits.
  await writeFile(join(target,'source/content/intro.html'),'personal draft');
  assert.notEqual(spawnSync(process.execPath,[script,target],{encoding:'utf8'}).status,0);
  assert.equal(await readFile(join(target,'source/content/intro.html'),'utf8'),'personal draft');
  lesson.blocks[0].content='../outside.html';await writeFile(join(target,'source/lesson.json'),JSON.stringify(lesson));
  assert.notEqual(build().status,0);
  assert.ok(!(await readFile(join(target,'preview/index.html'),'utf8')).includes('personal draft'));
 }finally{await rm(temp,{recursive:true,force:true});}
});
test('quiz records cannot cross course or bank identity, even with identical question IDs',()=>{
 const M=require('../skills/build-learning-materials/assets/studio/runtime/quiz-model.js');
 const bank={q1:{options:['a','b'],correct:[1]}};
 const record=M.fresh('exam',['q1'],'course-a:bank-1');record.answers.q1={selected:[1],submitted:true};
 assert.deepEqual(M.validate(record,bank,'course-a:bank-1').answers,record.answers);
 assert.throws(()=>M.validate(record,bank,'course-b:bank-1'));
 assert.throws(()=>M.validate(record,bank,'course-a:bank-2'));
 assert.throws(()=>M.validate({...record,identity:undefined},bank,'course-a:bank-1'));
});
test('invalid profile and symlink destination leave existing content untouched',async()=>{
 const temp=await mkdtemp(join(tmpdir(),'learning-materials-'));
 try{
  const target=join(temp,'bad');assert.notEqual(spawnSync(process.execPath,[script,target,'invalid']).status,0);await assert.rejects(stat(target),{code:'ENOENT'});
  const link=join(temp,'linked');await symlink(temp,link,'dir');assert.notEqual(spawnSync(process.execPath,[script,link]).status,0);
 }finally{await rm(temp,{recursive:true,force:true});}
});
test('authored diagrams, model assets and objective-linked quiz build without a sibling project',async()=>{
 const temp=await mkdtemp(join(tmpdir(),'learning-materials-authored-'));
 try{
  const target=join(temp,'course');assert.equal(spawnSync(process.execPath,[script,target,'certification']).status,0);
  const file=join(target,'source/lesson.json'),lesson=JSON.parse(await readFile(file,'utf8'));
  lesson.title='Example <lesson>';lesson.objectives=['Distinguish the two states'];
  lesson.blocks[0].diagram={type:'state',caption:'A changes to B',nodes:[{id:'a',label:'A',x:100,y:100},{id:'b',label:'B',x:600,y:100}],edges:[{from:'a',to:'b',label:'change'}]};
  lesson.blocks.push({id:'model',kind:'simulation',title:'Example model',content:'content/intro.html',simulation:{view:'content/view.html',scripts:['assets/model.js'],scope:'Local test model only'}});
  await writeFile(join(target,'source/content/view.html'),'<div id="model-result"></div>');await writeFile(join(target,'source/assets/model.js'),'window.exampleModel = value => value >= 2;\n');
  lesson.questions=[{id:'q1',section:'intro',objective:0,stem:'Choose B',options:['A','B'],correct:[1],explanations:['Not B','B']}];
  await writeFile(file,JSON.stringify(lesson));
  const build=out=>spawnSync('python3',['-B',join(target,'studio/build.py'),join(target,'source'),out],{encoding:'utf8'});
  const out=join(target,'preview');const r=build(out);assert.equal(r.status,0,r.stderr);
  assert.equal(await readFile(join(out,'assets/model.js'),'utf8'),'window.exampleModel = value => value >= 2;\n');
  const html=await readFile(join(out,'index.html'),'utf8');assert.ok(html.includes('Example &lt;lesson&gt;'));assert.ok(html.includes('assets/model.js'));
  const payload=await readFile(join(out,'runtime/quiz-data.js'),'utf8');assert.deepEqual(JSON.parse(payload.slice('window.COURSE='.length,-1)).chapters[0].quiz,lesson.questions);
  // Invalid semantic relation and external assets fail without creating output.
  lesson.blocks[0].diagram.type='comparison';await writeFile(file,JSON.stringify(lesson));const bad=join(target,'bad-preview');assert.notEqual(build(bad).status,0);await assert.rejects(stat(bad),{code:'ENOENT'});
  delete lesson.blocks[0].diagram;await writeFile(file,JSON.stringify(lesson));await symlink(join(target,'source/lesson.json'),join(target,'source/assets/external.json'));assert.notEqual(build(bad).status,0);await assert.rejects(stat(bad),{code:'ENOENT'});
 }finally{await rm(temp,{recursive:true,force:true});}
});
