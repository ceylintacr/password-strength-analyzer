// Sonuçları sayfaya yazar. Kullanıcının yazdığı metin her zaman textContent ile eklenir, innerHTML
// ile değil: böylece şifre kutusuna yazılan bir <script> çalışamaz (XSS).

const $ = id => document.getElementById(id);
const input = $('password');
const EXAMPLES = ['Bilgisayar2025', 'P@ssw0rd', 'qwerty123'];

const saved = key => { try { return localStorage.getItem(key); } catch { return null; } };
const save = (key, value) => { try { localStorage.setItem(key, value); } catch { /* gizli sekme */ } };

let language = saved('language') || (navigator.language.startsWith('tr') ? 'tr' : 'en');
if (!TEXTS[language]) language = 'en';
let isExample = false;
const t = () => TEXTS[language];

function el(tag, className, ...children) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.append(...children);
  return node;
}

function formatDuration(seconds) {
  if (seconds < 1) return t().instant;
  const units = [['year', 31536000], ['month', 2592000], ['day', 86400], ['hour', 3600], ['minute', 60], ['second', 1]];
  const [unit, size] = units.find(([, length]) => seconds >= length);
  const count = Math.round(seconds / size);
  if (unit === 'year' && count >= 1e9) return t().eons;
  const shown = new Intl.NumberFormat(language, count >= 1e6 ? { notation: 'compact', compactDisplay: 'long' } : {}).format(count);
  return `${shown} ${t().units[unit][count === 1 ? 0 : 1]}`;
}

function formatTimes(times) {
  if (times > 1e15) return t().huge;
  const number = new Intl.NumberFormat(language, times >= 1e6 ? { notation: 'compact', compactDisplay: 'long', maximumFractionDigits: 0 } : { maximumFractionDigits: 0 }).format(times);
  return t().about(number);
}

const formatBits = bits => t().bits(bits.toLocaleString(language, { maximumFractionDigits: 0 }));

function setVisible(visible) {
  input.type = visible ? 'text' : 'password';
  $('toggle').textContent = visible ? t().hide : t().show;
}

function render() {
  const pw = input.value;
  $('results').hidden = !pw;
  $('empty').hidden = !!pw;
  $('copy').disabled = !pw;
  if (!pw) return;

  const result = analyzePassword(pw);
  const visible = input.type === 'text';

  $('parts').replaceChildren(...result.parts.map(part => {
    const text = pw.slice(part.start, part.end);
    return el('li', `part ${part.type}`,
      el('span', 'part-text', visible ? text : '•'.repeat(text.length)),
      el('span', 'part-name', t().parts[part.type]),
      el('span', 'part-bits', formatBits(part.bits)));
  }));

  $('rules').replaceChildren(...result.rules.map(rule => el('li', rule.ok ? 'ok' : 'missing', t().rules[rule.id])));
  for (const [id, bits] of [['naive', result.naiveBits], ['real', result.bits]]) {
    $(id).textContent = formatBits(bits);
    $(id + '-bar').style.width = Math.max(2, Math.min(100, bits)) + '%';
  }
  $('verdict').textContent = t().labels[result.score];
  $('verdict').dataset.score = $('real-bar').dataset.score = result.score;

  const lost = result.naiveBits - result.bits;
  $('gap').textContent = lost > 1 ? t().gap(formatTimes(2 ** lost)) : t().noGap;

  $('attacks').replaceChildren(...result.attacks.map(attack => {
    const [name, speed] = t().attacks[attack.id];
    return el('li', '', el('span', 'attack-name', name, el('small', '', speed)), el('strong', '', formatDuration(attack.seconds)));
  }));
  $('tips').replaceChildren(...result.tips.map(id => el('li', '', t().tips[id])));
}

function translate() {
  document.documentElement.lang = language;
  document.title = t().title;
  for (const node of document.querySelectorAll('[data-text]')) node.textContent = t()[node.dataset.text];
  input.placeholder = t().placeholder;
  $('theme').setAttribute('aria-label', t().theme);
  $('theme').title = t().theme;
  $('language').lang = language === 'tr' ? 'en' : 'tr';
  setVisible(input.type === 'text');
  render();
}

function showGenerated(value) {
  input.value = value;
  isExample = true;
  setVisible(true);
  render();
}

for (const example of EXAMPLES) {
  const button = el('button', 'chip mono', example);
  button.type = 'button';
  button.addEventListener('click', () => showGenerated(example));
  $('random').before(button);
}

// Örneğin üzerine kendi şifreni yazarken ekranda açık kalmasın
input.addEventListener('focus', () => {
  if (!isExample) return;
  isExample = false;
  input.value = '';
  setVisible(false);
  render();
});
input.addEventListener('input', render);
$('toggle').addEventListener('click', () => { setVisible(input.type === 'password'); render(); });
$('random').addEventListener('click', () => showGenerated(generatePassword(Number($('length').value))));
$('length').addEventListener('input', () => {
  $('length-value').textContent = $('length').value;
  showGenerated(generatePassword(Number($('length').value)));
});
$('copy').addEventListener('click', async () => {
  let message = t().copied;
  try { await navigator.clipboard.writeText(input.value); } catch { message = t().copyFailed; }
  $('copy').textContent = message;
  setTimeout(() => { $('copy').textContent = t().copy; }, 1500);
});
$('language').addEventListener('click', () => {
  language = language === 'tr' ? 'en' : 'tr';
  save('language', language);
  translate();
});
$('theme').addEventListener('click', () => {
  const dark = getComputedStyle(document.documentElement).colorScheme === 'dark';
  document.documentElement.dataset.theme = dark ? 'light' : 'dark';
  save('theme', document.documentElement.dataset.theme);
});

if (['light', 'dark'].includes(saved('theme'))) document.documentElement.dataset.theme = saved('theme');
translate();
showGenerated(EXAMPLES[0]);
