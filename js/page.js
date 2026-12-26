// Interaksi halaman biasa: lightbox, pembanding, daftar Kaiju, dan permainan kartu kecil.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

// Screenshot diperbesar. Tanpa JS, tautannya tetap membuka gambar.
const box = $('#box');
$$('.shot').forEach(a => a.addEventListener('click', e => {
  if (e.ctrlKey || e.metaKey) return;
  e.preventDefault();
  const alt = $('img', a).alt;
  $('img', box).src = a.href; $('img', box).alt = alt; $('p', box).textContent = alt;
  box.showModal();
}));
box?.addEventListener('click', e => e.target === box && box.close());

const cmp = $('.compare');
if (cmp) $('input', cmp).addEventListener('input', e => cmp.style.setProperty('--p', e.target.value + '%'));

if ($('#roster')) $('#roster').innerHTML = 'Kerocon Ravager Toxicus Voltar Titanus Necrox Colossor Dreadwing Abyssal Ignaroth Frostmaw Oblivion Behemoth Apocalypse The_Alpha'.split(' ')
  .map(n => `<li><img loading="lazy" src="img/m-${n.toLowerCase()}.webp" width="256" height="256" alt="">${n.replace('_', ' ')}</li>`).join('');

// Tebak Kartu mini
const cards = $$('.card'), deal = $('#deal'), msg = $('#msg'), KING = cards[1];
const wait = ms => new Promise(r => setTimeout(r, ms));
let slots = [-1, 0, 1], streak = 0;
const place = () => cards.forEach((c, i) => c.style.setProperty('--s', slots[i]));
place();

deal?.addEventListener('click', async () => {
  deal.disabled = true;
  cards.forEach(c => { c.classList.remove('win'); c.classList.add('up'); c.style.setProperty('--t', '.45s'); });
  msg.textContent = 'Ingat Raja Sekop.';
  await wait(1300);
  cards.forEach(c => c.classList.remove('up'));
  msg.textContent = 'Ikuti kocokannya.';
  await wait(600);
  const ms = Math.max(170, 430 - streak * 45);
  for (let n = 0; n < 5 + Math.min(streak, 6); n++) {
    const a = Math.floor(Math.random() * 3), b = (a + 1 + Math.floor(Math.random() * 2)) % 3;
    [slots[a], slots[b]] = [slots[b], slots[a]];
    cards.forEach((c, i) => { c.style.setProperty('--t', ms + 'ms'); c.style.setProperty('--z', i === a ? '90px' : i === b ? '-90px' : '0px'); });
    place();
    await wait(ms + 40);
  }
  cards.forEach(c => {
    c.style.setProperty('--z', '0px'); c.disabled = false;
    c.setAttribute('aria-label', 'Kartu ' + ['kiri', 'tengah', 'kanan'][slots[cards.indexOf(c)] + 1]);
  });
  msg.textContent = 'Yang mana Raja Sekop?';
});

cards.forEach(c => c.addEventListener('click', () => {
  const ok = c === KING;
  cards.forEach(x => { x.disabled = true; x.style.setProperty('--t', '.45s'); x.classList.add('up'); });
  KING.classList.add('win');
  streak = ok ? streak + 1 : 0;
  msg.textContent = ok ? `Benar! Beruntun: ${streak}. Berikutnya lebih cepat.` : 'Meleset. Raja Sekop ada di kartu yang menyala.';
  deal.textContent = ok ? 'Kocok lagi' : 'Coba lagi';
  deal.disabled = false;
  deal.focus({ preventScroll: true });
}));
