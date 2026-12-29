"""An early account click updates after SDK initialization without a second click."""
from playwright.sync_api import sync_playwright
from browser_helpers import wait_for_js
import os,json
with sync_playwright() as p:
 b=p.chromium.launch(headless=True,executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
 context=b.new_context(viewport={'width':390,'height':900});pending=[]
 context.route('**/account-config.json',lambda route:pending.append(route))
 page=context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(os.environ.get('VOX_URL','http://localhost:4180/'))
 page.get_by_role('button',name='Sign in',exact=True).click()
 assert page.get_by_text('Getting sign-in ready…',exact=True).is_visible()
 assert page.locator('#account-form').count()==0
 assert len(pending)==1
 pending.pop().fulfill(content_type='application/json',body=json.dumps({'url':'https://vox-test.supabase.co','publishableKey':'sb_publishable_browser_test'}))
 page.get_by_label('Email',exact=True).wait_for()
 assert page.get_by_role('heading',name='Welcome back',exact=True).is_visible()
 # Loading a blank public configuration ends honestly, without a false sign-in form.
 page.reload();page.get_by_role('button',name='Sign in',exact=True).click()
 assert page.get_by_text('Getting sign-in ready…',exact=True).is_visible()
 pending.pop().fulfill(content_type='application/json',body='{}')
 page.get_by_text('Accounts aren’t available',exact=False).wait_for()
 assert page.locator('#account-form').count()==0
 assert not errors,errors
 b.close();print('PASS: delayed account initialization, automatic form refresh and honest unconfigured account state')
