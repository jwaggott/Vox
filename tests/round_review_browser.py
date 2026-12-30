"""A lesson result leads directly into resumable, targeted mistake practice."""
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
 page=b.new_page(viewport={'width':390,'height':900});errors=[];page.on('pageerror',lambda error:errors.append(str(error)))
 page.goto(os.environ.get('VOX_URL','http://localhost:4180/'))
 page.locator('.welcome-panel [data-lesson]').click();page.locator('[data-action="begin-lesson"]').click()
 targets=[]
 for index in range(6):
  state=page.evaluate("JSON.parse(localStorage.getItem('vox-progress-v1'))");q=state['session']['questions'][index]
  if index==0:targets.append(q['word'])
  if q['type']=='choice':
   answer=next(id for id in q['options'] if id!=q['word']) if index==0 else q['word']
   page.locator('[data-option="'+answer+'"]').click()
  else:
   answer=page.evaluate("async id=>(await import('./src/course.js')).words.find(w=>w.id===id).es",q['word'])
   page.locator('#typed-answer').fill(answer)
  page.locator('.check-answer').click();page.locator('[data-action="next-question"]').click()
 assert '5 of 6' in page.locator('.round-result').inner_text()
 assert page.get_by_role('button',name='Practise missed words',exact=True).is_visible()
 page.reload();page.get_by_role('button',name='Practise missed words',exact=True).click()
 s=page.evaluate("JSON.parse(localStorage.getItem('vox-progress-v1')).session")
 assert s['mode']=='review' and len(s['questions'])==2 and {q['word'] for q in s['questions']}==set(targets)
 page.locator('[data-option="'+targets[0]+'"]').click();page.locator('.check-answer').click();page.locator('[data-action="next-question"]').click()
 page.reload();page.locator('#typed-answer').wait_for()
 answer=page.evaluate("async id=>(await import('./src/course.js')).words.find(w=>w.id===id).es",targets[0])
 page.locator('#typed-answer').fill(answer);page.locator('.check-answer').click();page.locator('[data-action="next-question"]').click()
 assert '+0 XP' in page.locator('.round-result').inner_text()
 assert page.get_by_role('button',name='Practise missed words',exact=True).count()==0
 saved=page.evaluate("JSON.parse(localStorage.getItem('vox-progress-v1')).courses['en-es']")
 assert len(saved['completed'])==1 and not saved.get('review')
 assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
 assert not errors,errors
 b.close()
print('PASS: result-specific mistakes, result reload, targeted review, written recall, zero repeat XP and preserved lesson completion')
