"""Accent teaching, check grading and keyboard character insertion."""
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as p:
 b=p.chromium.launch(headless=True,executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
 page=b.new_page(viewport={'width':390,'height':900});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(os.environ.get('VOX_URL','http://localhost:4180/'))
 def seed(mode,target,word):
  page.evaluate('''async ({mode,target,word})=>{
   const c=await import('./src/course.js'),p=await import('./src/progress.js');const s=p.freshState();s.to=target;s.from=target==='en'?'es':'en';
   const ids=[word,...c.words.filter(w=>w.id!==word).map(w=>w.id)].slice(0,mode==='assessment'?12:6);
   s.session={mode,chapterIndex:0,lessonId:c.lessons[0].id,from:s.from,to:target,index:0,correct:0,feedback:null,questions:ids.map(id=>({word:id,type:'type',produce:true}))};
   localStorage.setItem(p.STORAGE_KEY,JSON.stringify(s));
  }''',{'mode':mode,'target':target,'word':word});page.reload();page.locator('#typed-answer').wait_for()
 yes=page.evaluate("async()=>(await import('./src/course.js')).words.find(w=>w.id==='yes').id")
 seed('lesson','es',yes)
 page.locator('#typed-answer').fill('si');page.reload();page.locator('#typed-answer').wait_for()
 assert page.locator('#typed-answer').input_value()=='si'
 assert page.locator('.answer-feedback').count()==0
 page.locator('#typed-answer').fill('si');page.locator('.check-answer').click()
 assert page.locator('.answer-feedback.correct').count()==1
 assert 'Check the accents' in page.locator('.answer-feedback').inner_text()
 seed('assessment','es',yes);assert 'Include the accents' in page.locator('.answer-direction').inner_text()
 page.locator('#typed-answer').fill('si');page.locator('.check-answer').click()
 assert page.locator('.answer-feedback.incorrect').count()==1
 assert 'requires the accents' in page.locator('.answer-feedback').inner_text()
 seed('assessment','fr','nice-meeting')
 field=page.locator('#typed-answer');assert field.get_attribute('lang')=='fr'
 field.fill('EnchantX');field.evaluate('(node)=>node.setSelectionRange(7,8)')
 disclosure=page.get_by_text('Add an accent',exact=True);disclosure.focus();disclosure.press('Enter')
 assert page.locator('.answer-feedback').count()==0
 assert page.locator('.accent-picker').get_attribute('open') is not None
 key=page.get_by_role('button',name='é',exact=True);key.focus();key.press('Enter')
 assert field.input_value()=='Enchanté'
 assert field.evaluate('(node)=>node===document.activeElement')
 page.reload();field=page.locator('#typed-answer');field.wait_for();assert field.input_value()=='Enchanté'
 assert page.locator('.answer-feedback').count()==0
 field.focus()
 field.press('Enter');assert page.locator('.answer-feedback.correct').count()==1
 seed('lesson','en',yes)
 assert page.locator('.accent-picker').count()==0
 assert page.locator('#typed-answer').get_attribute('maxlength')=='300'
 page.evaluate("(()=>{const original=Storage.prototype.setItem;Storage.prototype.setItem=function(key,value){if(key==='vox-progress-v1')throw new DOMException('Full','QuotaExceededError');return original.call(this,key,value)}})()")
 page.locator('#typed-answer').fill('Draft retained')
 assert 'could not save' in page.locator('#quiz-draft-status').inner_text()
 assert page.locator('#typed-answer').input_value()=='Draft retained'
 assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
 assert not errors,errors
 b.close();print('PASS: beginner accent correction, strict checks, accepted spelling, selection replacement, Enter activation, input language and mobile layout')
