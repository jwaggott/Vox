"""Whole-sentence recall, draft recovery and transfer in every language direction."""
from playwright.sync_api import sync_playwright
from browser_helpers import wait_for_js
import os,json
BASE=os.environ.get('VOX_URL','http://localhost:4180/')
with sync_playwright() as p:
 b=p.chromium.launch(headless=True,executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
 page=b.new_page(viewport={'width':390,'height':900});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(BASE);page.locator('[data-nav="games"]').first.click();page.locator('[data-game="writing"]').click()
 state=lambda:page.evaluate("JSON.parse(localStorage.getItem('vox-progress-v1'))")
 sentences=page.evaluate("async()=>(await import('./src/course.js')).sentences")
 assert page.get_by_role('heading',name='Write the sentence from memory.',exact=True).is_visible()
 assert page.locator('.word-bank,[data-pick]').count()==0
 field=page.locator('#sentence-writing-answer');field.fill('A partial draft <not markup>')
 assert state()['session']['answer']=='A partial draft <not markup>'
 page.reload();field=page.locator('#sentence-writing-answer');assert field.input_value()=='A partial draft <not markup>'
 # Keyboard accent insertion persists, and cannot exceed the draft limit.
 page.get_by_text('Add an accent',exact=True).focus();page.get_by_text('Add an accent',exact=True).press('Enter')
 assert page.locator('.answer-feedback').count()==0
 field.fill('x'*500);page.get_by_role('button',name='á',exact=True).click();assert len(field.input_value())==500
 field.fill('A transferable draft')
 page.locator('[data-nav="progress"]').first.click();page.get_by_text('Progress and sound settings',exact=True).click()
 with page.expect_download() as download:page.locator('[data-action="backup"]').click()
 other=b.new_page(viewport={'width':320,'height':900});other.on('dialog',lambda d:d.accept());other.goto(BASE)
 other.locator('[data-nav="progress"]').first.click();other.get_by_text('Progress and sound settings',exact=True).click();other.locator('#progress-file').set_input_files(download.value.path())
 other.locator('[data-nav="learn"]').first.click();other.locator('[data-action="resume"]').click()
 assert other.locator('#sentence-writing-answer').input_value()=='A transferable draft'
 other.close()
 page.locator('[data-nav="learn"]').first.click();page.locator('[data-action="resume"]').click()
 for index in range(3):
  session=state()['session'];sentence=sentences[session['ids'][session['index']]]
  field=page.locator('#sentence-writing-answer');field.fill('A deliberately incorrect sentence' if index==1 else sentence[session['to']])
  field.press('Enter');assert page.locator('.answer-feedback.incorrect' if index==1 else '.answer-feedback.correct').is_visible()
  page.locator('[data-action="next-question"]').press('Enter')
 assert state()['session']['result']['correct']==2 and state()['session']['result']['xp']==10
 assert not state()['courses'].get('en-es',{}).get('completed',{})
 activity=state()['activity'];page.reload();page.locator('.round-result').wait_for();assert state()['activity']==activity
 page.locator('[data-action="replay"]').click();assert state()['session']['write'] is True
 assert page.locator('#sentence-writing-answer').input_value()==''
 # Every pair has a source-language prompt and target-language writing field.
 for source,target in [('en','fr'),('es','en'),('es','fr'),('fr','en'),('fr','es')]:
  page.evaluate('''({source,target})=>{const key='vox-progress-v1',s=JSON.parse(localStorage.getItem(key));s.from=source;s.to=target;s.session=null;localStorage.setItem(key,JSON.stringify(s));}''',{'source':source,'target':target});page.reload()
  page.locator('[data-nav="games"]').first.click();page.locator('[data-game="writing"]').click();session=state()['session'];sentence=sentences[session['ids'][0]]
  assert page.locator('.sentence-prompt').inner_text()==sentence[source]
  assert page.locator('#sentence-writing-answer').get_attribute('lang')==target
  page.locator('#sentence-writing-answer').fill(sentence[target]);page.locator('#sentence-writing-answer').press('Enter')
  assert page.locator('.answer-feedback.correct').is_visible()
 for width in [320,390,768,1440]:
  page.set_viewport_size({'width':width,'height':900});assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
 assert not errors,errors
 b.close();print('PASS: full-sentence recall, draft reload, backup transfer, accent limits, two-of-three rewards, replay, six language directions and mobile layouts')
