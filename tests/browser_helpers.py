"""Poll read-only browser state without requiring unsafe-eval in the app CSP."""
import time
def wait_for_js(page,expression,timeout=20):
    end=time.monotonic()+timeout
    while time.monotonic()<end:
        if page.evaluate(expression):return
        page.wait_for_timeout(50)
    raise AssertionError('Browser state did not become ready: '+expression)
