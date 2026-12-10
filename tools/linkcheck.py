"""Internal link check of the built site (_site): every href and src that points inside the site must reach a
file, and every #anchor on a page link must match an id on the target page. Also counts images without alt text
and citation markers rendered as [?] (a key missing from _data/references.yml).

Run from the repository root after a Jekyll build:  python3 -I tools/linkcheck.py [_site]
It prints the totals and the first 40 broken links or anchors. External links are not fetched.
"""
import os
import re
import sys
from html.parser import HTMLParser
from urllib.parse import urlsplit, unquote

ROOT = sys.argv[1] if len(sys.argv) > 1 else '_site'
BASE = '/silicon-photonics-lasers-tutorial'


class P(HTMLParser):
    def __init__(s):
        super().__init__(); s.ids = set(); s.links = []; s.noalt = 0

    def handle_starttag(s, tag, a):
        a = dict(a)
        for k in ('id', 'name'):
            if a.get(k): s.ids.add(a[k])
        for k in ('href', 'src'):
            v = a.get(k)
            if v and tag in ('a', 'img', 'script', 'link', 'source', 'iframe'): s.links.append((tag, v))
        if tag == 'img' and 'alt' not in a: s.noalt += 1


pages = {}
for d, _, fs in os.walk(ROOT):
    for f in fs:
        if f.endswith('.html'):
            p = os.path.normpath(os.path.join(d, f)); x = P(); x.feed(open(p, encoding='utf-8', errors='replace').read()); pages[p] = x


def resolve(src, url):
    u = urlsplit(url)
    if u.scheme or u.netloc: return None, None
    path = unquote(u.path)
    if path == '': return src, u.fragment
    if path.startswith('/'):
        if not path.startswith(BASE): return 'OUTSIDE', u.fragment
        tgt = os.path.join(ROOT, path[len(BASE):].lstrip('/'))
    else: tgt = os.path.join(os.path.dirname(src), path)
    tgt = os.path.normpath(tgt)
    if os.path.isdir(tgt): tgt = os.path.join(tgt, 'index.html')
    elif not os.path.exists(tgt) and os.path.exists(tgt + '.html'): tgt += '.html'
    return tgt, u.fragment


bad, badanch, n = [], [], 0
for src, x in pages.items():
    for tag, v in x.links:
        if v.startswith(('mailto:', 'javascript:', 'data:', 'tel:')) or '{{' in v: continue
        tgt, frag = resolve(src, v)
        if tgt is None: continue
        n += 1
        if tgt == 'OUTSIDE' or not os.path.exists(tgt): bad.append((src, v)); continue
        if frag and tag == 'a' and tgt.endswith('.html'):
            t = pages.get(os.path.normpath(tgt))
            if t and frag not in t.ids and not frag.startswith(('/', '!')) and '=' not in frag: badanch.append((src, v))
print('pages', len(pages), 'internal links', n, 'broken', len(bad), 'bad anchors', len(badanch), 'img no alt', sum(x.noalt for x in pages.values()))
for s, v in (bad + badanch)[:40]: print(' ', s.replace(ROOT, ''), '->', v)

# citation keys rendered as '?'
qs = []
for src in pages:
    t = open(src, encoding='utf-8', errors='replace').read()
    for m in re.finditer(r'class="cite[^"]*"[^>]*>\s*\[\?\]|\[\?\]', t): qs.append(src)
print('unknown citation markers:', len(qs), sorted(set(q.replace(ROOT, '') for q in qs))[:10])
