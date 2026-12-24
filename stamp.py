"""Run before each commit that changes the CSS or JS: python stamp.py
Puts a content hash in their URLs, so a browser never pairs a new page with old cached files."""
import hashlib, re
page = open('index.html', encoding='utf-8').read()
for f in ('assets/style.css', 'assets/app.js'):
    data = open(f, 'rb').read().replace(b'\r\n', b'\n')
    page, n = re.subn(re.escape(f) + r'(\?v=\w+)?"', f'{f}?v={hashlib.sha256(data).hexdigest()[:8]}"', page)
    assert n == 1, f
open('index.html', 'w', encoding='utf-8', newline='\n').write(page)
