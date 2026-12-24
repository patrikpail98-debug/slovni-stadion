/* Seznam podstatných jmen (1. pád) a práce s písmeny. */
(function (root) {
  'use strict';

  // Každý řádek: kolik písmen (a = 0, b = 1, …) má společných s předchozím + zbytek.
  function parse(text) {
    const set = new Set();
    let prev = '';
    for (const line of text.split(/\r?\n/)) {
      if (!line) continue;
      prev = prev.slice(0, line.charCodeAt(0) - 97) + line.slice(1);
      set.add(prev);
    }
    return set;
  }

  const isWord = (dict, word) => dict.has(word);

  function fits(word, letters) {
    const left = letters.slice();
    for (const c of word) {
      const i = left.indexOf(c);
      if (i < 0) return false;
      left.splice(i, 1);
    }
    return true;
  }

  function longest(dict, letters) {
    let best = '';
    for (const w of dict) {
      if (w.length > best.length && w.length <= letters.length && fits(w, letters)) best = w;
    }
    return best;
  }

  // Dvě skutečná slova + doplnění, aby se vždy dalo něco složit.
  function drawLetters(dict, count = 11, random = Math.random) {
    const pool = Array.from(dict).filter((w) => w.length >= 4 && w.length <= 5);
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
