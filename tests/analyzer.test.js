const { test } = require('node:test');
const assert = require('node:assert');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');

// Sayfadaki betikler modül değil, bu yüzden aynı sırayla tek bir ortamda çalıştırılır.
const source = ['common', 'analyzer', 'generator', 'texts']
  .map(name => readFileSync(join(__dirname, '..', 'js', name + '.js'), 'utf8')).join('\n');
const { analyzePassword, generatePassword, TEXTS } = vm.runInNewContext(
  source + '\n({ analyzePassword, generatePassword, TEXTS })', { crypto });

const parts = pw => analyzePassword(pw).parts.map(p => `${p.type}:${pw.slice(p.start, p.end)}`).join(' ');

test('şifreyi saldırganın göreceği parçalara ayırır', () => {
  assert.equal(parts('Bilgisayar2025'), 'word:Bilgisayar date:2025');
  assert.equal(parts('P@ssw0rd'), 'word:P@ssw0rd');
  assert.equal(parts('şifre'), 'word:şifre');
  assert.equal(parts('asdfghjklşi'), 'sequence:asdfghjklşi');
  assert.equal(parts('mavikedibahce'), 'word:mavi word:kedi word:bahce');
  assert.equal(parts('xkq15.06.2003'), 'random:xkq date:15.06.2003');
  assert.equal(parts('15062003'), 'date:15062003');
  assert.equal(parts('99992003'), 'repeat:9999 date:2003');
});

test('tekrarlanan bilinen bir kelime güçlü sayılmaz', () => {
  assert.ok(analyzePassword('passwordpassword').bits < 8);
  assert.ok(analyzePassword('aaaaaaaaaaaaaaaaaaaa').bits < 12);
});

test('parçalar şifreyi eksiksiz kaplar ve bitleri toplamı verir', () => {
  for (const pw of ['a', ' ', 'qwerty2024!!', 'İstanbul34', '😀😀😀😀', 'x'.repeat(128), 'P@ssw0rd-15.06.2003-qwerty']) {
    const result = analyzePassword(pw);
    assert.equal(result.parts.map(p => pw.slice(p.start, p.end)).join(''), pw);
    const sum = result.parts.reduce((total, p) => total + p.bits, 0);
    assert.ok(Math.abs(sum - result.bits) < 1e-9);
    assert.ok(result.bits <= result.naiveBits + 1e-9 && Number.isFinite(result.bits));
  }
});

test('en uzun şifre de çabuk incelenir', () => {
  const start = performance.now();
  for (const pw of ['ab'.repeat(64), 'password'.repeat(16), generatePassword(128)]) analyzePassword(pw);
  assert.ok(performance.now() - start < 1000);
});

test('üretilen şifre istenen uzunlukta, her türden karakterli ve güçlü', () => {
  for (let length = 8; length <= 32; length++) {
    const pw = generatePassword(length);
    assert.equal(pw.length, length);
    assert.ok([/[a-z]/, /[A-Z]/, /[0-9]/, /[^a-zA-Z0-9]/].every(kind => kind.test(pw)));
    if (length >= 20) assert.ok(analyzePassword(pw).score >= 3);
  }
});

test('iki dilde de aynı metinler var', () => {
  const keys = (o, path = '') => Object.entries(o).flatMap(([k, v]) =>
    v && typeof v === 'object' ? keys(v, path + k + '.') : path + k);
  assert.deepEqual(keys(TEXTS.tr), keys(TEXTS.en));
});
