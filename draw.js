// Алгоритм жеребьёвки «Тайного Санты».
// Работает и в браузере, и в Node.js (для тестов).
(function (root) {
  'use strict';

  function shuffle(arr, rand) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  /**
   * @param {string[]} names       участники
   * @param {Array<[string,string]>} exclusions  пары, которые не дарят друг другу (в обе стороны)
   * @param {{noMutual?: boolean, rand?: () => number}} opts
   * @returns {Object<string,string>|null} даритель -> получатель, или null если решения нет
   */
  function draw(names, exclusions = [], opts = {}) {
    const rand = opts.rand || Math.random;
    const noMutual = !!opts.noMutual && names.length > 2;
    if (names.length < 2) return null;
    if (new Set(names).size !== names.length) throw new Error('Имена участников должны быть уникальными');

    const banned = new Map(names.map(n => [n, new Set([n])]));
    for (const [a, b] of exclusions) {
      if (banned.has(a) && banned.has(b)) { banned.get(a).add(b); banned.get(b).add(a); }
    }

    // Сначала обрабатываем самых «ограниченных» дарителей — так перебор быстрее.
    const givers = shuffle(names, rand).sort((a, b) => banned.get(b).size - banned.get(a).size);
    const result = {};
    const taken = new Set();
    let steps = 0;

    function solve(i) {
      if (++steps > 200000) return false;
      if (i === givers.length) return true;
      const g = givers[i];
      for (const r of shuffle(names, rand)) {
        if (taken.has(r) || banned.get(g).has(r)) continue;
        if (noMutual && result[r] === g) continue;
        result[g] = r; taken.add(r);
        if (solve(i + 1)) return true;
        delete result[g]; taken.delete(r);
      }
      return false;
    }

    return solve(0) ? result : null;
  }

  const api = { draw, shuffle };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SecretSanta = api;
})(this);
