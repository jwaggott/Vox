"""Mistakes should survive leaving a lesson and clear only after productive review."""
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':390,'height':900})
    page.on('dialog',lambda dialog:dialog.accept())
    page.goto(os.environ.get('VOX_URL','http://localhost:4180/'))
    page.locator('.welcome-panel [data-lesson]').click()
    page.locator('[data-action="begin-lesson"]').click()
    assert page.locator('.question-word').count()==0
    state=page.evaluate("JSON.parse(localStorage.getItem('vox-progress-v1'))")
    question=state['session']['questions'][0]
    wrong=next(word for word in question['options'] if word!=question['word'])
    page.locator('[data-option="'+wrong+'"]').click()
    page.locator('.check-answer').click()
    page.locator('[data-nav="learn"]').first.click()
    page.locator('[data-action="start-review"]').click()
    page.locator('[data-option="'+question['word']+'"]').click()
    page.locator('.check-answer').click()
    page.locator('[data-action="next-question"]').click()
    page.reload()
    page.locator('#typed-answer').wait_for()
    target=page.evaluate("async id=>(await import('./src/course.js')).words.find(w=>w.id===id).es",question['word'])
    page.locator('#typed-answer').fill(target)
    page.locator('.check-answer').click()
    page.locator('[data-action="next-question"]').click()
    assert '2 of 2' in page.locator('.round-result').inner_text()
    assert page.evaluate("Object.keys(JSON.parse(localStorage.getItem('vox-progress-v1')).courses['en-es'].review || {}).length")==0
    page.locator('[data-action="finish-round"]').click()
    assert page.locator('[data-action="start-review"]').count()==0
    assert page.locator('.lesson').nth(1).is_disabled()
    browser.close()
print('PASS: contextual challenge, persistent mistakes, resumable review and written-recall clearance')
