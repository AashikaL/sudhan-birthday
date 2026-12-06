import { TEXT, QUIZ, PRIZES, SECRET, LETTER, SIGNATURE, CONFIG, GALLERY } from './data.js';
import { pop, sparkle, wrongBuzz } from './audio.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const pad = (n) => String(n).padStart(2, '0');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const tween = (o, v) => new Promise((r) => gsap.to(o, { ...v, onComplete: r }));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export const PALETTE = ['#f06ba0', '#9b6bd6', '#f7a8c6', '#c9b5ef', '#e8b860'];
export const confettiBurst = (o = {}) => window.confetti && confetti({ particleCount: 120, spread: 85, colors: PALETTE, scalar: 1, ...o });

// ---------------- language ----------------
export let lang = localStorage.getItem('lang') === 'ta' ? 'ta' : 'en';
const listeners = [];
export const tr = (o) => (o && typeof o === 'object' ? (o[lang] ?? o.en) : o ?? '');
export const T = (k) => tr(TEXT[k]);
export const onLang = (f) => listeners.push(f);
export function applyTexts() {
  document.body.classList.toggle('ta', lang === 'ta');
  document.documentElement.lang = lang;
  $$('[data-t]').forEach((e) => { e.innerHTML = T(e.dataset.t); });
  $$('.lang button').forEach((b) => b.classList.toggle('on', b.dataset.lang === lang));
}
export function initLang() {
  $$('.lang button').forEach((b) => b.addEventListener('click', () => {
    if (b.dataset.lang === lang) return;
    lang = b.dataset.lang;
    localStorage.setItem('lang', lang);
    pop();
    applyTexts();
    listeners.forEach((f) => f());
  }));
  applyTexts();
}

// ---------------- tabs ----------------
export function initTabs() {
  $$('.tab').forEach((t) => t.addEventListener('click', () => {
    $$('.tab').forEach((x) => x.classList.toggle('on', x === t));
    $$('.game').forEach((g) => g.classList.toggle('hidden', g.id !== t.dataset.game));
    pop();
    window.dispatchEvent(new Event('claw-resize'));
    window.dispatchEvent(new CustomEvent('game-show', { detail: t.dataset.game }));
    const bar = t.parentElement;
    bar.scrollTo({ left: t.offsetLeft - (bar.clientWidth - t.offsetWidth) / 2, behavior: 'smooth' });
    window.ScrollTrigger && ScrollTrigger.refresh();
  }));
}

// ---------------- quiz ----------------
export function buildQuiz() {
  const box = $('#quizBox');
  let i = 0, score = 0, locked = false, done = false;
  const render = (anim = true) => {
    if (done) return result();
    const q = QUIZ[i];
    box.innerHTML = `<div class="quiz-meta"><span>${T('question')} ${i + 1} / ${QUIZ.length}</span><span>${T('score')} ${score}</span></div>
      <div class="quiz-bar"><i style="width:${(i / QUIZ.length) * 100}%"></i></div>
      <h3 class="quiz-q">${tr(q.q)}</h3><div class="quiz-opts"></div>`;
    const opts = $('.quiz-opts', box);
    q.options.forEach((o, k) => {
      const b = el('button', 'quiz-opt', `<b>${'ABCD'[k]}</b><span>${tr(o)}</span>`);
      b.addEventListener('click', () => {
        if (locked) return;
        locked = true;
        if (k === q.answer) { b.classList.add('right'); score++; sparkle(); confettiBurst({ particleCount: 40, spread: 50, origin: { y: 0.7 } }); }
        else { b.classList.add('wrong'); opts.children[q.answer].classList.add('right'); wrongBuzz(); }
        setTimeout(() => { i++; locked = false; if (i >= QUIZ.length) done = true; render(); }, 1200);
      });
      opts.appendChild(b);
    });
    if (anim) gsap.from($$('.quiz-q, .quiz-opt', box), { y: 22, opacity: 0, duration: 0.55, stagger: 0.06, ease: 'back.out(1.6)' });
  };
  const result = () => {
    const pct = score / QUIZ.length;
    const msg = pct === 1 ? T('quizPerfect') : pct >= 0.7 ? T('quizGood') : T('quizLow');
    box.innerHTML = `<div class="quiz-result"><div class="big">${score}<small>/${QUIZ.length}</small></div><p>${msg}</p><button class="btn" id="quizAgain">${T('playAgain')}</button></div>`;
    $('#quizAgain').addEventListener('click', () => { i = 0; score = 0; done = false; render(); });
  };
  onLang(() => { if (!locked) render(false); });
  render(false);
  return { showResult: () => { if (done && score / QUIZ.length >= 0.7) confettiBurst(); } };
}

// ---------------- claw machine ----------------
export function buildClaw() {
  const win = $('#cmWin'), claw = $('#claw'), rope = $('#clawRope'), head = $('#clawHead'), msg = $('#cmMsg'), stick = $('#joyStick');
  const COLORS = ['#f7a8c6', '#c9b5ef', '#f6d98e', '#a9dcc2', '#f3a9bb', '#b8d8f8', '#f9c79f', '#d7b8f3'];
  let W, H, S, hh, railY = 10, L0, chuteW, clawX, ropeLen, busy = false, dir = 0, raf = 0, caps = [], inView = false;

  const say = (k, cls = '') => { msg.dataset.k = k; msg.textContent = T(k); msg.className = 'cm-msg ' + cls; };
  onLang(() => { if (msg.dataset.k) msg.textContent = T(msg.dataset.k); });

  function measure() {
    W = win.clientWidth; H = win.clientHeight;
    if (!W) return false;
    S = Math.round(clamp(W * 0.19, 44, 78));
    hh = S * 0.78;
    L0 = H * 0.1;
    chuteW = W * 0.25;
    win.style.setProperty('--S', S + 'px');
    win.style.setProperty('--chute', chuteW + 'px');
    if (clawX == null) clawX = W * 0.35;
    clawX = clamp(clawX, S * 0.5, W - S * 0.5);
    if (!busy) ropeLen = L0;
    return true;
  }
  function slots(n) {
    const left = 8, right = W - chuteW - 14, per = Math.max(2, Math.floor((right - left) / S));
    const out = [];
    for (let r = 0; out.length < n; r++) {
      const cnt = per - (r % 2), off = left + ((right - left) - per * S) / 2 + (r % 2) * S / 2;
      for (let k = 0; k < cnt && out.length < n; k++) out.push({ x: off + k * S, y: H - 8 - S - r * S * 0.84 });
    }
    return out;
  }
  function layoutCaps(anim) {
    const sl = slots(caps.length);
    caps.forEach((c, i) => {
      c.x = sl[i].x; c.y = sl[i].y;
      c.el.style.zIndex = 2 + i;
      if (anim) gsap.to(c.el, { x: c.x, y: c.y, duration: 0.6, ease: 'bounce.out' });
      else gsap.set(c.el, { x: c.x, y: c.y });
    });
  }
  function draw() {
    claw.style.transform = `translateX(${clawX}px)`;
    rope.style.height = ropeLen + 'px';
  }
  function fill() {
    $$('.capsule', win).forEach((e) => e.remove());
    caps = PRIZES.map((item, i) => {
      const e = el('div', 'capsule', `<span>${item.icon}</span>`);
      e.style.setProperty('--c', COLORS[i % COLORS.length]);
      win.appendChild(e);
      return { el: e, item, n: i + 1 };
    }).sort(() => Math.random() - 0.5);
    layoutCaps(false);
    $('#cmRefill').classList.add('hidden');
    say('clawReady');
  }

  function loop() {
    if (!dir || busy) return;
    clawX = clamp(clawX + dir * W * 0.011, S * 0.5, W - S * 0.5);
    draw();
    raf = requestAnimationFrame(loop);
  }
  const startMove = (d) => { if (busy) return; dir = d; stick.style.transform = `translateX(-50%) rotate(${d * 22}deg)`; cancelAnimationFrame(raf); loop(); };
  const stopMove = () => { dir = 0; stick.style.transform = 'translateX(-50%)'; };

  async function grab() {
    if (busy || !caps.length) return;
    stopMove();
    busy = true;
    $('#cmGrab').classList.add('press');
    setTimeout(() => $('#cmGrab').classList.remove('press'), 200);
    const target = caps.filter((c) => Math.abs(c.x + S / 2 - clawX) < S * 0.55).sort((a, b) => a.y - b.y)[0];
    const dx = target ? Math.abs(target.x + S / 2 - clawX) : 1e9;
    const st = { L: ropeLen };
    const upd = () => { ropeLen = st.L; draw(); };
    const down = target ? target.y + S * 0.42 - hh - railY : H - 10 - hh - railY;
    head.classList.remove('closed');
    await tween(st, { L: down, duration: 1.1, ease: 'power1.inOut', onUpdate: upd });
    head.classList.add('closed');
    pop();
    await wait(300);
    const carry = () => { target.x = clawX - S / 2; target.y = railY + ropeLen + hh - S * 0.42; gsap.set(target.el, { x: target.x, y: target.y }); };
    if (!target) {
      await tween(st, { L: L0, duration: 0.9, ease: 'power1.inOut', onUpdate: upd });
      head.classList.remove('closed');
      say('clawMiss', 'bad');
      wrongBuzz();
      busy = false;
      return;
    }
    const good = dx < S * 0.34;
    target.el.classList.add('held');
    if (!good) {
      await tween(st, { L: down - S * 1.1, duration: 0.6, ease: 'power1.out', onUpdate: () => { upd(); carry(); } });
      head.classList.remove('closed');
      target.el.classList.remove('held');
      layoutCaps(true);
      say('clawSlip', 'bad');
      wrongBuzz();
      await tween(st, { L: L0, duration: 0.6, onUpdate: upd });
      busy = false;
      return;
    }
    caps = caps.filter((c) => c !== target);
    await tween(st, { L: L0, duration: 1.0, ease: 'power1.inOut', onUpdate: () => { upd(); carry(); } });
    const mv = { x: clawX };
    await tween(mv, { x: W - chuteW / 2 - 6, duration: 0.9, ease: 'power2.inOut', onUpdate: () => { clawX = mv.x; draw(); carry(); } });
    head.classList.remove('closed');
    sparkle();
    await tween(target.el, { y: H + S, duration: 0.55, ease: 'power2.in' });
    target.el.remove();
    layoutCaps(true);
    say(caps.length ? 'clawWin' : 'clawDone', 'good');
    if (!caps.length) $('#cmRefill').classList.remove('hidden');
    openPrize(target);
    busy = false;
  }

  function openPrize(c) {
    const m = $('#prize');
    $('.pc-icon', m).textContent = c.item.icon;
    const render = () => {
      $('.pc-label', m).textContent = `${tr(c.item.label)} · ${T('prizeOf')} ${pad(PRIZES.length - caps.length)}/${pad(PRIZES.length)}`;
      $('.pc-text', m).textContent = tr(c.item.text);
    };
    render();
    m._render = render;
    $('.pc-cap', m).style.setProperty('--c', c.el.style.getPropertyValue('--c'));
    m.classList.remove('hidden', 'show');
    void m.offsetWidth;
    m.classList.add('show');
    setTimeout(() => confettiBurst({ particleCount: 90, origin: { y: 0.55 } }), 650);
  }
  onLang(() => { const m = $('#prize'); if (!m.classList.contains('hidden') && m._render) m._render(); });
  $('#prize').addEventListener('click', (e) => { if (e.target.id === 'prize' || e.target.closest('.pc-close')) $('#prize').classList.add('hidden'); });

  // controls
  [['#cmL', -1], ['#cmR', 1]].forEach(([s, d]) => {
    const b = $(s);
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); startMove(d); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((ev) => b.addEventListener(ev, stopMove));
    b.addEventListener('contextmenu', (e) => e.preventDefault());
  });
  $('#cmGrab').addEventListener('click', grab);
  $('#cmRefill').addEventListener('click', fill);
  new IntersectionObserver(([e]) => { inView = e.isIntersecting; }, { threshold: 0.4 }).observe(win);
  addEventListener('keydown', (e) => {
    if (!inView || $('#clawGame').classList.contains('hidden')) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); if (!e.repeat) startMove(e.key === 'ArrowLeft' ? -1 : 1); }
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); grab(); }
  });
  addEventListener('keyup', (e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') stopMove(); });
  const relayout = () => { if (measure() && !busy) { layoutCaps(false); draw(); } };
  addEventListener('resize', relayout);
  addEventListener('claw-resize', () => requestAnimationFrame(() => { if (!caps.length && !$$('.capsule', win).length) { measure(); fill(); } relayout(); }));
  // bulbs
  const bulbs = $('#bulbs');
  for (let i = 0; i < 14; i++) bulbs.appendChild(el('i'));
  if (measure()) { fill(); draw(); }
}

// ---------------- secret vault ----------------
export function buildSecret() {
  const keypad = $('#keypad'), dots = $$('#pinDots i'), vault = $('#vault');
  let code = '';
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', '✕'].forEach((k) => {
    const b = el('button', '', k);
    b.addEventListener('click', () => {
      if (vault.classList.contains('open')) return;
      pop();
      if (k === '⌫') code = code.slice(0, -1);
      else if (k === '✕') code = '';
      else if (code.length < 4) code += k;
      dots.forEach((d, i) => d.classList.toggle('on', i < code.length));
      if (code.length < 4) return;
      if (code === CONFIG.secretCode) {
        vault.classList.add('open');
        sparkle();
        setTimeout(() => {
          confettiBurst({ particleCount: 160, spread: 110, origin: { y: 0.6 } });
          gsap.from('#vaultInside .ticket', { y: 30, opacity: 0, rotate: () => gsap.utils.random(-6, 6), stagger: 0.08, duration: 0.6, ease: 'back.out(2)' });
        }, 650);
      } else {
        wrongBuzz();
        vault.classList.add('shake');
        setTimeout(() => { vault.classList.remove('shake'); code = ''; dots.forEach((d) => d.classList.remove('on')); }, 500);
      }
    });
    keypad.appendChild(b);
  });
  const render = () => {
    $('#vaultInside').innerHTML = `<div class="v-head"><span class="v-icon">🔓</span><h3>${tr(SECRET.title)}</h3><p>${tr(SECRET.message)}</p></div>
      <div class="tickets">${SECRET.coupons.map((c) => `<div class="ticket"><span>${c.icon}</span><b>${tr(c)}</b></div>`).join('')}</div>`;
  };
  render();
  onLang(render);
}

// ---------------- letter ----------------
export function buildLetter() {
  const env = $('#envelope'), card = $('#letterCard'), body = $('#letterBody');
  const render = () => {
    body.innerHTML = LETTER[lang].map((l, i) => `<p class="${i === 0 ? 'first' : ''}">${l}</p>`).join('') + `<p class="sign">${tr(SIGNATURE)}</p>`;
  };
  render();
  onLang(render);
  let opened = false;
  const open = () => {
    if (opened) return;
    opened = true;
    sparkle();
    gsap.timeline()
      .to('#envelope .env-seal', { scale: 0, opacity: 0, duration: 0.3 })
      .to('#envelope .env-flap', { rotateX: 180, duration: 0.6, ease: 'power2.inOut' })
      .set('#envelope .env-flap', { zIndex: 0 })
      .to('#envelope .env-paper', { y: '-55%', duration: 0.7, ease: 'power2.out' })
      .to(env, { scale: 0.7, opacity: 0, duration: 0.5, ease: 'power2.in' }, '+=0.15')
      .call(() => { env.classList.add('hidden'); $('#letterTap').classList.add('hidden'); card.classList.remove('hidden'); window.ScrollTrigger && ScrollTrigger.refresh(); window.dispatchEvent(new Event('layout-change')); })
      .from(card, { y: 60, opacity: 0, scale: 0.92, duration: 0.8, ease: 'back.out(1.4)' })
      .from('#letterBody p', { y: 18, opacity: 0, stagger: 0.35, duration: 0.8, ease: 'power2.out' }, '-=0.3');
  };
  env.addEventListener('click', open);
  $('#letterTap').addEventListener('click', open);
}

// ---------------- gallery: 3D ring + masonry + lightbox ----------------
export function buildGallery() {
  const ring = $('#ring'), stage = $('#ringStage'), grid = $('#masonry');
  const ringPhotos = GALLERY.slice(0, 16);
  const items = ringPhotos.map((src, i) => {
    const f = el('figure', 'ring-item', `<img src="${src}" alt="" loading="lazy" draggable="false" />`);
    f.addEventListener('click', () => { if (!moved) openLB(i); });
    ring.appendChild(f);
    return f;
  });
  GALLERY.forEach((src, i) => {
    const f = el('figure', 'm-item', `<img src="${src}" alt="" loading="lazy" />`);
    f.addEventListener('click', () => openLB(i));
    grid.appendChild(f);
  });

  let angle = 0, vel = 0.12, R = 300, dragging = false, moved = false, lastX = 0;
  const place = () => {
    const w = stage.clientWidth < 600 ? 120 : 180;
    stage.style.setProperty('--w', w + 'px');
    R = Math.round((w + 18) / (2 * Math.tan(Math.PI / items.length)));
    items.forEach((f, i) => { f.style.transform = `rotateY(${(i * 360) / items.length}deg) translateZ(${R}px)`; });
  };
  place();
  addEventListener('resize', place);
  stage.addEventListener('pointerdown', (e) => { dragging = true; moved = false; lastX = e.clientX; });
  addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    lastX = e.clientX;
    if (Math.abs(dx) > 2) moved = true;
    angle += dx * 0.25;
    vel = dx * 0.25;
  });
  ['pointerup', 'pointercancel'].forEach((ev) => addEventListener(ev, () => { dragging = false; }));
  let kick = 0;
  gsap.ticker.add((t, dms) => {
    if (!dragging) { vel += (0.12 - vel) * 0.03; angle += vel; }
    ring.style.transform = `translateZ(${-R}px) rotateX(-6deg) rotateY(${angle}deg) scale(${1 + kick * 0.04})`;
  });

  // reveal masonry
  ScrollTrigger.batch('.m-item', { start: 'top 92%', onEnter: (b) => gsap.from(b, { y: 60, opacity: 0, rotateX: -25, transformPerspective: 800, stagger: 0.08, duration: 0.9, ease: 'expo.out' }) });

  // lightbox
  const lb = $('#lightbox'), img = $('#lbImg');
  let cur = 0;
  const show = (i) => { cur = (i + GALLERY.length) % GALLERY.length; img.src = GALLERY[cur]; gsap.fromTo(img, { scale: 0.92, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.45, ease: 'back.out(1.6)' }); };
  function openLB(i) { lb.classList.remove('hidden'); show(i); pop(); }
  const close = () => lb.classList.add('hidden');
  $('.lb-prev').addEventListener('click', (e) => { e.stopPropagation(); show(cur - 1); });
  $('.lb-next').addEventListener('click', (e) => { e.stopPropagation(); show(cur + 1); });
  $('.lb-close').addEventListener('click', close);
  lb.addEventListener('click', (e) => { if (e.target === lb) close(); });
  addEventListener('keydown', (e) => {
    if (lb.classList.contains('hidden')) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') show(cur - 1);
    if (e.key === 'ArrowRight') show(cur + 1);
  });
  let sx = 0;
  lb.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', (e) => { const d = e.changedTouches[0].clientX - sx; if (Math.abs(d) > 50) show(cur + (d < 0 ? 1 : -1)); });
  return { setKick: (k) => { kick = k; } };
}
