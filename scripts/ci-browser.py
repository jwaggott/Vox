"""Use the runner's browser, provisioning Playwright Chromium only if needed."""
import os,shutil,subprocess,sys
from playwright.sync_api import sync_playwright
browser=shutil.which('google-chrome') or shutil.which('google-chrome-stable')
if not browser:
    subprocess.run([sys.executable,'-m','playwright','install','--with-deps','chromium'],check=True,timeout=300)
    with sync_playwright() as p:
        browser=p.chromium.executable_path
if os.environ.get('GITHUB_ENV'):
    with open(os.environ['GITHUB_ENV'],'a') as env:
        env.write('CHROMIUM_PATH='+browser+'\n')
print('Browser executable:',browser)
