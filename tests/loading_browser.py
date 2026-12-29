"""Only for the built static site: validate release identity and the guest load path."""
from playwright.sync_api import sync_playwright
import os,re
BASE=os.environ.get('VOX_URL','http://localhost:4180/').rstrip('/')+'/'
with sync_playwright() as p:
 b=p.chromium.launch(headless=True,executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
 page=b.new_page();scripts=[];errors=[]
 page.on('request',lambda request:scripts.append(request.url) if request.resource_type=='script' else None)
 page.on('pageerror',lambda error:errors.append(str(error)))
 page.goto(BASE);page.locator('.welcome-panel').wait_for();page.wait_for_load_state('networkidle')
 response=page.request.get(BASE+'release.json');assert response.ok
 release=response.json();assert re.fullmatch('[a-f0-9]{40}',release['sourceCommit'])
 if os.environ.get('GITHUB_ACTIONS')=='true':assert release['sourceDirty'] is False
 assets=release['assets'];assert assets['app.js']['bytes']<150000
 sdk=[asset for path,asset in assets.items() if path.startswith('chunks/supabase.')]
 assert len(sdk)==1
 config=page.request.get(BASE+'account-config.json').json()
 if not config.get('url'):
  assert not any(asset['file'] in url for asset in sdk for url in scripts)
 for asset in assets.values():
  result=page.request.get(BASE+asset['file']);assert result.ok
  assert len(result.body())==asset['bytes']
 # Exercise the built bundle below a path prefix, as on GitHub Pages.
 prefix=BASE+'nested-vox/'
 def nested(route):
  relative=route.request.url[len(prefix):]
  route.fulfill(response=page.request.get(BASE+relative))
 page.route(prefix+'**',nested)
 configs=[];page.on('request',lambda request:configs.append(request.url) if 'account-config.json' in request.url else None)
 page.goto(prefix);page.locator('.welcome-panel').wait_for();page.wait_for_load_state('networkidle')
 assert prefix+'account-config.json' in configs,configs
 assert not errors,errors
 b.close();print('PASS: release identity, main-script budget, published asset bytes and optional account-SDK loading and configuration below a URL prefix')
