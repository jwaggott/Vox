"""Due review is available, resumable and rescheduled without unlocking lessons."""
from playwright.sync_api import sync_playwright
import os,json
with sync_playwright() as p:
 b=p.chromium.launch(headless=True,executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
 page=b.new_page(viewport={'width':390,'height':900});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.clock.install(time=__import__('datetime').datetime(2027,7,15,12))
 page.goto(os.environ.get('VOX_URL','http://localhost:4180/'))
 page.evaluate("""()=>{const s=JSON.parse(localStorage.getItem('vox-progress-v1'))||{version:1,revision:0,from:'en',to:'es',courses:{},activity:{},session:null,sound:true};s.courses['en-es']={completed:{},retention:{hello:{streak:1,due:'2027-07-15'}}};localStorage.setItem('vox-progress-v1',JSON.stringify(s));}""")
 page.reload();page.get_by_role('button',name='Review due words',exact=True).click()
 page.locator('[data-option="hello"]').click();page.locator('.check-answer').click();page.locator('[data-action="next-question"]').click()
 page.reload();page.locator('#typed-answer').fill('hola');page.locator('.check-answer').click();page.locator('[data-action="next-question"]').click()
 s=page.evaluate("JSON.parse(localStorage.getItem('vox-progress-v1'))")
 assert s['courses']['en-es']['retention']['hello']=={'streak':2,'due':'2027-07-18'}
 assert s['courses']['en-es']['completed']=={}
 assert s['session']['result']['xp']==0
 page.locator('[data-action="finish-round"]').click();assert page.locator('[data-action="start-review"]').count()==0
 assert not errors,errors
 b.close();print('PASS: due review, interrupted-round resume, spaced rescheduling and no lesson unlock or repeated XP')
