"""A timed round reopened on another day must not earn a visit-only streak day."""
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as p:
 b=p.chromium.launch(headless=True,executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
 page=b.new_page()
 page.clock.install(time=__import__('datetime').datetime(2027,1,1,12))
 page.goto(os.environ.get('VOX_URL','http://localhost:4180/'))
 page.locator('[data-nav="games"]').first.click();page.locator('[data-game="quickfire"]').click()
 for i in range(3):
  s=page.evaluate("JSON.parse(localStorage.getItem('vox-progress-v1')).session")
  page.locator('[data-option="'+s['word']+'"]').click();page.locator('.check-answer').click();page.locator('[data-action="next-question"]').click()
 page.locator('[data-nav="learn"]').first.click();page.clock.fast_forward(86400000)
 page.reload();page.locator('.round-result').wait_for()
 activity=page.evaluate("JSON.parse(localStorage.getItem('vox-progress-v1')).activity")
 assert activity['2027-01-01']['sessions']==1,activity
 assert '2027-01-02' not in activity,activity
 b.close()
 print('PASS: reopening yesterday’s expired Quickfire counts its original day, not today’s visit.')
