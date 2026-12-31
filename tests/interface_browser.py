"""Course choices do not float over the page and secondary controls leave the header."""
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
 page=b.new_page(viewport={'width':1440,'height':900});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(os.environ.get('VOX_URL','http://localhost:4180/'));page.locator('.welcome-panel').wait_for()
 assert page.locator('.language-picker,.local-note').count()==0
 assert page.locator('aside [data-action="toggle-sound"]').count()==0
 page.locator('[data-nav="course"]').click();assert page.get_by_role('heading',name='Choose your course',exact=True).is_visible()
 assert page.get_by_label('I speak',exact=True).is_visible() and page.get_by_label('I’m learning',exact=True).is_visible()
 page.locator('#to').select_option('fr');assert page.locator('#to').input_value()=='fr'
 page.get_by_role('button',name='Back to learning',exact=True).click();assert page.locator('.welcome-panel').is_visible()
 assert page.locator('.chapter-nav a').count()==5
 page.locator('.chapter-nav a').last.click();page.locator('#chapter-5').wait_for()
 page.wait_for_function("() => document.querySelector('#chapter-5').getBoundingClientRect().top<900")
 assert page.locator('#chapter-5 [data-lesson]:disabled').count()>0
 assert 'bonjour' in page.locator('.practice-cards').inner_text() and 'hola' not in page.locator('.practice-cards').inner_text()
 page.evaluate('scrollTo(0,0)')
 page.locator('[data-nav="games"]').first.click()
 assert page.locator('.game-card').count()==5
 assert page.locator('.sentence-practice #sentence-chapter').count()==1
 assert 'bonjour' in page.locator('.practice-group').first.inner_text() and 'hola' not in page.locator('.practice-group').first.inner_text()
 for width in [320,390,768,1440]:
  page.set_viewport_size({'width':width,'height':900});assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
 page.locator('[data-nav="progress"]').first.click();page.get_by_text('Progress and sound settings',exact=True).click();assert page.locator('[data-action="toggle-sound"]').is_visible()
 for width in [320,390,768,1440]:
  page.set_viewport_size({'width':width,'height':900});assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
 assert page.locator('.sidebar').evaluate('(el)=>getComputedStyle(el).position')=='static'
 assert not errors,errors
 b.close()
print('PASS: normal-flow course settings, quieter header, relocated effects control, saved language selection and responsive layouts')
