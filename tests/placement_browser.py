"""Written placement opens the next chapter while keeping completed lessons honest."""
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as p:
 b=p.chromium.launch(headless=True,executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
 page=b.new_page(viewport={'width':390,'height':900});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(os.environ.get('VOX_URL','http://localhost:4180/'))
 assert page.locator('[data-placement]').count()==1
 page.locator('.placement-offer summary').click();page.locator('[data-placement="0"]').click()
 dictionary=page.evaluate("async()=>Object.fromEntries((await import('./src/course.js')).words.map(word=>[word.id,word]))")
 def answer_round(misses):
  for i in range(12):
   s=page.evaluate("JSON.parse(localStorage.getItem('vox-progress-v1')).session")
   assert s['placement'] is True and s['questions'][s['index']]['type']=='type'
   word=s['questions'][s['index']]['word']
   page.locator('#typed-answer').fill('deliberately wrong' if i<misses else dictionary[word]['es'])
   page.locator('.check-answer').click()
   if i==3:
    page.reload();page.locator('.answer-feedback').wait_for()
   page.locator('[data-action="next-question"]').click()
 answer_round(2)
 assert '10 of 12' in page.locator('.round-result').inner_text()
 assert not page.evaluate("JSON.parse(localStorage.getItem('vox-progress-v1')).courses['en-es'].placements")
 page.locator('[data-action="replay"]').click();answer_round(1)
 assert '11 of 12' in page.locator('.round-result').inner_text()
 s=page.evaluate("JSON.parse(localStorage.getItem('vox-progress-v1'))")
 assert s['courses']['en-es']['completed']=={}
 assert s['courses']['en-es']['placements']['0']['best']==11
 assert s['session']['result']['xp']==0
 page.locator('[data-action="finish-round"]').click()
 assert page.locator('.lesson[data-lesson="food-0"]').is_enabled()
 assert page.locator('.lesson[data-lesson="food-1"]').is_disabled()
 assert page.locator('.lesson.placed').count()==4
 assert page.locator('[data-placement="1"]').count()==1
 assert page.locator('[data-placement="0"]').count()==0
 page.reload();assert page.locator('.lesson[data-lesson="food-0"]').is_enabled()
 assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
 assert not errors,errors
 b.close();print('PASS: sequential written placement, strict pass threshold, resume, replay, honest completion status and mobile layout')
