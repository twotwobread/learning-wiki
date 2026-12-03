#!/usr/bin/env python3
"""Build an authored lesson into a NEW standalone preview directory. No network calls."""
import argparse,json,shutil,tempfile,hashlib,sys,errno
from pathlib import Path
from html import escape as e
from urllib.parse import quote
from renderers.diagrams import render as diagram
from renderers.editorial import cover, navigation
STUDIO=Path(__file__).resolve().parent
KINDS={'explanation','worked-example','guided-practice','simulation','independent-task','retrieval','sources'}
class BuildError(ValueError):
 def __init__(self,code,message):super().__init__(message);self.code=code
def url(path):
 """Encode filename characters for a URL, then escape the HTML attribute."""
 return e(quote(Path(path).as_posix(),safe='/'),quote=True)
def local(root,name):
 p=Path(name)
 if p.is_absolute() or '..' in p.parts:raise BuildError('SOURCE_PATH_ESCAPE','Source paths must stay within the course')
 target=root/p
 if target.is_symlink() or any(x.is_symlink() for x in target.parents if x!=root and root in x.parents):raise BuildError('SOURCE_SYMLINK','Source symlinks are not supported')
 if not target.resolve().is_relative_to(root.resolve()):raise BuildError('SOURCE_PATH_ESCAPE','Source paths must stay within the course')
 if not target.is_file():raise BuildError('SOURCE_NOT_FOUND','Missing source '+name)
 return target
def load(source):
 c=json.loads(local(source,'lesson.json').read_text(encoding='utf-8'));ids=set()
 if c['profile'] not in ['technical','certification','paper']:raise ValueError('Unknown learning profile')
 if not c['id'] or not c['revision']:raise ValueError('Stable course identity required')
 meta=c.get('cover',{})
 if not isinstance(meta,dict) or any(not isinstance(meta[k],str) for k in ('question','image','alt') if k in meta):raise ValueError('Cover fields must be text')
 if 'image' in meta:
  if not meta['image'].startswith('assets/') or not meta.get('alt','').strip():raise ValueError('Cover artwork requires a local asset and a meaningful alt description')
  local(source,meta['image'])
 for b in c['blocks']:
  if b['id'] in ids or b['kind'] not in KINDS:raise ValueError('Invalid learning block')
  ids.add(b['id']);local(source,b['content'])
  if b.get('diagram'):diagram(b['diagram'])
  if b['kind']=='simulation':
   s=b['simulation'];local(source,s['view'])
   if not s.get('scripts') or not s.get('scope'):raise ValueError('Simulation requires scripts and scope')
   for script in s['scripts']:
    if not script.startswith('assets/'):raise ValueError('Simulation scripts belong in source/assets')
    local(source,script)
 qids=set()
 for q in c.get('questions',[]):
  if not isinstance(q['id'],str) or not q['id'] or q['id'] in qids or q['section'] not in ids:raise ValueError('Invalid question identity or section')
  qids.add(q['id'])
  if not isinstance(q.get('objective'),int) or not 0<=q['objective']<len(c['objectives']):raise ValueError('Unmapped question objective')
  if len(q['options'])<2 or len(q['explanations'])!=len(q['options']) or not q['correct'] or len(set(q['correct']))!=len(q['correct']) or any(type(i)!=int or i<0 or i>=len(q['options']) for i in q['correct']):raise ValueError('Invalid answers')
 for clip in c.get('clips',[]):
  if clip['kind'] not in ['summary','retrieval']:raise ValueError('Invalid review purpose')
  for name in [clip['video'],clip['transcript']]:
   if not name.startswith('assets/'):raise ValueError('Media belongs in source/assets')
   local(source,name)
 return c
def shell(c,title,body,page,kind='lesson',scripts=()):
 config=json.dumps({'id':c['id'],'revision':c['revision']},ensure_ascii=False).replace('</','<\\/')
 js=['quiz-data.js','quiz-model.js','quiz-app.js'] if kind=='quiz' else ['lesson.js']
 script_tags=''.join('<script defer src="runtime/'+x+'"></script>' for x in js)+''.join('<script defer src="'+url(x)+'"></script>' for x in scripts)
 options='<option>전체</option>'+''.join('<option value="'+e(b['id'],quote=True)+'">'+e(b['title'])+'</option>' for b in c['blocks'])
 feedback=f'''<button class="feedback-launch" data-feedback="전체">피드백 남기기</button><dialog id="feedback-dialog"><h2>학습 자료 피드백</h2><p>이 브라우저에만 저장됩니다. 파일로 내보내 작성자에게 전달하세요. 자동 전송하지 않습니다. 이 페이지의 학습 메모(실습의 다른 단계 포함)와 실험 상태가 포함될 수 있습니다.</p><label>대상<select id="feedback-section">{options}</select></label><label>종류<select id="feedback-category"><option>설명</option><option>도식</option><option>실험</option><option>정확성</option><option>좋았던 점</option></select></label><label>의견<textarea id="feedback-text"></textarea></label><div class="actions"><button id="feedback-save">의견 저장</button><button id="feedback-export">파일 내보내기</button><button id="feedback-close">닫기</button></div><p id="feedback-status" role="status"></p><h3 id="feedback-count"></h3><ul id="feedback-list"></ul></dialog>'''
 outline=''.join(f'<a href="index.html#{e(b["id"],quote=True)}"><small aria-hidden="true">{i:02}</small>{e(b["title"])}</a>' for i,b in enumerate(c['blocks'],1))
 masthead=cover(c,url) if page=='index' else ''
 return f'''<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{e(title)}</title><link rel="stylesheet" href="runtime/style.css"><link rel="stylesheet" href="runtime/components.css"><link rel="stylesheet" href="runtime/editorial.css"><script>window.LESSON={config};</script>{script_tags}<script defer src="runtime/feedback.js"></script></head><body data-page="{kind}"><header><a class="brand" href="index.html" aria-label="{e(c['title'],quote=True)} · 교재 홈"><span aria-hidden="true">≋</span> Field Notes</a><nav aria-label="학습 메뉴">{navigation(page)}<button id="outlineToggle" aria-expanded="true" aria-controls="outline">목차 접기</button></nav></header>{masthead}<p id="storageNotice" role="status"></p><div class="layout"><aside id="outline" aria-label="단원 목차"><strong>CONTENTS</strong>{outline}</aside><main>{body}</main></div><footer>{feedback}</footer></body></html>'''
def build(source,output):
 source=source.resolve();parent=output.parent.resolve()
 # Reject aliases and nested destinations before creating temporary files.
 if parent.is_relative_to(source) or parent.is_relative_to(STUDIO):raise BuildError('OUTPUT_OVERLAP','Output must be outside source and studio directories')
 if output.exists() or output.is_symlink():raise BuildError('OUTPUT_EXISTS','Use a new preview directory; existing output and records are preserved')
 c=load(source)
 # Validate assets before producing output; never copy symlinks out of the project.
 assets=source/'assets'
 if assets.is_symlink() or (assets.exists() and any(p.is_symlink() for p in assets.rglob('*'))):raise BuildError('SOURCE_SYMLINK','Asset symlinks are not supported')
 with tempfile.TemporaryDirectory(prefix='.learning-build-',dir=output.parent) as temp:
  out=Path(temp)/'output';out.mkdir();shutil.copytree(STUDIO/'runtime',out/'runtime')
  if assets.exists():shutil.copytree(assets,out/'assets')
  body=''
  if c.get('status')=='draft':body+='<p class="callout">작성 중인 초안입니다. 검증된 학습 자료가 아닙니다.</p>'
  if c['objectives']:body+='<details class="goals"><summary>학습 목표</summary><ul>'+''.join('<li>'+e(x)+'</li>' for x in c['objectives'])+'</ul></details>'
  scripts=[]
  for i,b in enumerate(c['blocks'],1):
   body+=f'<section class="reading" id="{e(b["id"],quote=True)}"><small class="folio">SECTION {i:02}</small><h2>{e(b["title"])}</h2>'+local(source,b['content']).read_text(encoding='utf-8')
   if b.get('diagram'):body+=diagram(b['diagram'])
   if b['kind']=='simulation':
    s=b['simulation'];body+='<p class="callout">'+e(s['scope'])+'</p>'+local(source,s['view']).read_text(encoding='utf-8');scripts.extend(s['scripts'])
   body+=f'<button class="section-note" data-feedback="{e(b["id"],quote=True)}">이 부분에 의견 남기기 ↗</button></section>'
  (out/'index.html').write_text(shell(c,c['title'],body,'index',scripts=list(dict.fromkeys(scripts))),encoding='utf-8')
  questions=c.get('questions',[]);identity=c['id']+':'+hashlib.sha256(json.dumps(questions,sort_keys=True,ensure_ascii=True).encode()).hexdigest();data={'courseId':c['id'],'quizIdentity':identity,'title':c['title'],'chapters':[{'id':'lesson','title':c['title'],'file':'index.html','quiz':questions}]}
  (out/'runtime/quiz-data.js').write_text('window.COURSE='+json.dumps(data,ensure_ascii=False).replace('</','<\\/')+';',encoding='utf-8')
  quiz=(STUDIO/'renderers/quiz.html').read_text(encoding='utf-8') if questions else '<h1>Quiz 작성 전</h1><p>학습 목표에 연결된 문항과 선택지별 해설을 작성하세요.</p>'
  (out/'quiz.html').write_text(shell(c,'Quiz',quiz,'quiz',kind='quiz' if questions else 'lesson'),encoding='utf-8')
  lab=c.get('lab');labbody='<h1>실습 작성 전</h1><p>목표·완료 결과·준비·단계·관찰·복구·독립 과제를 작성하세요.</p>';labscripts=[]
  if lab:
   labbody=f'<h1>{e(lab["title"])}</h1><p>{e(lab["goal"])}</p><p>완료 결과: {e(lab["artifact"])}</p><details><summary>준비와 실행 범위</summary><p>{e(lab["prerequisites"])}</p></details><label>단계<select id="lab-select"></select></label><button id="lab-download">명령 저장</button><div id="lab-card" tabindex="-1"></div><div class="actions"><button id="lab-prev">이전</button><button id="lab-next">다음</button></div><h2>독립 적용</h2><p>{e(lab["challenge"])}</p><textarea data-note="lab-transfer"></textarea>'
   if not lab['steps']:raise ValueError('Lab requires steps')
   for s in lab['steps']:
    for k in ['title','purpose','command','meaning','expected','question','recovery']:s[k]
   (out/'runtime/lab-data.js').write_text('window.PILOT_LAB='+json.dumps(lab,ensure_ascii=False).replace('</','<\\/')+';',encoding='utf-8');labscripts=['runtime/lab-data.js','runtime/labs.js']
  (out/'labs.html').write_text(shell(c,'실습',labbody,'labs',scripts=labscripts),encoding='utf-8')
  reviews='<h1>독립 복습 영상</h1>'
  for clip in c.get('clips',[]):reviews+=f'<section class="panel"><h2>{e(clip["title"])}</h2><p>{e(clip["kind"])}</p><video controls preload="none" src="{url(clip["video"])}"></video><a href="{url(clip["video"])}" download>영상 저장</a> · <a href="{url(clip["transcript"])}">대본</a></section>'
  if not c.get('clips'):reviews+='<p>아직 영상이 없습니다. 대본만 작성한 상태를 완성 영상으로 표시하지 않습니다.</p>'
  (out/'review.html').write_text(shell(c,'독립 복습',reviews,'review'),encoding='utf-8')
  # mkdir is exclusive even if another process created the target after validation.
  output.mkdir()
  try:
   for p in out.iterdir():shutil.move(str(p),output/p.name)
  except BaseException:
   shutil.rmtree(output);raise
 print(json.dumps({'output':str(output),'lesson':c['id'],'status':c.get('status','unspecified')},ensure_ascii=True))
if __name__=='__main__':
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('source',type=Path);p.add_argument('output',type=Path);a=p.parse_args()
 try:build(a.source,a.output)
 except (BuildError,ValueError,KeyError,TypeError,OSError) as error:
  code=error.code if isinstance(error,BuildError) else (errno.errorcode.get(error.errno,'IO_ERROR') if isinstance(error,OSError) else 'INVALID_LESSON')
  print(json.dumps({'code':code,'message':str(error)},ensure_ascii=True),file=sys.stderr);sys.exit(1)
