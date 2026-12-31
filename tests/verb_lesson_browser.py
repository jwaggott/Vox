"""A visible verb lesson leads to practice of that verb, with a separate mixed option."""
from playwright.sync_api import sync_playwright
import os,json
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
 for origin,target in [('en','es'),('en','fr'),('es','en')]:
  page=b.new_page(viewport={'width':390,'height':900});page.goto(os.environ.get('VOX_URL','http://localhost:4180/'));page.locator('[data-nav="course"]').click();page.locator('#from').select_option(origin);page.locator('#to').select_option(target);page.locator('[data-nav="verbs"]').first.click()
  assert page.locator('.verb-chooser [aria-pressed="true"]').count()==1
  assert page.locator('.verb-lesson tbody tr').count()=={'es':5,'fr':6,'en':5}[target]
  verb=page.locator('[data-teach-verb]').last.get_attribute('data-teach-verb');page.locator('[data-teach-verb]').last.click()
  assert verb in page.locator('.verb-lesson h2').inner_text()
  for width in [320,390,768,1440]:
   page.set_viewport_size({'width':width,'height':900});assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(target,width)
  page.get_by_role('button',name='Practise conjugations',exact=True).click()
  state=page.evaluate("JSON.parse(localStorage.getItem('vox-progress-v1'))")
  items=state['courses'][origin+'-'+target]['verbPractice']['items'];assert items and all(item['verb']==verb for item in items)
  page.close()
 page=b.new_page();page.goto(os.environ.get('VOX_URL','http://localhost:4180/'));page.locator('[data-nav="verbs"]').first.click();page.get_by_role('button',name='Practise mixed verbs',exact=True).click()
 state=page.evaluate("JSON.parse(localStorage.getItem('vox-progress-v1'))");items=state['courses']['en-es']['verbPractice']['items'];assert len(items)==10 and len({item['verb'] for item in items})>1
 b.close()
print('PASS: visible conjugation lessons, selected-verb practice in three languages, separate mixed practice and responsive layout')
