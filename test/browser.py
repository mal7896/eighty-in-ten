# Shared setup for the browser tests (test/e2e*.py): where the built page is and how to start Chrome.
# Build first (python3 build.py), which writes dist/preview.html, the page these tests open.
import os, pathlib, tempfile

# the built page, as a file:// address
PAGE = (pathlib.Path(__file__).resolve().parent.parent / 'dist' / 'preview.html').as_uri()
# the Chrome to drive; set CHROME to use another Chrome or Chromium
CHROME = os.environ.get('CHROME', '/usr/bin/google-chrome')
# where screenshots go: set SHOTS to a folder to keep them, otherwise a temporary folder
SHOTS = os.environ.get('SHOTS') or tempfile.mkdtemp(prefix='eit-shots-')


async def launch(playwright):
    """Starts Chrome for a test."""
    return await playwright.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
