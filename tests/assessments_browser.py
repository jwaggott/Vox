"""Exercise chapter checks through real lesson controls and saved-state recovery."""
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':390,'height':900})
    page.goto(os.environ.get('VOX_URL','http://localhost:4180/'))
    page.locator('.dashboard').wait_for()
    assert page.locator('[data-chapter-check="0"]').is_disabled()
    page.evaluate('''async()=>{
      const c=await import('./src/course.js');
      const p=await import('./src/progress.js');
      const s=p.freshState();
      s.courses['en-es']={completed:Object.fromEntries(c.lessons.filter(l=>c.chapters[0].units.includes(l.unit)).map(l=>[l.id,{best:6,total:6}]))};
      localStorage.setItem(p.STORAGE_KEY,JSON.stringify(s));
    }''')
    page.reload()
    page.locator('[data-chapter-check="0"]').click()
    dictionary=page.evaluate("async()=>Object.fromEntries((await import('./src/course.js')).words.map(w=>[w.id,w]))")
    for index in range(12):
        if index==4:
            page.reload()
            page.locator('#answer-form').wait_for()
        session=page.evaluate("JSON.parse(localStorage.getItem('vox-progress-v1')).session")
        question=session['questions'][session['index']]
        if question['type']=='choice':
            answer=question['word'] if index else next(value for value in question['options'] if value!=question['word'])
            page.locator('[data-option="'+answer+'"]').click()
        else:
            page.locator('#typed-answer').fill(dictionary[question['word']]['es'])
        page.locator('.check-answer').click()
        page.locator('[data-action="next-question"]').click()
    assert '11 of 12' in page.locator('.round-result').inner_text()
    assert page.locator('.assessment-feedback li').count()==1
    assert page.locator('.assessment-scores dd').all_text_contents()==['5/6','6/6']
    before=page.evaluate("JSON.parse(localStorage.getItem('vox-progress-v1')).activity")
    page.reload()
    page.locator('.round-result').wait_for()
    assert page.evaluate("JSON.parse(localStorage.getItem('vox-progress-v1')).activity")==before
    page.locator('[data-action="finish-round"]').click()
    assert '11/12 best' in page.locator('.chapter-check').first.inner_text()
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    browser.close()
print('PASS: chapter gate, mixed questions, reload, results breakdown, missed expressions and idempotent rewards')
