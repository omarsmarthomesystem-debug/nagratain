
{
const $ = s => document.querySelector(s), root = document.documentElement;

const SITE = JSON.parse($('#settings').textContent);
const en = root.lang === 'en';
const bakery = $('#bakery'), turn = $('#scratch button');
turn.addEventListener('click', () => {
  const inside = bakery.classList.toggle('inside');
  bakery.querySelector('.front').setAttribute('aria-hidden', inside);
  bakery.querySelector('.back').setAttribute('aria-hidden', !inside);
  turn.firstElementChild.textContent = inside ? (en ? "See the storefront" : 'شوفه من برّا') : (en ? "Look inside" : 'شوفه من جوّا');
});

const shop = $('#shop'), push = $('#pushText'), hint = $('#hint'), S = window.Street, ok = S && S.ok;
if (!ok) { root.classList.add('nogl'); hint.textContent = (en ? "3D is unavailable on this device. You can still explore the rest of the page." : 'جهازك ما يدعم الرسم الثلاثي، بس باقي الصفحة شغالة.'); $('#try').hidden = true; }
let clicks = 0, night = false;
function label() { push.textContent = clicks === 0 ? (en ? "Tap" : 'انقر') : clicks === 1 ? (en ? "Tap again" : 'كمان نقرة') : night ? (en ? "Daytime" : 'طلّع الشمس') : (en ? "Nighttime" : 'ليّل عليه'); }
function click() {
  if (!ok) return;
  if (clicks < 2) { clicks++; S.want(0, clicks); hint.textContent = clicks === 1 ? (en ? "Here’s the sketch. Tap again to build it." : 'هذا المخطط. نقرة كمان ويصير حقيقي.') : (en ? "Your shop and its website. Drag to turn them." : 'هذا محلك وجنبه موقعه. لفّه.'); }
  else { night = !night; S.night(night); root.classList.toggle('night', night); }
  label();
}
$('#try').addEventListener('submit', e => { e.preventDefault(); if (document.activeElement === shop) $('.push').focus({ preventScroll: true }); click(); });
shop.addEventListener('input', () => ok && S.sign(shop.value));
if (ok) {
  S.ontap = click;

  const paint = () => S.sign(shop.value); paint();
  document.fonts.load('700 80px Alexandria', shop.value).then(() => document.fonts.load('800 40px Zain', (en ? "Order" : 'اطلب'))).then(paint, paint);
  const stops = [...document.querySelectorAll('.stop')], after = $('#needs');
  const onScroll = () => {
    const y = scrollY, tops = stops.map(s => s.offsetTop); let p = 0;
    for (let i = 0; i < 2; i++) p += Math.min(1, Math.max(0, (y - tops[i]) / (tops[i + 1] - tops[i])));
    S.used = stops.map(s => (s.firstElementChild.offsetTop + s.firstElementChild.offsetHeight) / $('#street').clientHeight);
    S.scroll(p);
    if (p > .12 && clicks < 2) { clicks = 2; S.want(0, 2); label(); }
    if (p > .55) S.want(1, 2); if (p > 1.5) S.want(2, 2);
    S.active(after.getBoundingClientRect().top > 0);
  };
  addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll); document.fonts.ready.then(onScroll); onScroll();
}

document.querySelectorAll('[data-wa]').forEach(a => {
  (a.querySelector('span') || a).prepend($('footer .wa').cloneNode(true)); // the WhatsApp sign
  a.href = 'https://wa.me/' + SITE.whatsapp + '?text=' + encodeURIComponent(a.dataset.wa); a.target = '_blank'; a.rel = 'noopener';
});

const openDemo = (name, url) => { $('#demo iframe').title = name; $('#demo iframe').src = url; $('#demo').showModal(); };
$('#demo button').addEventListener('click', () => $('#demo').close());
$('#demo').addEventListener('close', () => { if (!$('#demo').open) $('#demo iframe').src = 'about:blank'; });
document.querySelector('[data-store]').addEventListener('click', () => openDemo((en ? "Muttaka" : 'متكأ'), '/samples/09-store/index.html'));
if (SITE.erp) document.querySelectorAll('[data-erp]').forEach(b => { b.hidden = false; b.addEventListener('click', () => openDemo((en ? "Business system demo" : 'نظام المنشأة'), SITE.erp)); });

if (SITE.pieces.length) {
  $('#work').hidden = false; document.querySelectorAll('[data-work]').forEach(e => e.hidden = false);
  SITE.pieces.forEach((p, i) => {
    const a = document.createElement('a'); a.className = 'piece' + (i % 3 ? '' : ' full'); a.href = p.dir + '/index.html';
    a.innerHTML = '<img class="desk" loading="lazy" width="1600" height="1000"><div class="cap"><h3></h3><p></p><u>' + (en ? 'Explore the Arabic demo' : 'افتح وجرّب') + '</u></div>';
    a.querySelector('img').src = p.dir + '/desktop.png'; a.querySelector('img').alt = (en ? "Preview of " : 'صورة من موقع ') + p.name;
    a.querySelector('h3').textContent = p.name; a.querySelector('p').textContent = p.about; $('#pieces').append(a);
    a.addEventListener('click', e => { e.preventDefault(); openDemo(p.name, a.href); });
  });
}
}
