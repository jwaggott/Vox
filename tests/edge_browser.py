"""Failure, backup and keyboard flows. Requires the same server as browser.py."""
from browser_helpers import wait_for_js
from playwright.sync_api import sync_playwright
import json,os
BASE=os.environ.get('VOX_URL','http://localhost:4180/')
with sync_playwright() as p:
 b=p.chromium.launch(headless=True,executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
 page=b.new_page(viewport={'width':390,'height':844});errors=[]
 page.on('pageerror',lambda err:errors.append(str(err)))
 page.goto(BASE);page.locator('.welcome-panel [data-lesson]').click();page.locator('[data-action="begin-lesson"]').click()
 def state():return page.evaluate("JSON.parse(localStorage.getItem('vox-progress-v1'))")
 def action(name):page.locator('[data-action="'+name+'"]').click()
 dictionary=page.evaluate("async()=>{const m=await import('./src/course.js');return Object.fromEntries(m.words.map(w=>[w.id,w]));}")
 for i in range(6):
  s=state()['session'];q=s['questions'][s['index']]
  if q['type']=='choice':page.locator('[data-option="'+next(id for id in q['options'] if id!=q['word'])+'"]').click()
  else:page.locator('#typed-answer').fill('a deliberately wrong answer')
  page.locator('.check-answer').click();assert page.locator('.answer-feedback.incorrect').is_visible()
  assert dictionary[q['word']][s['to']] in page.locator('.answer-feedback').inner_text()
  action('next-question')
 assert not state()['session']['result']['passed'];assert not state()['courses']['en-es']['completed']
 assert next(iter(state()['activity'].values()))['sessions']==0
 before=state();page.reload();page.locator('.round-result').wait_for();assert state()==before
 action('replay');action('begin-lesson')
 for i in range(6):
  s=state()['session'];q=s['questions'][s['index']]
  if q['type']=='choice':page.locator('[data-option="'+q['word']+'"]').press('Enter')
  else:page.locator('#typed-answer').fill(dictionary[q['word']][s['to'] if q.get('produce') else s['from']])
  page.locator('.check-answer').press('Enter')
  assert page.locator('.answer-feedback.correct').is_visible()
  page.locator('[data-action="next-question"]').press('Enter')
 assert state()['session']['result']['passed'];action('finish-round')
 page.locator('[data-nav="games"]').first.click();page.locator('[data-game="pairs"]').click()
 ids=state()['session']['ids'];page.locator('[data-column="0"][data-pair="'+ids[0]+'"]').click();page.locator('[data-column="1"][data-pair="'+ids[1]+'"]').click()
 assert 'means' in page.locator('.pair-message').inner_text()
 assert state()['session']['matched']==[]
 page.locator('[data-column="0"][data-pair="'+ids[0]+'"]').click();page.locator('[data-column="1"][data-pair="'+ids[0]+'"]').click()
 before=state();page.reload();page.locator('.pair-board').wait_for();assert state()==before
 assert page.locator('[data-column="0"][data-pair="'+ids[0]+'"]').is_disabled()
 page.locator('[data-nav="progress"]').first.click();page.get_by_text('Progress and sound settings',exact=True).click()
 with page.expect_download() as dl:action('backup')
 backup=dl.value.path();payload=json.load(open(backup))
 other=b.new_page(viewport={'width':320,'height':844});other.on('dialog',lambda d:d.accept());other.goto(BASE)
 other.locator('[data-nav="progress"]').first.click();other.get_by_text('Progress and sound settings',exact=True).click()
 other.locator('#progress-file').set_input_files(backup)
 wait_for_js(other,"JSON.parse(localStorage.getItem('vox-progress-v1'))?.activity && Object.keys(JSON.parse(localStorage.getItem('vox-progress-v1')).activity).length>0")
 restored=other.evaluate("JSON.parse(localStorage.getItem('vox-progress-v1'))")
 assert restored['courses']==payload['courses'];assert restored['activity']==payload['activity']
 other.reload();other.locator('.pair-board').wait_for()
 assert other.locator('[data-column="0"][data-pair="'+ids[0]+'"]').is_disabled()
 other.locator('[data-nav="progress"]').first.click();other.get_by_text('Progress and sound settings',exact=True).click()
 before=other.evaluate("localStorage.getItem('vox-progress-v1')")
 other.locator('#progress-file').set_input_files({'name':'bad.json','mimeType':'application/json','buffer':b'{"version":99}'})
 other.get_by_text('Could not restore:',exact=False).wait_for()
 assert other.evaluate("localStorage.getItem('vox-progress-v1')")==before
 for w in [320,390,768,1440]:
  other.set_viewport_size({'width':w,'height':900});assert other.evaluate('document.documentElement.scrollWidth<=innerWidth'),w
 bad_context=b.new_context()
 bad_context.add_init_script("Storage.prototype.setItem=function(){throw new DOMException('No storage','QuotaExceededError')}")
 bad=bad_context.new_page();bad.goto(BASE);bad.locator('.welcome-panel [data-lesson]').click();bad.locator('[data-action="begin-lesson"]').click()
 assert 'could not save' in bad.locator('.notice').inner_text();assert bad.locator('#answer-form').is_visible()
 assert not errors,errors
 b.close()
 print('PASS: incorrect lessons teach without unlock, keyboard answers, idempotent reload, mismatch guidance, backup transfer, invalid backup rejection, mobile settings and storage failure.')
