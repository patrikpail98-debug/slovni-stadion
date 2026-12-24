/* Vyhodnocení kola: stejná slova se ruší, písmena posouvají po 20 polích, 21. je gól. */
(function (root) {
  'use strict';
  const GOAL = 21;

  // lists[i] = [{ w, ok }], letters[i] = zásobník hráče
  function score(lists, letters) {
    const valid = lists.map((l) => new Set(l.filter((x) => x.ok).map((x) => x.w)));
    const words = lists.map((l, i) => l.map((x) => ({ ...x, shared: x.ok && valid[1 - i].has(x.w) })));
    const counted = words.map((l) => l.filter((x) => x.ok && !x.shared).map((x) => x.w));
    const steps = counted.map((l) => l.join('').length);
    const longest = counted.map((l) => Math.max(0, ...l.map((w) => w.length)));
    const allUsed = counted.map((l, i) => {
      // každá dlaždice aspoň jednou: stejná písmena musí pokrýt jedno slovo
      const need = {}, got = {};
      for (const c of letters[i]) need[c] = (need[c] || 0) + 1;
      for (const w of l) {
        const n = {};
        for (const c of w) n[c] = (n[c] || 0) + 1;
        for (const c in n) got[c] = Math.max(got[c] || 0, n[c]);
      }
      return Object.keys(need).every((c) => (got[c] || 0) >= need[c]);
    });
    let goal = -1;
    if (steps[0] !== steps[1] && Math.max(...steps) >= GOAL) goal = steps[0] > steps[1] ? 0 : 1;
    return {
      words, steps, goal,
      yellow: [0, 1].map((i) => longest[i] < longest[1 - i]),
      red: [0, 1].map((i) => allUsed[1 - i]),
    };
  }

  const api = { GOAL, score };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Rules = api;
})(this);
