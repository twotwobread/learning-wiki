import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, readFile, writeFile, rm, symlink, stat, readdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const script=fileURLToPath(new URL('../skills/build-learning-materials/scripts/create-course.mjs',import.meta.url));
function failure(result,code){assert.equal(result.status,1,result.stderr);assert.equal(JSON.parse(result.stderr).code,code);}
test('installed authoring kit creates an independent, editable course; refuses replacement',async()=>{
 const temp=await mkdtemp(join(tmpdir(),'learning-materials-'));
 try{
  const target=join(temp,'한글 course $(literal)');
  const init=spawnSync(process.execPath,[script,target,'paper'],{cwd:temp,encoding:'utf8'});
  assert.equal(init.status,0,init.stderr);
  const lesson=JSON.parse(await readFile(join(target,'source/lesson.json'),'utf8'));
  assert.equal(lesson.profile,'paper');
  const build=(output=join(target,'preview'))=>spawnSync('python3',['-B',join(target,'studio/build.py'),join(target,'source'),output],{cwd:temp,encoding:'utf8',env:{...process.env,LC_ALL:'C',PYTHONUTF8:'0',PYTHONCOERCECLOCALE:'0'}});
  const result=build();assert.equal(result.status,0,result.stderr);
  for(const name of ['index.html','labs.html','quiz.html','review.html'])assert.ok((await stat(join(target,'preview',name))).isFile());
  // The project owns its content; repeated creation cannot overwrite edits.
  await writeFile(join(target,'source/content/intro.html'),'personal draft');
  failure(spawnSync(process.execPath,[script,target],{encoding:'utf8'}),'EEXIST');
  assert.equal(await readFile(join(target,'source/content/intro.html'),'utf8'),'personal draft');
  lesson.blocks[0].content='../outside.html';await writeFile(join(target,'source/lesson.json'),JSON.stringify(lesson));
  const rejected=join(target,'traversal-preview');failure(build(rejected),'SOURCE_PATH_ESCAPE');await assert.rejects(stat(rejected),{code:'ENOENT'});
  assert.ok(!(await readFile(join(target,'preview/index.html'),'utf8')).includes('personal draft'));
 }finally{await rm(temp,{recursive:true,force:true});}
});
test('optional editorial cover uses local, accessible course artwork and preserves the first lesson anchor',async()=>{
 const temp=await mkdtemp(join(tmpdir(),'learning-cover-'));
 try{
  const target=join(temp,'course');assert.equal(spawnSync(process.execPath,[script,target,'paper']).status,0);
  const file=join(target,'source/lesson.json'),c=JSON.parse(await readFile(file,'utf8'));
  c.blocks[0].id='evidence';c.cover={question:'A < B?',image:'assets/plot #1.svg',alt:'Observed A versus B'};
  await writeFile(join(target,'source',c.cover.image),'<svg xmlns="http://www.w3.org/2000/svg"/>');
  const build=async name=>{await writeFile(file,JSON.stringify(c));return spawnSync('python3',['-B',join(target,'studio/build.py'),join(target,'source'),join(target,name)],{encoding:'utf8'});};
  const r=await build('ok');assert.equal(r.status,0,r.stderr);
  const html=await readFile(join(target,'ok/index.html'),'utf8');for(const part of ['A &lt; B?','src="assets/plot%20%231.svg"','alt="Observed A versus B"','href="#evidence"'])assert.ok(html.includes(part),part);
  delete c.cover.alt;failure(await build('no-alt'),'INVALID_LESSON');
  c.cover.alt='plot';c.cover.image='assets/../../outside.svg';failure(await build('escaped'),'SOURCE_PATH_ESCAPE');
 }finally{await rm(temp,{recursive:true,force:true});}
});
test('quiz records cannot cross course or bank identity, even with identical question IDs',()=>{
 const M=require('../skills/build-learning-materials/assets/studio/runtime/quiz-model.js');
 const bank={q1:{options:['a','b'],correct:[1]}};
 const record=M.fresh('exam',['q1'],'course-a:bank-1');record.answers.q1={selected:[1],submitted:true};
 assert.deepEqual(M.validate(record,bank,'course-a:bank-1').answers,record.answers);
 assert.throws(()=>M.validate(record,bank,'course-b:bank-1'),{code:'QUIZ_IDENTITY_MISMATCH'});
 assert.throws(()=>M.validate(record,bank,'course-a:bank-2'),{code:'QUIZ_IDENTITY_MISMATCH'});
 assert.throws(()=>M.validate({...record,identity:undefined},bank,'course-a:bank-1'),{code:'QUIZ_IDENTITY_MISMATCH'});
});
test('invalid profile and symlink destination leave existing content untouched',async()=>{
 const temp=await mkdtemp(join(tmpdir(),'learning-materials-'));
 try{
  const target=join(temp,'bad');failure(spawnSync(process.execPath,[script,target,'invalid'],{encoding:'utf8'}),'EINVAL');await assert.rejects(stat(target),{code:'ENOENT'});
  const link=join(temp,'linked');await symlink(temp,link,'dir');failure(spawnSync(process.execPath,[script,link],{encoding:'utf8'}),'EEXIST');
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
  lesson.blocks[0].diagram.type='comparison';await writeFile(file,JSON.stringify(lesson));const bad=join(target,'bad-preview');failure(build(bad),'INVALID_LESSON');await assert.rejects(stat(bad),{code:'ENOENT'});
  delete lesson.blocks[0].diagram;await writeFile(file,JSON.stringify(lesson));await symlink(join(target,'source/lesson.json'),join(target,'source/assets/external.json'));failure(build(bad),'SOURCE_SYMLINK');await assert.rejects(stat(bad),{code:'ENOENT'});
 }finally{await rm(temp,{recursive:true,force:true});}
});
test('reserved object property names are ordinary quiz IDs through record round-trip',()=>{
 const M=require('../skills/build-learning-materials/assets/studio/runtime/quiz-model.js');const ids=['constructor','__proto__','toString'];
 const bank=Object.fromEntries(ids.map(id=>[id,{options:['a','b'],correct:[1]}]));const record=M.fresh('exam',ids,'course:bank');
 assert.deepEqual(M.pending(record),ids);
 for(const id of ids)record.answers[id]={selected:[1],submitted:true};
 const restored=M.validate(JSON.parse(JSON.stringify(record)),bank,'course:bank');
 assert.deepEqual(Object.keys(restored.answers),ids);assert.deepEqual(M.pending(restored),[]);
 for(const id of ids)assert.equal(M.grade(restored.answers[id].selected,bank[id].correct),true);
});
test('rejects output nested in assets including parent aliases before any writes',async()=>{
 const temp=await mkdtemp(join(tmpdir(),'learning-output-'));
 try{
  const target=join(temp,'course');assert.equal(spawnSync(process.execPath,[script,target]).status,0);
  const source=join(target,'source');const alias=join(temp,'asset-alias');await symlink(join(source,'assets'),alias,'dir');
  for(const output of [join(source,'assets/preview'),join(alias,'preview')]){
   failure(spawnSync('python3',['-B',join(target,'studio/build.py'),source,output],{encoding:'utf8',timeout:5000}),'OUTPUT_OVERLAP');
   await assert.rejects(stat(output),{code:'ENOENT'});
   assert.deepEqual(await readdir(join(source,'assets')),[]);
  }
 }finally{await rm(temp,{recursive:true,force:true});}
});
test('media and script filenames are URL encoded while copied bytes are preserved',async()=>{
 const temp=await mkdtemp(join(tmpdir(),'learning-urls-'));
 try{
  const target=join(temp,'course');assert.equal(spawnSync(process.execPath,[script,target]).status,0);
  const source=join(target,'source'),file=join(source,'lesson.json'),lesson=JSON.parse(await readFile(file,'utf8'));
  const files=['assets/review #1%?.mp4','assets/대본 #1%?.txt','assets/model #1%?.js'];
  for(const name of files)await writeFile(join(source,name),name);
  lesson.clips=[{kind:'summary',title:'Summary',video:files[0],transcript:files[1]}];
  lesson.blocks[0].kind='simulation';lesson.blocks[0].simulation={view:'content/intro.html',scripts:[files[2]],scope:'fixture'};await writeFile(file,JSON.stringify(lesson));
  const out=join(target,'preview');const result=spawnSync('python3',['-B',join(target,'studio/build.py'),source,out],{encoding:'utf8'});assert.equal(result.status,0,result.stderr);
  const html=(await readFile(join(out,'index.html'),'utf8'))+(await readFile(join(out,'review.html'),'utf8'));
  for(const name of files){const encoded=name.split('/').map(encodeURIComponent).join('/');assert.ok(html.includes('"'+encoded+'"'));assert.equal(await readFile(join(out,name),'utf8'),name);assert.equal(decodeURIComponent(new URL(encoded,'https://example.test/').pathname.slice(1)),name);}
 }finally{await rm(temp,{recursive:true,force:true});}
});
