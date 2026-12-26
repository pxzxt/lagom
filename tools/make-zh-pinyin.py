# Builds data/zh_pinyin.tsv: the pinyin (with tone marks) of every Chinese word in content/zh.
# usage: python3 tools/make-zh-pinyin.py   (needs: pip install pypinyin)
import re, pathlib
from pypinyin import pinyin, Style
root = pathlib.Path(__file__).resolve().parent.parent
dlg = root / 'content/zh/dialogues.txt'
text = (root / 'content/zh/words.txt').read_text() + '\n' + (root / 'content/zh/stories.txt').read_text() + '\n' + (dlg.read_text() if dlg.exists() else '')
tokens = set(re.findall(r'[\u3400-\u9fff]+', re.sub(r'\{[^}]*\}', ' ', text)))
rows = []
for t in sorted(tokens):
    syl = [s[0] for s in pinyin(t, style=Style.TONE)]
    rows.append(f"{t}\t{''.join(syl)}")
fix = {}
for l in (root / 'content/zh/pinyin.txt').read_text().splitlines():
    if '=' in l and not l.startswith('#'):
        a, b = l.split('=', 1); fix[a.strip()] = b.strip()
py = lambda w: fix.get(w) or ''.join(s[0] for s in pinyin(w, style=Style.TONE))
# story titles are shown without spaces: give them the pinyin of their words, separated by spaces
for line in ((root / 'content/zh/stories.txt').read_text() + '\n' + (dlg.read_text() if dlg.exists() else '')).splitlines():
    if line.startswith('@story') or line.startswith('@dialogue'):
        title = line.split('|')[1].strip()
        words = re.findall(r'[\u3400-\u9fff]+', title)
        if len(words) > 1 or re.sub(r'\s+', '', title) not in words:
            rows.append(re.sub(r'\s+', '', title) + '\t' + ' '.join(py(w) for w in words))
(root / 'data/zh_pinyin.tsv').write_text('\n'.join(rows) + '\n')
print(f'{len(rows)} words')
