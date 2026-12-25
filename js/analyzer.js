// Analiz motoru: karakter havuzu, zayıf parçalar ve kırılma süresi.
// Ağ isteği yapmaz ve sayfaya dokunmaz. Metinler texts.js içindedir.

// Bilinen "leetspeak" dönüşümleri: P@ssw0rd -> password
const LEET = { '@': 'a', '4': 'a', '3': 'e', '1': 'i', '!': 'i', '0': 'o', '$': 's', '5': 's', '7': 't', '+': 't' };
const PLAIN_LETTERS = { 'ç': 'c', 'ğ': 'g', 'ı': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u' };

const SEQUENCES = ['abcdefghijklmnopqrstuvwxyz', '01234567890', 'qwertyuiop', 'qwertyuıopğü', 'asdfghjkl', 'asdfghjklşi', 'zxcvbnm', 'zxcvbnmöç'];
const ALL_SEQUENCES = SEQUENCES.concat(SEQUENCES.map(s => [...s].reverse().join('')));

// Kelime -> bit. Sızıntı listesinde sıra ne kadar öndeyse kelime o kadar çabuk bulunur.
const WORD_BITS = new Map(EVERYDAY_WORDS.map(word => [word, Math.log2(10000)]));
COMMON_PASSWORDS.forEach((word, i) => WORD_BITS.set(word, Math.log2(i + 2)));
const LONGEST_WORD = Math.max(...[...WORD_BITS.keys()].map(word => word.length));

// Saniyedeki tahmin sayıları
const ATTACKS = [
  { id: 'online', rate: 10 },
  { id: 'slowHash', rate: 1e4 },
  { id: 'fastHash', rate: 1e10 },
];

function charPool(pw) {
  const has = {
    lower: /[a-zçğıöşü]/.test(pw),
    upper: /[A-ZÇĞİÖŞÜ]/.test(pw),
    digit: /[0-9]/.test(pw),
    symbol: /[^a-zA-Z0-9çğıöşüÇĞİÖŞÜ]/.test(pw),
  };
  const pool = (has.lower ? 26 : 0) + (has.upper ? 26 : 0) + (has.digit ? 10 : 0) + (has.symbol ? 33 : 0);
  return { pool, has };
}

// Uzunluğu koruyarak küçültür ("İ" iki karaktere dönüşmesin)
function toLowerChars(pw) {
  return pw.split('').map(c => {
    if (c === 'İ') return 'i';
    const lower = c.toLowerCase();
    return lower.length === 1 ? lower : c;
  });
}

// Saldırganın tek tek harf denemeden bulabileceği bütün parçalar ve bulmanın kaç bit ettiği
function findPatterns(pw, perChar) {
  const n = pw.length;
  const lower = toLowerChars(pw);
  const lowerText = lower.join('');
  const plain = lower.map(c => PLAIN_LETTERS[c] || c).join('');
  const leet = [...Array(n).keys()].map(i => LEET[plain[i]] || plain[i]).join('');
  const found = [];

  // Kelimeler. Üç harfli parçalar tesadüfen de eşleşir, bu yüzden en az dört harf aranır.
  for (let start = 0; start < n; start++) {
    for (let end = start + 4; end <= Math.min(n, start + LONGEST_WORD); end++) {
      const direct = WORD_BITS.get(plain.slice(start, end));
      const bits = direct ?? WORD_BITS.get(leet.slice(start, end));
      if (bits === undefined) continue;
      const isLeet = direct === undefined;
      const hasUpper = pw.slice(start, end) !== lowerText.slice(start, end);
      found.push({ type: 'word', start, end, bits: bits + (isLeet ? 1 : 0) + (hasUpper ? 1 : 0), leet: isLeet });
    }
  }

  // Klavye ve alfabe sıraları: başlangıç karakteri, yön ve uzunluk tahmin edilir
  for (let start = 0; start < n;) {
    let end = start + 1;
    while (end < n && ALL_SEQUENCES.some(s => s.includes(lowerText.slice(start, end + 1)))) end++;
    if (end - start >= 3) {
      found.push({ type: 'sequence', start, end, bits: Math.log2(26 * 2) + Math.log2(end - start) });
      start = end;
    } else {
      start++;
    }
  }

  // Tekrarlar: ilk parça tahmin edilir, sonra kaç kez yazıldığı
  for (const match of lowerText.matchAll(/(.+?)\1+/g)) {
    const [whole, unit] = match;
    if (whole.length < 3) continue;
    const unitBits = cheapestSplit(findPatterns(unit, perChar), unit.length, perChar).bits;
    found.push({ type: 'repeat', start: match.index, end: match.index + whole.length, bits: unitBits + Math.log2(whole.length / unit.length) });
  }

  // Tarihler ve yıllar
  const dates = /(0[1-9]|[12]\d|3[01])([./-]?)(0[1-9]|1[0-2])\2(19|20)\d\d/g;
  for (const match of pw.matchAll(dates))
    found.push({ type: 'date', start: match.index, end: match.index + match[0].length, bits: Math.log2(366 * 130) + (match[2] ? 2 : 0) });
  for (const match of pw.matchAll(/(19|20)\d\d/g))
    found.push({ type: 'date', start: match.index, end: match.index + 4, bits: Math.log2(130) });

  return found;
}

// Şifreyi saldırgan için en ucuz olacak şekilde parçalara böler.
// best[i], ilk i karakteri bulmanın en az kaç bit ettiğini tutar.
function cheapestSplit(patterns, n, perChar) {
  const best = [{ bits: 0 }];
  for (let i = 1; i <= n; i++) {
    best[i] = { bits: best[i - 1].bits + perChar, pattern: null };
    for (const p of patterns)
      if (p.end === i && best[p.start].bits + p.bits < best[i].bits) best[i] = { bits: best[p.start].bits + p.bits, pattern: p };
  }
  const chosen = [];
  for (let i = n; i > 0; i = best[i].pattern ? best[i].pattern.start : i - 1)
    if (best[i].pattern) chosen.unshift(best[i].pattern);
  return { bits: best[n].bits, chosen };
}

const scoreFromBits = bits => [25, 40, 60, 80].filter(limit => bits >= limit).length;

function analyzePassword(pw) {
  const n = pw.length;
  const { pool, has } = charPool(pw);
  const perChar = Math.log2(pool);
  const { bits, chosen } = cheapestSplit(findPatterns(pw, perChar), n, perChar);
  const score = scoreFromBits(bits);

  // Parçalar: bulunan desenler ve aralarında kalan, harf harf denenmesi gereken yerler
  const parts = [];
  let position = 0;
  const addRandom = end => {
    if (end > position) parts.push({ type: 'random', start: position, end, bits: (end - position) * perChar });
  };
  for (const p of chosen) {
    addRandom(p.start);
    parts.push(p);
    position = p.end;
  }
  addRandom(n);

  const types = new Set(chosen.map(p => p.type));
  const tips = [];
  if (types.has('word')) tips.push('word');
  if (chosen.some(p => p.leet)) tips.push('leet');
  if (types.has('sequence')) tips.push('sequence');
  if (types.has('repeat')) tips.push('repeat');
  if (types.has('date')) tips.push('date');
  if (parts.some(p => p.type === 'random' && /[a-zçğıöşü]{6}/i.test(pw.slice(p.start, p.end)))) tips.push('unknownWord');
  if (n < 12) tips.push('short');
  tips.push(score < 3 ? 'phrase' : 'manager');

  return {
    pool,
    naiveBits: n * perChar, // uzunluk × log2(havuz)
    bits,
    score,
    parts,
    // Saldırgan ortalama olarak ihtimallerin yarısını dener
    attacks: ATTACKS.map(a => ({ id: a.id, seconds: 2 ** bits / 2 / a.rate })),
    rules: [
      { id: 'length', ok: n >= 8 },
      { id: 'lower', ok: has.lower },
      { id: 'upper', ok: has.upper },
      { id: 'digit', ok: has.digit },
      { id: 'symbol', ok: has.symbol },
    ],
    tips,
  };
}
