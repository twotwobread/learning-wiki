#!/usr/bin/env node
import {mkdir,cp,writeFile,rm} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve,join} from 'node:path';
import {randomUUID} from 'node:crypto';

const [destination,profile='technical',...extra]=process.argv.slice(2);
try {
 if(!destination||extra.length||!['technical','certification','paper'].includes(profile))throw Object.assign(Error('Usage: node create-course.mjs NEW_DIRECTORY [technical|certification|paper]'),{code:'EINVAL'});
 const target=resolve(destination);
 // Exclusive directory creation also rejects existing files and symlinks.
 await mkdir(target);
 try{
  await cp(fileURLToPath(new URL('../assets/studio',import.meta.url)),join(target,'studio'),{recursive:true,errorOnExist:true,force:false});
  await mkdir(join(target,'source/content'),{recursive:true});await mkdir(join(target,'source/assets'));
  const lesson={id:'course-'+randomUUID(),revision:'draft-1',profile,status:'draft',title:'새 학습 단원 · 작성 전',objectives:[],sources:[],blocks:[{id:'intro',kind:'explanation',title:'학습 문제와 목표',content:'content/intro.html'}],questions:[],lab:null,clips:[]};
  await writeFile(join(target,'source/lesson.json'),JSON.stringify(lesson,null,2)+'\n',{flag:'wx'});
  await writeFile(join(target,'source/content/intro.html'),'<p>아직 학습 내용이 없는 초안입니다. 학습자·목표·출처를 조사한 뒤 설명, 도식, 예제와 활동을 작성하세요.</p>\n',{flag:'wx'});
  await writeFile(join(target,'AUTHORING.txt'),'이 프로젝트의 원고와 모델은 프로젝트 소유입니다. 글로벌 스킬 업데이트는 이 사본을 수정하지 않습니다.\n\n생성: python3 -B studio/build.py source preview\n출력 폴더는 새 경로여야 합니다. 다음 검토본은 preview-2처럼 새 폴더를 사용하세요. 기존 출력·학습 기록을 덮어쓰지 않습니다.\n\n원고 규격: studio/CONTRACT.md\n학습 내용·실험 모형·실습·평가·복습 영상은 주제 조사 후 작성해야 합니다. 이 명령은 빈 제작 환경을 생성하며 완성 교재나 영상은 만들지 않습니다.\n',{flag:'wx'});
 }catch(error){await rm(target,{recursive:true,force:true});throw error;}
 console.log(JSON.stringify({path:target,profile,status:'draft'}));
}catch(error){console.error(JSON.stringify({code:error.code||'ERROR',message:error.message}));process.exitCode=1;}
