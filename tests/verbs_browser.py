"""Conjugation migration, feedback, retries and transfer through the normal backup."""
from playwright.sync_api import sync_playwright
from browser_helpers import wait_for_js
import os,json
BASE=os.environ.get('VOX_URL','http://localhost:4180/')
with sync_playwright() as p:
 b=p.chromium.launch(headless=True,executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
 page=b.new_page(viewport={'width':390,'height':900});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(BASE)
 legacy={'language':'es','items':[{'verb':'hablar','answer':'hablo','subject':'yo'},{'verb':'comer','answer':'comes','subject':'tú'}],'index':0,'correct':0,'feedback':None,'missed':[]}
 page.evaluate("value=>localStorage.setItem('vox-progress-v1-verbs-en-es',JSON.stringify(value))",legacy)
 page.locator('[data-nav="verbs"]').first.click()
 assert page.get_by_role('heading',name='yo · hablar',exact=True).is_visible()
 state=lambda:page.evaluate("JSON.parse(localStorage.getItem('vox-progress-v1'))")
 assert state()['courses']['en-es']['verbPractice']==legacy
 page.get_by_label('Verb form',exact=True).fill('wrong');page.locator('#verb-form').get_by_role('button',name='Check answer',exact=True).click()
 page.reload();page.locator('[data-nav="verbs"]').first.click()
 assert page.get_by_role('heading',name='Keep practising',exact=True).is_visible()
 page.get_by_role('button',name='Continue',exact=True).click()
 page.get_by_label('Verb form',exact=True).fill('comes');page.locator('#verb-form').get_by_role('button',name='Check answer',exact=True).click();page.get_by_role('button',name='Continue',exact=True).click()
 assert page.get_by_role('heading',name='1 of 2 correct',exact=True).is_visible()
 page.get_by_role('button',name='Retry missed forms',exact=True).click()
 assert len(state()['courses']['en-es']['verbPractice']['items'])==1
 page.locator('[data-nav="progress"]').first.click();page.get_by_text('Progress and sound settings',exact=True).click()
 with page.expect_download() as dl:page.locator('[data-action="backup"]').click()
 backup=dl.value.path()
 other=b.new_page(viewport={'width':320,'height':900});other.on('dialog',lambda d:d.accept());other.goto(BASE)
 other.locator('[data-nav="progress"]').first.click();other.get_by_text('Progress and sound settings',exact=True).click()
 other.locator('#progress-file').set_input_files(backup)
 wait_for_js(other,"JSON.parse(localStorage.getItem('vox-progress-v1'))?.courses?.['en-es']?.verbPractice?.items.length===1")
 other.locator('[data-nav="verbs"]').first.click();other.get_by_label('Verb form',exact=True).fill('hablo');other.locator('#verb-form').get_by_role('button',name='Check answer',exact=True).click();other.get_by_role('button',name='Continue',exact=True).click()
 assert other.get_by_role('heading',name='1 of 1 correct',exact=True).is_visible()
 other.get_by_role('button',name='Back to the lesson',exact=True).click();other.reload();other.locator('[data-nav="verbs"]').first.click()
 assert other.get_by_role('button',name='Practise conjugations',exact=True).is_visible()
 assert other.evaluate("JSON.parse(localStorage.getItem('vox-progress-v1')).courses['en-es'].verbPractice===null")
 other.get_by_label('Practice focus',exact=True).select_option('tener')
 other.get_by_role('button',name='Practise conjugations',exact=True).click()
 focused=other.evaluate("JSON.parse(localStorage.getItem('vox-progress-v1')).courses['en-es'].verbPractice")
 assert len(focused['items'])==5 and all(item['verb']=='tener' for item in focused['items'])
 other.get_by_label('Verb form',exact=True).fill('wrong');other.locator('#verb-form').get_by_role('button',name='Check answer',exact=True).click()
 assert other.get_by_text('Tener changes in several forms:',exact=False).is_visible()
 assert other.evaluate('document.documentElement.scrollWidth<=innerWidth')
 assert not errors,errors
 b.close();print('PASS: legacy conjugation migration, feedback resume, focused retries, backup transfer, explicit reset and mobile layout')
