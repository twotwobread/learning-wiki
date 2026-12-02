// Optional integration check. Install Playwright separately; set PLAYWRIGHT_MODULE
// when using an existing installation. This is not part of dependency-free npm test.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path'),{pathToFileURL}=require('node:url'),{spawnSync}=require('node:child_process'),assert=require('node:assert/strict');
(async()=>{
 const temp=await fs.mkdtemp(path.join(os.tmpdir(),'nika-learning-browser-'));let browser;
 try{
  const target=path.join(temp,'course');const script=path.resolve(__dirname,'../skills/build-learning-materials/scripts/create-course.mjs');
  let r=spawnSync(process.execPath,[script,target],{encoding:'utf8'});assert.equal(r.status,0,r.stderr);
  const source=path.join(target,'source'),file=path.join(source,'lesson.json');const c=JSON.parse(await fs.readFile(file,'utf8'));
  c.title='Local model fixture';c.objectives=['Apply a threshold'];
  c.blocks=[{id:'intro',kind:'simulation',title:'Threshold',content:'content/intro.html',simulation:{view:'content/model.html',scripts:['assets/model.js'],scope:'Fictional local numeric model'}}];
  c.questions=[{id:'q1',section:'intro',objective:0,stem:'Select 2',options:['1','2'],correct:[1],explanations:['One','Two']}];
  c.lab={title:'Local practice',goal:'Observe a value',artifact:'A note',prerequisites:'No external action',challenge:'Explain the value',steps:[{title:'Read',purpose:'Observe',command:'echo 2',meaning:'Print a value',expected:'2',question:'What was printed?',recovery:'No resource cleanup'}]};
  await fs.writeFile(file,JSON.stringify(c));await fs.writeFile(path.join(source,'content/model.html'),'<label>Value<input id="value" type="number" value="1"></label><button id="run-model">Evaluate</button><output id="result"></output><textarea data-note="prediction"></textarea>');
  await fs.writeFile(path.join(source,'assets/model.js'),'document.querySelector("#run-model").onclick=()=>{document.querySelector("#result").textContent=Number(document.querySelector("#value").value)>=2?"allow":"block";};window.getSimulationSnapshot=()=>({value:document.querySelector("#value").value});');
  r=spawnSync('python3',['-B',path.join(target,'studio/build.py'),source,path.join(target,'preview')],{encoding:'utf8'});assert.equal(r.status,0,r.stderr);
  browser=await chromium.launch({headless:true,args:['--no-sandbox']});const p=await browser.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
  const go=f=>p.goto(pathToFileURL(path.join(target,'preview',f)).href);
  await go('index.html');await p.click('#run-model');assert.equal(await p.locator('#result').textContent(),'block');await p.fill('#value','2');await p.click('#run-model');assert.equal(await p.locator('#result').textContent(),'allow');
  await p.click('[data-feedback="intro"]');await p.fill('#feedback-text','Review this threshold');await p.click('#feedback-save');await p.evaluate(()=>{URL.createObjectURL=b=>{window.exported=b;return 'blob:test';};});await p.click('#feedback-export');const exported=JSON.parse(await p.evaluate(()=>window.exported.text()));assert.equal(exported.lesson,c.id);assert.equal(exported.entries[0].simulation.value,'2');await p.click('#feedback-close');
  await go('quiz.html');await p.click('[data-start="exam"]');await p.locator('input[name=answer]').nth(1).check();await p.click('#submitAnswer');assert.equal(await p.locator('.feedback').count(),0);await p.reload();assert.equal(await p.locator('.feedback').count(),0);await p.click('#qFinish');assert.equal(await p.locator('#allExplanations details').count(),1);
  await p.locator('summary').filter({hasText:'기록 관리'}).click();const key='learning-studio-v1:'+c.id+':quiz';const saved=await p.evaluate(k=>localStorage.getItem(k),key);const foreign={...JSON.parse(saved),identity:'foreign-course:bank'};await p.setInputFiles('#importQuiz',{name:'foreign.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(foreign))});await p.waitForFunction(()=>document.querySelector('#quizMessage').textContent.includes('실패'));assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),saved);
  for(const size of [{width:1400,height:1000},{width:390,height:844}]){await p.setViewportSize(size);for(const f of ['index.html','labs.html','quiz.html','review.html']){await go(f);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),f);}}
  assert.deepEqual(errors,[]);console.log('PASS standalone model hook, contextual feedback, quiz persistence/secrecy/course isolation, lab and mobile pages');
 }finally{if(browser)await browser.close();await fs.rm(temp,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
