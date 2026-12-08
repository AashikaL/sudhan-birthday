import { CONFIG, PHOTOS } from './data.js';
import { initAudio, startMusic, stopMusic, isMusicOn, sparkle, pop, boom, getBeat } from './audio.js';
import { createWorld } from './world.js';
import { buildGames } from './games.js';
import { initLang, initTabs, buildQuiz, buildClaw, buildSecret, buildLetter, buildGallery, confettiBurst, PALETTE, T } from './ui.js';

gsap.registerPlugin(ScrollTrigger);
const $ = (s) => document.querySelector(s);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const params = new URLSearchParams(location.search);

const world = createWorld($('#world'), { photos: PHOTOS });
initLang();
initTabs();
buildQuiz();
buildClaw();
buildSecret();
buildLetter();
const gallery = buildGallery();
buildGames();

// ---------- light / dark theme ----------
const root = document.documentElement;
function setTheme(dark) {
  root.classList.toggle('dark', dark);
  localStorage.setItem('theme', dark ? 'dark' : 'light');
  document.querySelector('meta[name=theme-color]').content = dark ? '#160c26' : '#fbeef6';
  world.setTheme(dark);
}
setTheme(localStorage.getItem('theme') === 'dark');
$('#themeBtn').addEventListener('click', () => { pop(); setTheme(!root.classList.contains('dark')); });

// ---------- cupid lets the arrow fly, and it hits the heart ----------
world.onArrowRelease(() => pop());
world.onArrowHit(() => {
  sparkle();
  pop();
  confettiBurst({ particleCount: 70, spread: 80, startVelocity: 32, scalar: 0.9, origin: { y: 0.5 }, colors: ['#f06ba0', '#f7a8c6', '#ff4f8b', '#ffffff'] });
});

// ---------- music beat → visuals ----------
let lastT = performance.now();
gsap.ticker.add(() => {
  const now = performance.now();
  const b = getBeat((now - lastT) / 1000);
  lastT = now;
  world.setBeat(b);
  gallery.setKick(b.kick);
  root.style.setProperty('--beat', b.kick.toFixed(3));
  root.style.setProperty('--lvl', b.level.toFixed(3));
});

// ---------- smooth scroll ----------
const lenis = new Lenis({ duration: 1.3, smoothWheel: true });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);
lenis.stop();
window.__bday = { lenis, world, jump: () => world.jump(progressAt(scrollY)) };

// ---------- scroll → 3D progress ----------
const scenes = [...document.querySelectorAll('.scene')];
let tops = [];
function measure() {
  tops = scenes.map((s) => s.offsetTop);
  tops.push(Math.max(tops[tops.length - 1] + 1, document.documentElement.scrollHeight - innerHeight));
}
function progressAt(y) {
  let i = 0;
  while (i < scenes.length - 1 && y >= tops[i + 1]) i++;
  return i + clamp((y - tops[i]) / Math.max(1, tops[i + 1] - tops[i]));
}
new ResizeObserver(() => { measure(); ScrollTrigger.refresh(); }).observe($('#page'));
addEventListener('layout-change', measure);
measure();

const CAPS = [
  ['#capHi', 0.86, 1.2],
  ['#capFriends', 2.2, 2.78],
  ['#capTunnel', 3.04, 3.45],
  ['#capCake', 3.96, 4.78],
  ['#capCake2', 4.02, 4.78],
  ['#capFinale', 8.45, 8.98],
].map(([s, a, b]) => [$(s), a, b]);
let opened = false, cakeFired = false, finaleFired = false;
function update() {
  const y = scrollY;
  const p = progressAt(y);
  world.setProgress(opened ? p : 0);
  CAPS.forEach(([e, a, b]) => e.classList.toggle('on', p >= a && p <= b));
  $('#capGift').classList.toggle('on', p < 0.22);
  $('#capScroll').classList.toggle('on', opened && p < 0.12);
  document.body.classList.toggle('scrolled', p > 4.9);
  $('#progress i').style.transform = `scaleX(${clamp(y / Math.max(1, document.documentElement.scrollHeight - innerHeight))})`;
  if (opened && !cakeFired && p > 3.98 && p < 4.8) {
    cakeFired = true;
    sparkle();
    confettiBurst({ particleCount: 90, angle: 60, origin: { x: 0, y: 0.8 } });
    confettiBurst({ particleCount: 90, angle: 120, origin: { x: 1, y: 0.8 } });
  }
  if (opened && !finaleFired && p > 8.5) { finaleFired = true; celebrate(); }
}
gsap.ticker.add(update);

// ---------- gift / countdown gate ----------
const unlockAt = new Date(CONFIG.unlockAt).getTime();
const isLocked = () => !params.has('preview') && Date.now() < unlockAt;
const hint = $('#giftHint');
const setHint = (k) => { hint.dataset.t = k; hint.innerHTML = T(k); };
function tick() {
  if (opened) return;
  const left = unlockAt - Date.now();
  if (isLocked()) {
    $('#countdown').classList.remove('hidden');
    $('#cd-d').textContent = Math.floor(left / 864e5);
    $('#cd-h').textContent = Math.floor(left / 36e5) % 24;
    $('#cd-m').textContent = Math.floor(left / 6e4) % 60;
    $('#cd-s').textContent = Math.floor(left / 1e3) % 60;
    if (hint.dataset.t !== 'giftNotYet') setHint('giftLocked');
  } else {
    $('#countdown').classList.add('hidden');
    if (hint.dataset.t !== 'giftTap') setHint('giftTap');
  }
}
tick();
setInterval(tick, 1000);

function openGift(fast = false) {
  if (opened) return;
  if (isLocked()) {
    world.shakeGift();
    initAudio();
    pop();
    setHint('giftNotYet');
    clearTimeout(openGift.t);
    openGift.t = setTimeout(() => setHint('giftLocked'), 2200);
    return;
  }
  opened = true;
  initAudio();
  startMusic(); // must start inside the tap itself, or phones block the audio
  $('#soundBtn').classList.remove('hidden', 'off');
  world.openGift(fast);
  $('#giftBtn').classList.add('hidden');
  $('#capGiftAction').classList.remove('on');
  const boomAt = fast ? 250 : 1150;
  setTimeout(() => {
    boom();
    sparkle();
    gsap.fromTo('#flash', { opacity: 0.85 }, { opacity: 0, duration: 1.4, ease: 'power2.out' });
    confettiBurst({ particleCount: 160, spread: 100, startVelocity: 55, origin: { y: 0.55 } });
  }, boomAt);
  setTimeout(() => {
    document.body.classList.remove('locked');
    lenis.start();
    measure();
    ScrollTrigger.refresh();
  }, fast ? 400 : 2300);
}
$('#giftBtn').addEventListener('click', () => openGift());

$('#soundBtn').addEventListener('click', () => {
  if (isMusicOn()) { stopMusic(); $('#soundBtn').classList.add('off'); }
  else { initAudio(); startMusic(); $('#soundBtn').classList.remove('off'); }
});

// ---------- panel reveals ----------
document.querySelectorAll('.reveal').forEach((e) => gsap.from(e, {
  y: 60, opacity: 0, scale: 0.96, duration: 1.1, ease: 'expo.out',
  scrollTrigger: { trigger: e, start: 'top 88%' },
}));
gsap.from('.machine', { y: 80, opacity: 0, rotateX: 25, transformPerspective: 1000, duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: '.machine', start: 'top 85%' } });

// ---------- finale ----------
function celebrate() {
  sparkle();
  const end = Date.now() + 2600;
  (function frame() {
    confetti({ particleCount: 5, angle: 60, spread: 70, origin: { x: 0, y: 0.75 }, colors: PALETTE });
    confetti({ particleCount: 5, angle: 120, spread: 70, origin: { x: 1, y: 0.75 }, colors: PALETTE });
    if (Date.now() < end) requestAnimationFrame(frame);
  })();
  setTimeout(() => confettiBurst({ particleCount: 200, spread: 140, startVelocity: 45, origin: { y: 0.4 }, shapes: ['circle', 'square'] }), 900);
}
$('#fireBtn').addEventListener('click', () => { pop(); celebrate(); });
$('#replayBtn').addEventListener('click', () => { pop(); lenis.scrollTo(0, { duration: 5, easing: (t) => 1 - Math.pow(1 - t, 3) }); });

// ---------- loader ----------
addEventListener('load', () => setTimeout(() => $('#loader').classList.add('done'), 400));
setTimeout(() => $('#loader').classList.add('done'), 6000);

// ---------- testing only: ?preview=1&skip=1&goto=s-tunnel&off=600 ----------
if (params.has('skip')) {
  openGift(true);
  setTimeout(() => {
    measure();
    if (params.get('goto')) lenis.scrollTo('#' + params.get('goto'), { immediate: true, offset: +(params.get('off') || 0) });
    world.jump(progressAt(scrollY));
  }, 900);
}
