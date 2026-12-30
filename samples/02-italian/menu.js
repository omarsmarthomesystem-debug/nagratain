const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

const DISHES = {
  pasta: [
    ['سباغيتي بومودورو', 'Spaghetti al pomodoro', 'طماطم الفجر وريحان. وبس.', 42],
    ['كاتشو إي بيبي', 'Cacio e pepe', 'جبن وفلفل أسود وموية السلق. ما فيه مكان نغش.', 48],
    ['فارفالي بالليمون', 'Farfalle al limone', 'زبدة وقشر ليمون. تطير بسرعة.', 46],
    ['رافيولي القرع', 'Ravioli di zucca', 'قرع مشوي داخل، ومريمية مقرمشة فوق.', 52],
    ['لازانيا البيت', 'Lasagne della casa', 'راغو بقري وسبع طبقات. عدّها لو تبغى.', 58],
  ],
  pizza: [
    ['مارغريتا', 'Margherita', 'طماطم وموزاريلا وريحان.', 39],
    ['ديافولا', 'Diavola', 'سلامي بقري حار. الموية على جنب.', 49],
    ['كواترو فورماجي', 'Quattro formaggi', 'أربعة أجبان. الخامس ما لقى مكان.', 54],
    ['أورتولانا', 'Ortolana', 'باذنجان وكوسة وفلفل مشوي.', 44],
  ],
  dolci: [
    ['تيراميسو', 'Tiramisù', 'إسبريسو وماسكربوني وكاكاو. بدون كحول.', 32],
    ['كانولي', 'Cannoli siciliani', 'حبتين بالريكوتا. الثانية مو للمشاركة.', 26],
    ['بانا كوتا', 'Panna cotta', 'فانيلا وتوت، بجيلاتين بقري حلال. تهتز ولا تطيح.', 28],
    ['جيلاتو فستق', 'Gelato al pistacchio', 'كورتين. لونه مو أخضر فاقع لأنه فستق صدق.', 24],
  ],
};
const all = Object.values(DISHES).flat(), qty = all.map(() => 0);

for (const id in DISHES) $('#' + id + ' .dishes').innerHTML = DISHES[id].map(d => {
  const i = all.indexOf(d);
  return `<li><div><h3>${d[0]}<i lang="it" dir="ltr">${d[1]}</i></h3><p>${d[2]}</p></div>
  <span class="price" aria-label="${d[3]} ريال">${d[3]}</span>
  <div class="qty zero" data-i="${i}"><button type="button" class="minus" aria-label="شيل ${d[0]}">−</button><span aria-live="polite">0</span><button type="button" class="plus" aria-label="أضف ${d[0]}">+</button></div></li>`;
}).join('');

// Arabic counted nouns: 1, 2, 3-10, 11+
const count = (n, one, two, few, many) => n === 1 ? one : n === 2 ? two : `${n} ${n < 11 ? few : many}`;
const plates = n => count(n, 'طبق واحد', 'طبقين', 'أطباق', 'طبق');

let stubOn = false;
function tally() {
  const n = qty.reduce((a, b) => a + b, 0), total = qty.reduce((a, q, i) => a + q * all[i][3], 0);
  $$('.qty').forEach(el => {
    const q = qty[el.dataset.i];
    el.classList.toggle('zero', !q);
    $('span', el).textContent = q;
  });
  $('#lines').innerHTML = qty.map((q, i) => q ? `<li><b>${q}×</b><span>${all[i][0]}</span><b>${q * all[i][3]}</b></li>` : '').join('');
  $('#empty').hidden = !!n; $('#clear').hidden = !n;
  $('#total').textContent = total + ' ريال';
  $('#stub-n').textContent = plates(n); $('#stub-t').textContent = total + ' ريال';
  $('#stub').hidden = !n || !stubOn;
}
document.addEventListener('click', e => {
  const b = e.target.closest('.qty button');
  if (!b) return;
  const i = b.parentNode.dataset.i;
  qty[i] = Math.max(0, qty[i] + (b.className === 'plus' ? 1 : -1));
  tally();
  if (!qty[i]) $('.plus', b.parentNode).focus({ preventScroll: true });
  window.pluck?.();
});
$('#clear').onclick = () => { qty.fill(0); tally(); $('#ticket').tabIndex = -1; $('#ticket').focus({ preventScroll: true }); };
// the running total belongs to the menu; past it the washing line shows the same thing
addEventListener('scroll', () => {
  const y = innerHeight * .7, v = $('#menu').getBoundingClientRect().top < y && $('#order').getBoundingClientRect().top > y;
  if (v !== stubOn) { stubOn = v; tally(); }
}, { passive: true });

function filter(f) {
  $$('.filters button').forEach(b => b.setAttribute('aria-pressed', b.dataset.f === f));
  $$('.g').forEach(g => g.hidden = f !== 'all' && g.id !== f);
  $('#shown').textContent = plates(f === 'all' ? all.length : DISHES[f].length);
}
$$('.filters button').forEach(b => b.onclick = () => {
  filter(b.dataset.f);
  const y = $('#menu').getBoundingClientRect().top;
  if (y < 0) scrollBy({ top: y, behavior: 'instant' });
});

// tiramisu: cocoa lid, then cream and coffee layers on two faces
const face = (a, b, c) => `<path fill="${c}" d="M40 ${90 + a} 180 ${150 + a} 390 ${80 + a}V${80 + b}L180 ${150 + b} 40 ${90 + b}Z"/>`;
$('#cake').innerHTML = `<g filter="url(#cut)"><g transform="translate(-9 9)">${face(0, 172, '#D42B15')}</g>${face(0, 44, '#FBF4E2')}${face(44, 78, '#17130F')}${face(78, 118, '#FBF4E2')}${face(118, 150, '#17130F')}${face(150, 172, '#FBF4E2')}
<path fill="#17130F" d="M40 90 250 24 390 80 180 154Z"/><path fill="none" stroke="#FFC914" stroke-width="5" d="M180 154V318"/></g>`;

// the family: tallest to shortest, the last one is a spoon
const FORK = 'M14 0C10 60 4 130 8 178 14 232 48 244 52 286L42 1200H98L88 286C92 244 126 232 132 178 136 130 130 60 126 0H119L113 176H92L87 0H80L75 176H65L60 0H53L48 176H27L21 0Z';
const SPOON = 'M70 0C24 0 8 62 12 118 16 180 50 206 54 240L44 1200H96L86 240C90 206 124 180 128 118 132 62 116 0 70 0Z';
const KIN = [[1, '#17130F'], [.9, '#FBF4E2'], [.72, '#86C9E8'], [.8, '#17130F'], [.6, '#FBF4E2'], [.68, '#86C9E8'], [.52, '#17130F'], [.46, '#FBF4E2']];
let guests = 5;
function family() {
  $('#n').textContent = guests;
  $('#less').disabled = guests === 1; $('#more').disabled = guests === 8;
  const seat = i => i === guests - 1 && guests > 1 ? [.5, KIN[i - 1][1] === '#FBF4E2' ? '#86C9E8' : '#FBF4E2', SPOON] : [...KIN[i], FORK];
  $('#family').innerHTML = Array.from({ length: guests }, (_, i) => {
    const [s, c, d] = seat(i);
    return `<svg viewBox="0 0 140 600" style="flex:${s} 1 0;margin-top:calc(${1 - s} * var(--drop));max-width:calc(${s} * var(--kin))"><g filter="url(#cut-fine)"><path transform="translate(-6 4)" fill="${c === '#17130F' ? '#86C9E8' : '#17130F'}" d="${d}"/><path fill="${c}" d="${d}"/></g></svg>`;
  }).join('');
}
$('#less').onclick = () => { guests = Math.max(1, guests - 1); family(); window.restring?.(); };
$('#more').onclick = () => { guests = Math.min(8, guests + 1); family(); window.restring?.(); };
$('#form').onsubmit = e => {
  e.preventDefault();
  const day = $('input[name=day]:checked').value;
  $('#done').textContent = `طاولة ${guests === 1 ? 'لشخص واحد' : guests === 2 ? 'لشخصين' : `لـ${guests} أشخاص`}، ${day}، ${$('#time').value}. هذي نسخة عرض، ما انرسل شي.`;
};

family(); filter('all'); tally();
