# Výtah z UniMorph ces.xz (MorfFlex CZ): podstatná jména v 1. pádě, 3-11 písmen.
# Formát: každý řádek = počet písmen společných s předchozím slovem (znak a-l) + zbytek.
import lzma, re, sys
ok = re.compile('[a-záčďéěíňóřšťúůýž]{3,11}')
words = set()
with lzma.open(sys.argv[1], 'rt', encoding='utf-8') as f:
    for line in f:
        p = line.rstrip('\n').split('\t')
        if len(p) >= 3 and p[2] in ('N;NOM;SG', 'N;NOM;PL') and ok.fullmatch(p[1]):
            words.add(p[1])
words = sorted(words)
prev, out = '', []
for w in words:
    n = 0
    while n < min(len(w), len(prev)) and w[n] == prev[n]:
        n += 1
    out.append(chr(97 + n) + w[n:])
    prev = w
with open(sys.argv[2], 'w', encoding='utf-8', newline='\n') as f:
    f.write('\n'.join(out) + '\n')
print(len(words), 'slov')
for w in 'pes psi psa hrad hrady žena ženy okno nula ovoce lanoví vlna dělat dělal velký rychle pět kost koně kůň lidé člověk brno praha petr víno vína cval dům domy'.split():
    print(w, int(w in set(words)), end='; ')
