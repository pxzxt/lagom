# Builds data/ru_stress.tsv: every Russian word form -> position of its stressed vowel.
# Source: OpenRussian dictionary by Badestrand (CC BY-SA 4.0), github.com/Badestrand/russian-dictionary
# usage: python tools/make-ru-stress.py <folder with nouns.csv adjectives.csv verbs.csv others.csv> data/ru_stress.tsv
import csv, sys, os
src, out = sys.argv[1], sys.argv[2]
VOW = set('аеёиоуыэюяАЕЁИОУЫЭЮЯ')
m = {}
def add(acc):
    for a in acc.replace(';', ',').split(','):
        a = a.strip().lower()
        if not a or ' ' in a or "'" not in a: continue
        i = a.index("'")
        bare = a.replace("'", '')
        if i == 0 or bare[i - 1] not in VOW: continue
        if sum(ch in VOW for ch in bare) < 2 or 'ё' in bare: continue
        m.setdefault(bare, i - 1)   # first = most common word in the dictionary
for f in ['others', 'nouns', 'verbs', 'adjectives']:
    with open(os.path.join(src, f + '.csv'), encoding='utf-8') as fh:
        r = csv.reader(fh, delimiter='\t')
        head = next(r)
        cols = [k for k, h in enumerate(head) if h not in ('bare', 'translations_en', 'translations_de', 'gender', 'partner', 'animate', 'indeclinable', 'sg_only', 'pl_only', 'aspect')]
        for row in r:
            for k in cols:
                if k < len(row): add(row[k])
with open(out, 'w', encoding='utf-8') as fh:
    for k in sorted(m): fh.write(f'{k}\t{m[k]}\n')
print(len(m), 'forms')
