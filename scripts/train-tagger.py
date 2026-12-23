# Trains lib/tagger.json: finds skills that are not in our list, from the words around them.
#   pip install sklearn-crfsuite
#   python scripts/train-tagger.py <folder with train.json, dev.json of https://huggingface.co/datasets/jjzha/skillspan>
# SkillSpan (Zhang et al., 2022, CC BY 4.0): job ads whose skills were marked by people. test.json is never used here,
# it is for evaluate-tagger.mjs. The settings were chosen on dev.json, before the final training on both files.
import json, os, re, sys
import sklearn_crfsuite

here = os.path.dirname(os.path.abspath(__file__))
folder = sys.argv[1]
names = open(os.path.join(here, '../lib/skills.ts'), encoding='utf-8').read()
names = names[names.index('const FIELDS = {'):names.index('} as const')]
KNOWN = set()
for text in re.findall(r'`([^`]*)`', names):
    for entry in text.split('|'):
        name, _, others = re.sub(r'\s+', ' ', entry).strip().partition(': ')
        KNOWN |= {tuple(n.strip().lstrip('=').lower().split()) for n in [name, *others.split(',')] if n.strip()}


def shape(word):
    s = re.sub(r'\d', '9', re.sub(r'[a-z]', 'a', re.sub(r'[A-Z]', 'A', word)))
    return re.sub(r'(.)\1+', r'\1', s)[:5]


def known(low):
    """B and I marks for the names that our list knows."""
    marks = [''] * len(low)
    for i in range(len(low)):
        for size in (4, 3, 2, 1):
            if i + size <= len(low) and tuple(low[i:i + size]) in KNOWN:
                for j in range(i, i + size):
                    marks[j] = marks[j] or ('I' if j > i else 'B')
                break
    return marks


def features(words):
    """Must give the same as features() in lib/tagger.ts."""
    low = [w.lower() for w in words]
    marks = known(low)
    at = lambda i: low[i] if 0 <= i < len(low) else '<>'
    mark = lambda i: marks[i] if 0 <= i < len(low) else ''
    rows = []
    for i, w in enumerate(words):
        l = low[i]
        f = [f'w={l}', f's={shape(w)}', f'3={l[-3:]}', f'2={l[-2:]}', f'p={l[:3]}', f'-2={at(i - 2)}', f'-1={at(i - 1)}', f'+1={at(i + 1)}', f'+2={at(i + 2)}', f'b={at(i - 1)}|{l}', f'n={l}|{at(i + 1)}']
        if i:
            f += [f'-s={shape(words[i - 1])}', f'-3={low[i - 1][-3:]}']
        if i + 1 < len(words):
            f += [f'+s={shape(words[i + 1])}', f'+3={low[i + 1][-3:]}']
        if len(w) > 1 and re.search(r'[+#.]', w):
            f.append('sign')
        f += [f'{k}{m}' for k, m in (('k=', mark(i)), ('-k=', mark(i - 1)), ('+k=', mark(i + 1))) if m]
        rows.append(f)
    return rows


ads = [json.loads(line) for part in ('train', 'dev') for line in open(os.path.join(folder, f'{part}.json'), encoding='utf-8')]
model = sklearn_crfsuite.CRF(algorithm='lbfgs', c1=1.0, c2=0.05, max_iterations=150)
model.fit([features(a['tokens']) for a in ads], [a['tags_knowledge'] for a in ads])
weights = {}
for (feature, label), w in model.state_features_.items():
    if abs(w) > 0.05:
        weights.setdefault(feature, [0, 0, 0])['OBI'.index(label)] = round(w, 2)
steps = [[round(model.transition_features_.get((a, b), -9), 2) for b in 'OBI'] for a in 'OBI']
out = os.path.join(here, '../lib/tagger.json')
json.dump({'steps': steps, 'weights': weights}, open(out, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(ads), 'lines,', len(weights), 'features,', os.path.getsize(out) // 1024, 'KB')
