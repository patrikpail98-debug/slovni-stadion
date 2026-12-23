/* Český slovník ve formátu Hunspell: ověření slova a hledání nejdelšího. */
(function (root) {
  'use strict';
  const LOWER = /^[a-záčďéěíňóřšťúůýž]+$/;

  function parse(affText, dicText) {
    const sfx = [], pfx = [];
    let forbidden = null;
    for (const line of affText.split(/\r?\n/)) {
      const p = line.trim().split(/\s+/);
      if (p[0] === 'FORBIDDENWORD') forbidden = p[1];
      // Hlavička pravidla má 4 položky, samotné pravidlo aspoň 5.
      if ((p[0] !== 'SFX' && p[0] !== 'PFX') || p.length < 5) continue;
      const isSfx = p[0] === 'SFX';
      const [add, cont = ''] = (p[3] === '0' ? '' : p[3]).split('/');
      const cond = p[4] === '.' ? null : new RegExp(isSfx ? p[4] + '$' : '^' + p[4]);
      (isSfx ? sfx : pfx).push({ flag: p[1], strip: p[2] === '0' ? '' : p[2], add, cont, cond });
    }
    // Jen obecná slova: vlastní jména a zkratky mají velká písmena.
    const dic = new Map();
    for (const line of dicText.split(/\r?\n/)) {
      const [w, flags = ''] = line.trim().split(/\s/)[0].split('/');
      if (LOWER.test(w)) dic.set(w, (dic.get(w) || '') + flags);
    }
    const byAdd = (rules) => {
      const m = new Map();
      for (const r of rules) (m.get(r.add) || m.set(r.add, []).get(r.add)).push(r);
      return m;
    };
    return { dic, sfx, pfx, forbidden, sfxByAdd: byAdd(sfx), pfxByAdd: byAdd(pfx) };
  }

  const has = (d, stem, flag) => (d.dic.get(stem) || '').includes(flag);

  // Zpětné odtržení koncovky; need = příznak předpony, kterou je nutné také povolit.
  function viaSuffix(d, word, need) {
    for (let i = 0; i <= word.length; i++) {
      for (const r of d.sfxByAdd.get(word.slice(i)) || []) {
        const stem = word.slice(0, i) + r.strip;
        if (r.cond && !r.cond.test(stem)) continue;
        if (has(d, stem, r.flag) && (!need || has(d, stem, need))) return true;
        // druhá úroveň koncovek
        for (let j = 0; j <= stem.length; j++) {
          for (const q of d.sfxByAdd.get(stem.slice(j)) || []) {
            if (!q.cont.includes(r.flag)) continue;
            const base = stem.slice(0, j) + q.strip;
            if (q.cond && !q.cond.test(base)) continue;
            if (has(d, base, q.flag) && (!need || has(d, base, need))) return true;
          }
        }
      }
    }
    return false;
  }

  function isWord(d, word) {
    if (!LOWER.test(word)) return false;
    if (d.dic.has(word)) return !(d.forbidden && d.dic.get(word).includes(d.forbidden));
    if (viaSuffix(d, word, null)) return true;
    for (let i = 0; i <= word.length; i++) {
      for (const r of d.pfxByAdd.get(word.slice(0, i)) || []) {
        const stem = r.strip + word.slice(i);
        if (r.cond && !r.cond.test(stem)) continue;
        if (has(d, stem, r.flag) || viaSuffix(d, stem, r.flag)) return true;
      }
    }
    return false;
  }

  function fits(word, letters) {
    const left = letters.slice();
    for (const c of word) {
      const i = left.indexOf(c);
      if (i < 0) return false;
      left.splice(i, 1);
    }
    return true;
  }

  // Po částech, aby se stránka nezasekla.
  function longest(d, letters, done) {
    const entries = Array.from(d.dic);
    const rules = new Map();
    for (const r of d.sfx) (rules.get(r.flag) || rules.set(r.flag, []).get(r.flag)).push(r);
    let best = '', i = 0;
    const consider = (w) => {
      if (w.length > best.length && w.length <= letters.length && fits(w, letters)) best = w;
    };
    // Zprávy, na rozdíl od časovačů, prohlížeč na pozadí nezpomaluje.
    const channel = new MessageChannel();
    channel.port1.onmessage = chunk;
    function chunk() {
      for (const end = Math.min(i + 4000, entries.length); i < end; i++) {
        const [stem, flags] = entries[i];
        if (d.forbidden && flags.includes(d.forbidden)) continue;
        consider(stem);
        for (const f of flags) {
          for (const r of rules.get(f) || []) {
            if (!stem.endsWith(r.strip) || (r.cond && !r.cond.test(stem))) continue;
            consider(stem.slice(0, stem.length - r.strip.length) + r.add);
          }
        }
      }
      if (i < entries.length) channel.port2.postMessage(0);
      else { channel.port1.close(); done(best); }
    }
    chunk();
  }

  // 11 písmen: dvě skutečná slova + doplnění, aby se vždy dalo něco složit.
  function drawLetters(d, count = 11, random = Math.random) {
    const pool = Array.from(d.dic.keys()).filter((w) => w.length >= 4 && w.length <= 5);
    const pick = (a) => a[Math.floor(random() * a.length)];
    const letters = [...pick(pool), ...pick(pool)];
    const vowels = [...'aaaeeeiioooouuíáé'], cons = [...'nnssttrrllvvkkppmmddzbjhcčšřž'];
    while (letters.length < count) {
      const v = letters.filter((c) => 'aeiouyáéíóúůýě'.includes(c)).length;
      letters.push(pick(v < 5 ? vowels : cons));
    }
    for (let i = letters.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [letters[i], letters[j]] = [letters[j], letters[i]];
    }
    return letters;
  }

  const api = { parse, isWord, fits, longest, drawLetters };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Words = api;
})(this);
