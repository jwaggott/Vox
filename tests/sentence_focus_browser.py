"""Later taught expressions support focused sentence, writing and listening practice."""
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
 page=b.new_page(viewport={'width':390,'height':900});errors=[];page.on('pageerror',lambda error:errors.append(str(error)))
 base=os.environ.get('VOX_URL','http://localhost:4216/');page.goto(base)
 page.locator('[data-nav="games"]').first.click();assert page.locator('#sentence-chapter option').count()==2
 for origin,target,mode in [('en','es','writing'),('en','fr','listening'),('es','en','sentence')]:
  page.evaluate('''async ({origin,target})=>{const p=await import('./src/progress.js'),c=await import('./src/course.js'),s=p.freshState();s.from=origin;s.to=target;p.course(s).completed=Object.fromEntries(c.lessons.map(l=>[l.id,{best:6,total:6}]));localStorage.setItem(p.STORAGE_KEY,JSON.stringify(s));}''',{'origin':origin,'target':target})
  page.reload();page.locator('[data-nav="games"]').first.click();page.get_by_label('Sentence and listening practice focus',exact=True).select_option('4')
  page.locator('[data-game="'+mode+'"]').click()
  state=lambda:page.evaluate("JSON.parse(localStorage.getItem('vox-progress-v1')).session")
  sentences=page.evaluate("async()=>(await import('./src/course.js')).sentences")
  s=state();assert all(tile['text'] not in ['?','!'] for tile in s['bank']);assert s['chapterFocus']==4 and all(sentences[index]['unit'] in [10,11,12] for index in s['ids'])
  if mode=='writing':
   for _ in range(3):
    s=state();page.locator('#sentence-writing-answer').fill(sentences[s['ids'][s['index']]][target]);page.locator('#sentence-writing-answer').press('Enter');page.locator('[data-action="next-question"]').click()
   page.locator('[data-action="replay"]').click();assert state()['chapterFocus']==4
  else:
   for index in range(len(s['bank'])):page.locator('[data-pick="'+str(index)+'"]').click()
   page.locator('[data-action="check-sentence"]').click();assert page.locator('.answer-feedback.correct').is_visible()
  before=state();page.reload();page.locator('.exercise').wait_for();assert state()==before
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
 assert not errors,errors
 b.close()
print('PASS: future-chapter gating, later expressions, three practice modes, multiple language directions, focused replay, reload and mobile layout')
