const test = require('node:test');
const assert = require('node:assert');
const { draw } = require('../draw.js');

function check(names, res) {
  assert.ok(res);
  assert.deepStrictEqual(Object.keys(res).sort(), names.slice().sort());
  assert.deepStrictEqual(Object.values(res).sort(), names.slice().sort());
  for (const n of names) assert.notStrictEqual(res[n], n);
}

test('никто не дарит сам себе, у всех ровно один получатель', () => {
  const names = ['Аня', 'Боря', 'Вика', 'Гена', 'Даша', 'Егор'];
  for (let i = 0; i < 500; i++) check(names, draw(names));
});

test('исключения соблюдаются в обе стороны', () => {
  const names = ['Аня', 'Боря', 'Вика', 'Гена'];
  const ex = [['Аня', 'Боря'], ['Вика', 'Гена']];
  for (let i = 0; i < 200; i++) {
    const r = draw(names, ex);
    check(names, r);
    assert.notStrictEqual(r['Аня'], 'Боря');
    assert.notStrictEqual(r['Боря'], 'Аня');
    assert.notStrictEqual(r['Вика'], 'Гена');
    assert.notStrictEqual(r['Гена'], 'Вика');
  }
});

test('без взаимных пар', () => {
  const names = ['A', 'B', 'C', 'D', 'E'];
  for (let i = 0; i < 300; i++) {
    const r = draw(names, [], { noMutual: true });
    check(names, r);
    for (const n of names) assert.notStrictEqual(r[r[n]], n);
  }
});

test('невозможная жеребьёвка возвращает null', () => {
  assert.strictEqual(draw(['A']), null);
  assert.strictEqual(draw(['A', 'B'], [['A', 'B']]), null);
  assert.strictEqual(draw(['A', 'B', 'C'], [['A', 'B'], ['A', 'C']]), null);
});

test('повторяющиеся имена — ошибка', () => {
  assert.throws(() => draw(['A', 'A', 'B']));
});
