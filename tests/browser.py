"""Run with a local Vox server, Python Playwright and /usr/bin/chromium."""
from playwright.sync_api import sync_playwright
import os
BASE=os.environ.get('VOX_URL','http://localhost:4180/')
with sync_playwright() as p:
 browser=p.chromium.launch(headless=True,executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
 context=browser.new_context(viewport={'width':1440,'height':1000},reduced_motion='reduce')
 page=context.new_page();errors=[];api=[]
 page.on('pageerror',lambda error:errors.append(str(error)))
 page.on('request',lambda req:api.append(req.url) if '/api/' in req.url else None)
 page.goto(BASE);page.locator('.welcome-panel').wait_for()
 dictionary=page.evaluate("async()=>{const m=await import('./src/course.js');return Object.fromEntries(m.words.map(w=>[w.id,w]));}")
 def state():return page.evaluate("JSON.parse(localStorage.getItem('vox-progress-v1'))")
 def click_action(action):page.locator('[data-action="'+action+'"]').click()
 def next_correct():
  s=state()['session'];q=s['questions'][s['index']] if s['mode']=='lesson' else {'word':s['word'],'type':'choice'}
  if q['type']=='choice':page.locator('[data-option="'+q['word']+'"]').click()
  else:page.locator('#typed-answer').fill(dictionary[q['word']][s['to'] if q.get('produce') else s['from']])
  page.locator('#answer-form button[type="submit"], #answer-form .check-answer').click()
  assert page.locator('.answer-feedback.correct').is_visible()
  click_action('next-question')
 for source,target in [('en','es'),('en','fr'),('es','en'),('es','fr'),('fr','en'),('fr','es')]:
  page.locator('[data-nav="course"]').click()
  page.locator('#from').select_option(source)
  if not page.locator('#to').is_visible(): page.locator('[data-nav="course"]').click()
  page.locator('#to').select_option(target)
  page.locator('[data-nav="learn"]').first.click()
  page.locator('.welcome-panel [data-lesson]').click();click_action('begin-lesson')
  for i in range(6):
   if i==3:
    before=state()['session'];page.reload();page.locator('#answer-form').wait_for();assert state()['session']==before
   next_correct()
  assert state()['session']['result']['passed']
  assert state()['session']['result']['xp']==30
  click_action('finish-round')
  assert not page.locator('.lesson').nth(1).is_disabled()
  assert page.locator('.lesson').nth(2).is_disabled()
  print('Completed and reloaded first lesson:',source,'to',target,flush=True)
 assert len(state()['courses'])==6
 assert sum(d['xp'] for d in state()['activity'].values())==200,'Only one daily bonus across all six courses'
 page.locator('[data-nav="games"]').first.click();page.locator('[data-game="pairs"]').click()
 for word in list(state()['session']['ids']):
  page.locator('[data-column="0"][data-pair="'+word+'"]').click()
  page.locator('[data-column="1"][data-pair="'+word+'"]').click()
 assert state()['session']['result']['correct']==5
 click_action('finish-round');page.locator('[data-game="sentence"]').click()
 sentence_data=page.evaluate("async()=>{const m=await import('./src/course.js');return m.sentences;}")
 for i in range(3):
  s=state()['session'];expected=sentence_data[s['ids'][s['index']]][s['to']].split(' ');remaining=list(s['bank'])
  for word in expected:
   tile=next(t for t in remaining if t['text']==word);remaining.remove(tile)
   index=next(j for j,t in enumerate(s['bank']) if t['id']==tile['id'])
   if index<10:page.keyboard.press(str((index+1)%10))
   else:page.locator('[data-pick="'+str(tile['id'])+'"]').click()
  page.locator('body').click(position={'x':1,'y':1});page.keyboard.press('Enter');assert page.locator('.answer-feedback.correct').is_visible();page.keyboard.press('Enter')
 assert state()['session']['result']['correct']==3
 click_action('finish-round');page.clock.install();page.locator('[data-game="quickfire"]').click()
 for i in range(3):next_correct()
 deadline=state()['session']['endAt'];page.locator('[data-nav="learn"]').first.click();page.clock.fast_forward(46000)
 page.reload();page.locator('.round-result').wait_for();assert state()['session']['endAt']==deadline
 assert state()['session']['result']['passed'];assert state()['session']['result']['correct']==3
 print('All three games passed; Quickfire survives leaving and expired reload.',flush=True)
 click_action('finish-round');page.locator('[data-nav="progress"]').first.click()
 assert page.locator('.progress-stats strong').first.inner_text().strip().startswith('1')
 page.get_by_text('Progress and sound settings',exact=True).click()
 with page.expect_download() as download:click_action('backup')
 assert download.value.suggested_filename=='vox-progress.json'
 for width in [320,390,768,1440]:
  page.set_viewport_size({'width':width,'height':1000})
  for tab in ['learn','games','progress']:
   page.locator('[data-nav="'+tab+'"]').first.click()
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(width,tab)
 print('Progress, backup and responsive navigation passed at 320/390/768/1440.',flush=True)
 # A second tab must not silently replace a newer saved career.
 other=context.new_page();other.goto(BASE);other.locator('.welcome-panel').wait_for()
 page.locator('[data-nav="learn"]').first.click();page.locator('.welcome-panel [data-lesson]').click();click_action('begin-lesson')
 other.locator('[data-action="reload"]').wait_for();assert 'another tab' in other.locator('.notice').inner_text()
 assert not errors,errors
 assert not api,api
 page.screenshot(path='/tmp/vox-desktop.png',full_page=True)
 other.close();browser.close()
 print('PASS: six directions, mastery gates, resumable lessons, daily bonus, all games, streak, mobile and stale-tab protection.',flush=True)
