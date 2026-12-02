import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {webcrypto} from 'node:crypto';

function storage(){const data=new Map();return {get length(){return data.size;},key:i=>[...data.keys()][i]??null,getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,String(v)),data};}
function page(store,lab){
 const nodes=new Map();const element=()=>({value:'',textContent:'',dataset:{},replaceChildren(){},showModal(){},close(){},focus(){},scrollIntoView(){},click(){}});
 const $=s=>{if(!nodes.has(s))nodes.set(s,element());return nodes.get(s);};
 const ctx={window:{LESSON:{id:'course',revision:'r1'},PILOT_LAB:lab,addEventListener(){}},document:{querySelector:$,querySelectorAll:()=>[],createElement:element},localStorage:store,location:{pathname:'/lesson.html'},crypto:webcrypto,Blob,URL:{createObjectURL:b=>{ctx.exported=b;return 'blob:test';},revokeObjectURL(){}},setTimeout:()=>0};
 const load=name=>runInNewContext(readFileSync(new URL('../skills/build-learning-materials/assets/studio/runtime/'+name,import.meta.url),'utf8'),ctx);
 if(lab)load('labs.js');load('feedback.js');
 return {$,ctx,save(text){$('#feedback-text').value=text;$('#feedback-save').onclick();},async export(){ $('#feedback-export').onclick();return JSON.parse(await ctx.exported.text());}};
}
test('pre-opened tabs append separate feedback and preserve the legacy array',async()=>{
 const store=storage(),key='learning-materials:course:r1:feedback';
 const legacy=JSON.stringify([{section:'intro',text:'legacy'}]);store.setItem(key,legacy);
 const a=page(store),b=page(store);a.save('A');b.save('B');a.save('A again');
 assert.deepEqual((await page(store).export()).entries.map(x=>x.text).sort(),['A','A again','B','legacy']);
 assert.deepEqual((await a.export()).entries.map(x=>x.text).sort(),['A','A again','B','legacy']);
 assert.equal(store.getItem(key),legacy);
});
test('failed feedback writes still export in-memory entries without replacing saved entries',async()=>{
 const store=storage(),a=page(store);a.save('saved');
 store.setItem=()=>{throw Object.assign(Error(),{name:'QuotaExceededError'});};
 a.save('memory only');assert.deepEqual((await a.export()).entries.map(x=>x.text).sort(),['memory only','saved']);
 assert.equal(a.$('#feedback-status').dataset.code,'STORAGE_WRITE_FAILED');
});
test('lab notes survive failed writes, step changes and export of hidden steps',async()=>{
 const store=storage();store.setItem=()=>{throw Error('storage unavailable');};
 const step={title:'step',purpose:'p',command:'echo 2',meaning:'m',expected:'e',question:'q',recovery:'r'};
 const p=page(store,{steps:[step,step]});
 p.$('#lab-card textarea').value='first';p.$('#lab-card textarea').oninput();p.$('#lab-next').onclick();
 p.$('#lab-card textarea').value='second';p.$('#lab-card textarea').oninput();p.$('#lab-prev').onclick();
 assert.equal(p.$('#lab-card textarea').value,'first');
 assert.deepEqual((await p.export()).notes,{'lab-step-0':'first','lab-step-1':'second'});
});
test('damaged feedback records do not hide valid legacy or independent entries',async()=>{
 for(const legacy of ['{broken',JSON.stringify([{section:'intro',text:'legacy'},null])]){
  const store=storage(),key='learning-materials:course:r1:feedback';
  store.setItem(key,legacy);store.setItem(key+':entry:bad','{broken');
  const a=page(store);a.save('new opinion');
  const restored=page(store),data=await restored.export();
  assert.deepEqual(data.entries.map(e=>e.text).sort(),legacy.startsWith('[')?['legacy','new opinion']:['new opinion']);
  assert.equal(restored.$('#feedback-status').dataset.code,'STORAGE_READ_FAILED');
  assert.equal(store.getItem(key),legacy);assert.equal(store.getItem(key+':entry:bad'),'{broken');
 }
});
test('lab revisits and hidden-step exports read latest saved notes across tabs',async()=>{
 const store=storage(),step={title:'s'},lab={steps:[step,step]};
 const a=page(store,lab),b=page(store,lab);
 a.$('#lab-card textarea').value='old';a.$('#lab-card textarea').oninput();
 b.$('#lab-next').onclick();b.$('#lab-prev').onclick();
 assert.equal(b.$('#lab-card textarea').value,'old');b.$('#lab-next').onclick();
 a.$('#lab-card textarea').value='new';a.$('#lab-card textarea').oninput();
 assert.equal((await b.export()).notes['lab-step-0'],'new');
 b.$('#lab-prev').onclick();assert.equal(b.$('#lab-card textarea').value,'new');
 a.$('#lab-card textarea').value='latest';a.$('#lab-card textarea').oninput();
 assert.equal((await b.export()).notes['lab-step-0'],'latest');
 assert.equal(b.$('#lab-card textarea').value,'latest');
 store.setItem=()=>{throw Error();};
 b.$('#lab-card textarea').value='unsaved';b.$('#lab-card textarea').oninput();
 store.data.set('learning-materials:course:r1:lab:note:0','external');
 b.$('#lab-next').onclick();b.$('#lab-prev').onclick();
 assert.equal(b.$('#lab-card textarea').value,'unsaved');
 assert.equal((await b.export()).notes['lab-step-0'],'unsaved');
});
