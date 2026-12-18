"""Shift tutorial chapters and sample steps: python3 scripts/renumber.py <root> <from> <by>.
Every chapter numbered >= from moves up by `by`: titles, headings, `yarn step:N`, `Sample: step N`,
`steps/NN-name` links and "chapter N" references. Run once per new chapter, before writing it."""
import os, re, sys
root, start, by = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
steps = {}  # old dir name -> new dir name, from the samples repo
samples = os.path.expanduser('~/git/intelligence-samples/support-desk/steps')
for d in os.listdir(samples):
    m = re.match(r'^(\d\d)-(.+)$', d)
    if m and int(m.group(1)) >= start + by: steps[m.group(2)] = int(m.group(1))
def shift(n): return n + by if n >= start else n
for dirpath, _, files in os.walk(root):
    for f in files:
        if not f.endswith(('.md', '.mdx')): continue
        p = os.path.join(dirpath, f); s = open(p).read(); t = s
        t = re.sub(r'^(title: |# )(\d+)\.', lambda m: f"{m.group(1)}{shift(int(m.group(2)))}.", t, flags=re.M)
        t = re.sub(r'yarn step:(\d+)', lambda m: f"yarn step:{shift(int(m.group(1))):0{len(m.group(1))}d}", t)
        t = re.sub(r'Sample: step (\d+)\]', lambda m: f"Sample: step {shift(int(m.group(1))):0{len(m.group(1))}d}]", t)
        t = re.sub(r'steps/(\d\d)-([a-z0-9-]+)', lambda m: f"steps/{shift(int(m.group(1))):02d}-{m.group(2)}" if m.group(2) in steps else m.group(0), t)
        t = re.sub(r'\b([Cc]hapters?) (\d+)\b', lambda m: f"{m.group(1)} {shift(int(m.group(2)))}", t)
        t = re.sub(r'\[(\d+)\. ', lambda m: f"[{shift(int(m.group(1)))}. ", t)
        t = re.sub(r'\bsteps (\d+)–(\d+)\b', lambda m: f"steps {shift(int(m.group(1)))}–{shift(int(m.group(2)))}", t)
        if t != s: open(p, 'w').write(t); print('updated', p)
