"""Supabase SDK browser integration with simulated provider responses.
Real database ownership and revision behavior are tested separately in database.test.js.
This does not replace a live Supabase sign-up/email-delivery check.
"""
from browser_helpers import wait_for_js
from playwright.sync_api import sync_playwright
import json,os,time
BASE=os.environ.get('VOX_URL','http://localhost:4180/')
PROJECT='https://vox-test.supabase.co'
ALICE='11111111-1111-4111-8111-111111111111';BOB='22222222-2222-4222-8222-222222222222'
rows={};offline=set();calls=[]
CHARLIE='33333333-3333-4333-8333-333333333333'
users={'alice@example.test':ALICE,'bob@example.test':BOB,'charlie@example.test':CHARLIE}
def select_language(page, value):
 if not page.locator('#to').is_visible(): page.locator('[data-nav="course"]').click()
 page.locator('#to').select_option(value)
def user(email):return {'id':users[email],'email':email,'aud':'authenticated','role':'authenticated','created_at':'2027-01-01T00:00:00Z','app_metadata':{'provider':'email','providers':['email']},'user_metadata':{}}
def route_api(route):
 req=route.request;url=req.url;headers={'Content-Type':'application/json','Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info, x-supabase-api-version','Access-Control-Allow-Methods':'GET,POST,DELETE,OPTIONS'}
 def reply(data,status=200):route.fulfill(status=status,headers=headers,body=json.dumps(data))
 if req.method=='OPTIONS':route.fulfill(status=204,headers=headers);return
 if '/auth/v1/token' in url:
  body=req.post_data_json
  if body.get('email') not in users or body.get('password')!='test-password-123':reply({'message':'Invalid login credentials','error_code':'invalid_credentials'},400);return
  email=body['email'];uid=users[email];reply({'access_token':'test-'+uid,'token_type':'bearer','expires_in':3600,'expires_at':int(time.time())+3600,'refresh_token':'refresh-'+uid,'user':user(email)});return
 if '/auth/v1/signup' in url:reply({'id':'new-user','email':'new@example.test','identities':[]});return
 if '/auth/v1/recover' in url:reply({});return
 if '/auth/v1/logout' in url:reply({});return
 if '/rest/v1/' in url:
  token=req.headers.get('authorization','').replace('Bearer test-','');uid=token if token in users.values() else None
  if not uid:reply({'message':'Unauthenticated'},401);return
  calls.append((uid,req.method,url))
  if uid in offline:route.abort();return
  if '/vox_progress?' in url:
   wanted=url.split('user_id=eq.')[-1];reply([rows[uid]] if uid in rows and wanted==uid else []);return
  if '/rpc/vox_save_progress' in url:
   body=req.post_data_json;actual=rows.get(uid,{}).get('revision',0)
   if body['expected_revision']!=actual:reply({'code':'40001','message':'Progress changed on another device'},409);return
   rows[uid]={'data':body['progress_data'],'revision':actual+1,'updated_at':'2027-01-01T00:00:00Z'}
   reply({'revision':actual+1,'updated_at':'2027-01-01T00:00:00Z'});return
 reply({'message':'Unexpected simulated endpoint'},404)
with sync_playwright() as p:
 b=p.chromium.launch(headless=True,executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
 def device(width=1440):
  context=b.new_context(viewport={'width':width,'height':950})
  context.route('**/account-config.json',lambda route:route.fulfill(content_type='application/json',body=json.dumps({'url':PROJECT,'publishableKey':'sb_publishable_browser_test'})))
  context.route(PROJECT+'/**',route_api)
  page=context.new_page();errors=[];page.on('pageerror',lambda err:errors.append(str(err)));page.goto(BASE)
  page.locator('.welcome-panel').wait_for();return page,errors
 def account_page(page):page.locator('[data-nav="account"]').click()
 def login(page,email):
  account_page(page);page.locator('#account-email').wait_for();page.locator('#account-email').fill(email);page.locator('#account-password').fill('test-password-123');page.locator('#account-form .primary').click()
  wait_for_js(page,"!document.querySelector('#account-form')")
 def key(uid):return 'vox-account-v1-'+uid
 def snapshot(page,uid):return page.evaluate('(key)=>JSON.parse(localStorage.getItem(key))',key(uid))
 guest={'version':1,'revision':5,'from':'en','to':'es','courses':{'en-es':{'completed':{'greetings-0':{'best':5,'total':6}}}},'activity':{'2027-01-01':{'xp':40,'correct':5,'sessions':1,'bonus':True}},'session':None,'sound':False}
 page,errors=device()
 page.evaluate("(data)=>localStorage.setItem('vox-progress-v1',JSON.stringify(data))",guest);page.reload();page.locator('.welcome-panel').wait_for()
 login(page,'alice@example.test');page.locator('[data-action="fresh-account"]').wait_for()
 assert 'Bring your guest progress' in page.locator('.account-panel').inner_text()
 assert ALICE not in rows,'Guest data was not silently uploaded'
 page.locator('[data-action="fresh-account"]').click();page.locator('.welcome-panel').wait_for()
 wait_for_js(page,"document.querySelector('#sync-label')?.textContent.includes('Synced')")
 assert not rows[ALICE]['data']['courses']
 assert page.evaluate("JSON.parse(localStorage.getItem('vox-progress-v1')).activity")==guest['activity']
 # Complete a real lesson and wait for its account save.
 page.locator('.welcome-panel [data-lesson]').click();page.locator('[data-action="begin-lesson"]').click()
 dictionary=page.evaluate("async()=>{const m=await import('./src/course.js');return Object.fromEntries(m.words.map(w=>[w.id,w]));}")
 for i in range(6):
  s=snapshot(page,ALICE)['session'];q=s['questions'][s['index']]
  if q['type']=='choice':page.locator('[data-option="'+q['word']+'"]').click()
  else:page.locator('#typed-answer').fill(dictionary[q['word']][s['to'] if q.get('produce') else s['from']])
  page.locator('.check-answer').click();page.locator('[data-action="next-question"]').click()
 page.locator('[data-action="finish-round"]').click()
 wait_for_js(page,"document.querySelector('#sync-label')?.textContent.includes('Synced')")
 assert rows[ALICE]['data']['courses']['en-es']['completed']['greetings-0']
 page.locator('[data-nav="verbs"]').first.click();page.get_by_role('button',name='Practise conjugations',exact=True).click()
 verb=snapshot(page,ALICE)['courses']['en-es']['verbPractice']['items'][0]
 page.get_by_label('Verb form',exact=True).fill(verb['answer']);page.locator('#verb-form').get_by_role('button',name='Check answer',exact=True).click()
 wait_for_js(page,"document.querySelector('#sync-label')?.textContent.includes('Synced')")
 assert rows[ALICE]['data']['courses']['en-es']['verbPractice']['feedback']['ok']
 page.locator('[data-nav="learn"]').first.click()
 print('Account A: explicit guest choice, completed lesson and cloud save passed.',flush=True)
 phone,phone_errors=device(390);login(phone,'alice@example.test');phone.locator('.welcome-panel').wait_for()
 assert snapshot(phone,ALICE)['courses']==rows[ALICE]['data']['courses']
 assert not phone.locator('.lesson').nth(1).is_disabled()
 phone.locator('[data-nav="verbs"]').first.click()
 assert phone.get_by_role('heading',name=verb['subject']+' · '+verb['verb'],exact=True).is_visible()
 assert phone.get_by_role('heading',name='Correct',exact=True).is_visible()
 phone.locator('[data-nav="learn"]').first.click()

 other,other_errors=device(320);login(other,'bob@example.test');other.locator('.welcome-panel').wait_for()
 assert not snapshot(other,BOB)['courses'];assert other.locator('.lesson').nth(1).is_disabled()
 assert other.evaluate('(key)=>localStorage.getItem(key)',key(ALICE)) is None
 print('Separate devices resume A; account B has no access to A’s progress.',flush=True)
 # Phone writes first. The stale desktop may not erase it.
 select_language(phone,'fr');wait_for_js(phone,"document.querySelector('#sync-label')?.textContent.includes('Synced')")
 new_revision=rows[ALICE]['revision'];select_language(page,'fr')
 page.locator('[data-action="use-cloud"]').wait_for();assert rows[ALICE]['revision']==new_revision
 assert page.evaluate('(key)=>JSON.parse(localStorage.getItem(key)).pending',key(ALICE)+'-sync')
 page.on('dialog',lambda d:d.accept());page.locator('[data-action="use-cloud"]').click()
 wait_for_js(page,"document.querySelector('#sync-label')?.textContent.includes('Synced')")
 print('Stale-device conflict preserves the local copy and offers cloud recovery.',flush=True)
 # Offline changes remain per-account and do not spam the service.
 offline.add(BOB);select_language(other,'fr')
 wait_for_js(other,"document.querySelector('#sync-label')?.textContent.includes('Saved on this device')")
 count=len([c for c in calls if c[0]==BOB]);select_language(other,'es');other.wait_for_timeout(150)
 assert len([c for c in calls if c[0]==BOB])==count
 assert other.evaluate('(key)=>JSON.parse(localStorage.getItem(key)).pending',key(BOB)+'-sync')
 other.reload();other.locator('[data-action="retry-sync"]').wait_for()
 assert other.evaluate('(key)=>JSON.parse(localStorage.getItem(key)).to',key(BOB))=='es'
 assert 'Spanish' in other.locator('[data-nav="course"]').inner_text()
 offline.remove(BOB);other.locator('[data-action="retry-sync"]').click()
 wait_for_js(other,"document.querySelector('#sync-label')?.textContent.includes('Synced')")
 assert rows[BOB]['data']['to']=='es'
 print('Offline account changes remain local and retry once online.',flush=True)
 # A separate new account can explicitly choose the guest import instead.
 imported,import_errors=device(390)
 imported.evaluate("(data)=>localStorage.setItem('vox-progress-v1',JSON.stringify(data))",guest);imported.reload();imported.locator('.welcome-panel').wait_for()
 login(imported,'charlie@example.test');imported.locator('[data-action="import-guest"]').click()
 wait_for_js(imported,"document.querySelector('#sync-label')?.textContent.includes('Synced')")
 assert rows[CHARLIE]['data']['courses']==guest['courses'];assert rows[CHARLIE]['data']['activity']==guest['activity']
 assert imported.evaluate("JSON.parse(localStorage.getItem('vox-progress-v1')).activity")==guest['activity']
 # Confirmation and reset requests must show truthful provider outcomes.
 signed_out,auth_errors=device(390);account_page(signed_out)
 signed_out.locator('#account-email').fill('alice@example.test');signed_out.locator('#account-password').fill('wrong-password');signed_out.locator('#account-form .primary').click()
 signed_out.get_by_text('We couldn’t sign you in.',exact=False).wait_for()
 signed_out.locator('[data-auth-mode="signup"]').click();signed_out.locator('#account-email').fill('new@example.test');signed_out.locator('#account-password').fill('test-password-123');signed_out.locator('#account-form .primary').click()
 signed_out.get_by_text('Check your email to confirm',exact=False).wait_for()
 assert signed_out.locator('[data-nav="account"]').inner_text()=='Sign in'
 signed_out.locator('[data-auth-mode="login"]').click();signed_out.locator('[data-auth-mode="forgot"]').click()
 signed_out.locator('#account-email').fill('alice@example.test');signed_out.locator('#account-form .primary').click()
 signed_out.get_by_text('If that account exists',exact=False).wait_for()
 print('Explicit guest import, failed login, confirmation messaging and reset request passed.',flush=True)
 # Signing out restores the untouched guest, never the account document.
 account_page(page);page.locator('[data-action="sign-out"]').click();page.locator('.welcome-panel').wait_for()
 assert page.evaluate("JSON.parse(localStorage.getItem('vox-progress-v1')).activity")==guest['activity']
 assert page.locator('[data-nav="account"]').inner_text()=='Sign in'
 for width in [320,390,768,1440]:
  page.set_viewport_size({'width':width,'height':950});account_page(page)
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
 assert not errors+phone_errors+other_errors+import_errors+auth_errors,errors+phone_errors+other_errors+import_errors+auth_errors
 b.close()
 print('PASS: SDK sign-in, explicit guest import choice, cloud writes, phone resume, two-user isolation, conflicts, offline retry, sign-out and mobile account UI.')
