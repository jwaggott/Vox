"""Listening studio keeps source-language clues hidden and resumes its tiles."""
from playwright.sync_api import sync_playwright
from browser_helpers import wait_for_js
import os
with sync_playwright() as p:
 b=p.chromium.launch(headless=True,executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
 page=b.new_page(viewport={'width':390,'height':900});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(os.environ.get('VOX_URL','http://localhost:4180/'))
 page.locator('[data-nav="games"]').first.click();page.locator('[data-game="listening"]').click()
 assert page.get_by_role('heading',name='Listen, then build the sentence.',exact=True).is_visible()
 assert page.locator('.sentence-prompt').count()==0
 assert page.locator('.listening-prompt details').get_attribute('open') is None
 page.get_by_text('Read the transcript',exact=True).click()
 assert page.locator('.listening-prompt p[lang="es"]').is_visible()
 for question in range(3):
  state=page.evaluate("JSON.parse(localStorage.getItem('vox-progress-v1'))")['session']
  assert state['listen'] is True
  order=sorted(state['bank'],key=lambda item:item['id'])
  for i,tile in enumerate(order):
   page.locator('[data-pick="'+str(tile['id'])+'"]').click()
   if question==0 and i==0:
    page.reload();page.get_by_role('heading',name='Listen, then build the sentence.',exact=True).wait_for()
    assert page.locator('[data-unpick="'+str(tile['id'])+'"]').is_visible()
  page.get_by_role('button',name='Check sentence',exact=True).click();page.locator('[data-action="next-question"]').click()
 assert '3 of 3' in page.locator('.round-result').inner_text()
 page.locator('[data-action="replay"]').click()
 assert page.get_by_role('heading',name='Listen, then build the sentence.',exact=True).is_visible()
 assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
 assert not errors,errors
 b.close();print('PASS: listening prompts, optional transcript, tile persistence, complete round, replay and phone layout')
