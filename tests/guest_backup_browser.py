"""An unconfigured public account entry leads to usable backup/restore rather than a dead sign-in."""
from playwright.sync_api import sync_playwright
import os,json
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox']);page=b.new_page(viewport={'width':390,'height':900});page.goto(os.environ.get('VOX_URL','http://localhost:4180/'))
 page.get_by_role('button',name='Save progress',exact=True).wait_for();page.get_by_role('button',name='Save progress',exact=True).click()
 assert page.get_by_role('heading',name='Save your progress',exact=True).is_visible()
 assert page.locator('#account-form').count()==0
 with page.expect_download() as result:page.get_by_role('button',name='Download progress backup',exact=True).click()
 backup=result.value.path();saved=json.load(open(backup));assert saved['version']==1 and 'courses' in saved
 saved['activity']={'2027-01-02':{'sessions':1,'correct':5,'xp':35,'bonus':True}}
 page.on('dialog',lambda dialog:dialog.accept());page.locator('#progress-file').set_input_files({'name':'vox-progress.json','mimeType':'application/json','buffer':json.dumps(saved).encode()})
 page.get_by_role('heading',name='Your progress',exact=True).wait_for()
 assert page.locator('.progress-stats article').last.locator('strong').inner_text()=='35'
 assert page.evaluate("JSON.parse(localStorage.getItem('vox-progress-v1')).activity['2027-01-02'].xp")==35
 for width in [320,390,768,1440]:
  page.set_viewport_size({'width':width,'height':900});assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
 b.close()
print('PASS: honest unconfigured account entry, real backup download and restore, and responsive layout')
