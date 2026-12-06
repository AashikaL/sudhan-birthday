// Extra mini games: Catch Hearts, Memory match, Scratch cards, Spin wheel, Photo puzzle.
// Content (photos, prizes) lives in data.js → GAMES.
import { GAMES } from './data.js';
import { pop, sparkle, wrongBuzz } from './audio.js';
import { T, tr, onLang, confettiBurst } from './ui.js';

const $ = (s, r = document) => r.querySelector(s);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const onShow = (id, f) => addEventListener('game-show', (e) => { if (e.detail === id) requestAnimationFrame(f); });
const ARCADE = "'Press Start 2P', 'Baloo Thambi 2', monospace";

// "LEVEL UP" / "GAME OVER" overlay inside a game box
function winCard(host, key, sub, again, label = 'LEVEL UP') {
  host.querySelector('.g-win')?.remove();
  const w = el('div', 'g-win', `<div class="g-in"><div class="g-lvl">${label}</div><h3 data-t="${key}">${T(key)}</h3>${sub ? `<p>${sub}</p>` : ''}<button class="btn" data-t="playAgain">${T('playAgain')}</button></div>`);
  w.querySelector('.btn').addEventListener('click', () => { pop(); w.remove(); again(); });
  host.appendChild(w);
  gsap.from(w.firstChild, { scale: 0.6, opacity: 0, duration: 0.7, ease: 'back.out(1.8)' });
}

// pixel heart (same 7×6 shape as the logo)
const HEART = ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'];
function pixelHeart(ctx, x, y, size, color, broken) {
  const px = size / 7;
  ctx.save();
  ctx.translate(Math.round(x - size / 2), Math.round(y - px * 3));
  HEART.forEach((row, r) => [...row].forEach((c, k) => {
    if (c !== 'X') return;
    let col = color;
    if (r === 1 && k === 1) col = '#ffffffcc';
    if (broken && ((r === 1 && k === 3) || (r === 2 && k === 4) || (r === 3 && k === 3) || (r === 4 && k === 3))) col = '#1d0f38';
    ctx.fillStyle = col;
    ctx.fillRect(k * px, r * px, Math.ceil(px), Math.ceil(px));
  }));
  ctx.restore();
}

// ================= CATCH HEARTS =================
function buildHearts() {
  const box = $('#heartsBox'), cv = $('#heartsCv'), ctx = cv.getContext('2d'), hud = $('#heartsHud');
  const GOAL = 29;
  let W = 0, H = 0, bx = null, tx = 0, dir = 0, items = [], pops = [], score = 0, lives = 3, playing = false, last = 0, spawnT = 0, raf = 0;

  function size() {
    const r = box.getBoundingClientRect();
    if (!r.width) return false;
    const dpr = Math.min(2, devicePixelRatio || 1);
    W = r.width; H = r.height;
    cv.width = W * dpr; cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (bx == null) bx = tx = W / 2;
    bx = Math.min(W, bx); tx = Math.min(W, tx);
    return true;
  }
  const BW = () => Math.max(74, W * 0.24);
  const BY = () => H - 44;
  const renderHud = () => {
    hud.innerHTML = `<span class="lives">${'♥'.repeat(lives)}<i>${'♥'.repeat(3 - lives)}</i></span><span class="sc">${score}<small>/${GOAL}</small></span>`;
  };

  function start() {
    if (!size()) return;
    score = 0; lives = 3; items = []; pops = []; spawnT = 0.3; playing = true;
    box.querySelector('.g-win')?.remove();
    $('#heartsStart').classList.add('hidden');
    box.classList.add('playing');
    renderHud();
    last = performance.now();
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(loop);
  }
  function spawn() {
    const bad = score > 2 && Math.random() < 0.2 + Math.min(0.12, score * 0.004);
    const gold = !bad && Math.random() < 0.08;
    items.push({
      x: 22 + Math.random() * (W - 44), y: -24,
      vy: (120 + score * 6 + Math.random() * 70) * Math.max(0.8, H / 540),
      s: gold ? 34 : 28, wob: Math.random() * 6,
      kind: bad ? 'bad' : gold ? 'gold' : 'ok',
    });
  }
  function catchIt(it) {
    if (it.kind === 'bad') {
      lives--;
      wrongBuzz();
      navigator.vibrate?.(70);
      pops.push({ x: it.x, y: it.y, txt: '-1', t: 0, c: '#b9a7cc' });
      gsap.fromTo(box, { x: -9 }, { x: 0, duration: 0.5, ease: 'elastic.out(1, 0.3)' });
      renderHud();
      if (lives <= 0) end(false);
      return;
    }
    const add = it.kind === 'gold' ? 2 : 1;
    score = Math.min(GOAL, score + add);
    pop();
    pops.push({ x: it.x, y: it.y, txt: '+' + add, t: 0, c: it.kind === 'gold' ? '#ffd76a' : '#ff7fb8' });
    renderHud();
    if (score >= GOAL) end(true);
  }
  function end(won) {
    playing = false;
    box.classList.remove('playing');
    cancelAnimationFrame(raf);
    draw();
    if (won) { sparkle(); confettiBurst({ particleCount: 180, spread: 110 }); winCard(box, 'heartsWin', '', start); }
    else winCard(box, 'heartsLose', `♥ <b>${score}</b> / ${GOAL}`, start, 'GAME OVER');
  }
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!playing) return;
    if (dir) tx = Math.max(0, Math.min(W, tx + dir * W * 1.4 * dt));
    bx += (tx - bx) * Math.min(1, dt * 16);
    spawnT -= dt;
    if (spawnT <= 0) { spawn(); spawnT = Math.max(0.36, 0.85 - score * 0.017) * (0.7 + Math.random() * 0.6); }
    const by = BY(), bw = BW();
    for (const it of items) {
      it.y += it.vy * dt;
      it.wob += dt * 3;
      if (!it.dead && it.y > by - 12 && it.y < by + 20 && Math.abs(it.x - bx) < bw / 2 + it.s * 0.3) { it.dead = true; catchIt(it); }
      if (it.y > H + 30) it.dead = true;
    }
    items = items.filter((i) => !i.dead);
    pops.forEach((p) => (p.t += dt));
    pops = pops.filter((p) => p.t < 0.8);
    draw();
    if (playing) raf = requestAnimationFrame(loop);
  }
  function draw() {
    ctx.clearRect(0, 0, W, H);
    for (const it of items) {
      const c = it.kind === 'bad' ? '#7d6a93' : it.kind === 'gold' ? '#ffcf4d' : '#ff4f9a';
      if (it.kind !== 'bad') { ctx.shadowColor = c; ctx.shadowBlur = 14; }
      pixelHeart(ctx, it.x + Math.sin(it.wob) * 3, it.y, it.s, c, it.kind === 'bad');
      ctx.shadowBlur = 0;
    }
    // basket
    const by = BY(), bw = BW(), x0 = bx - bw / 2;
    const g = ctx.createLinearGradient(0, by, 0, by + 24);
    g.addColorStop(0, '#ff7fb8'); g.addColorStop(1, '#9b5cff');
    ctx.fillStyle = g;
    ctx.shadowColor = '#ff4f9a'; ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(x0, by, bw, 24, [4, 4, 12, 12]) : ctx.rect(x0, by, bw, 24);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(x0 + 8, by + 5, bw - 16, 3);
    pixelHeart(ctx, bx, by + 15, 14, '#fff');
    // floating +1
    ctx.font = `12px ${ARCADE}`;
    ctx.textAlign = 'center';
    for (const p of pops) {
      ctx.globalAlpha = 1 - p.t / 0.8;
      ctx.fillStyle = p.c;
      ctx.fillText(p.txt, p.x, p.y - 20 - p.t * 50);
    }
    ctx.globalAlpha = 1;
  }

  // controls: drag / move anywhere on the screen, or arrow keys
  const toX = (e) => { const r = cv.getBoundingClientRect(); tx = Math.max(0, Math.min(W, e.clientX - r.left)); };
  cv.addEventListener('pointerdown', (e) => { if (playing) toX(e); });
  cv.addEventListener('pointermove', (e) => { if (playing && (e.pointerType === 'mouse' || e.buttons)) toX(e); });
  addEventListener('keydown', (e) => {
    if (!playing) return;
    if (e.key === 'ArrowLeft') { dir = -1; e.preventDefault(); }
    if (e.key === 'ArrowRight') { dir = 1; e.preventDefault(); }
  });
  addEventListener('keyup', (e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') dir = 0; });
  addEventListener('resize', () => { if (size()) draw(); });
  addEventListener('game-show', (e) => {
    if (e.detail === 'heartsGame') requestAnimationFrame(() => { size(); draw(); });
    else if (playing) { playing = false; box.classList.remove('playing'); $('#heartsStart').classList.remove('hidden'); }
  });
  $('#heartsGo').addEventListener('click', () => { pop(); start(); });
  renderHud();
}

// ================= MEMORY MATCH =================
function buildMemory() {
  const board = $('#memBoard'), info = $('#memInfo');
  const N = GAMES.memory.length;
  let first = null, lock = false, moves = 0, found = 0;
  const status = () => { info.innerHTML = `<span>${T('moves')} <b>${moves}</b></span><span><em>♥</em> <b>${found}</b>/${N}</span>`; };

  function deal() {
    moves = 0; found = 0; first = null; lock = false;
    board.innerHTML = '';
    shuffle([...GAMES.memory, ...GAMES.memory]).forEach((src) => {
      const b = el('button', 'mem-card', `<div class="mem-in"><div class="mem-back"><span>♥</span></div><div class="mem-front"><img src="${src}" alt="" loading="lazy" /></div></div>`);
      b.dataset.k = src;
      b.addEventListener('click', () => flip(b));
      board.appendChild(b);
    });
    status();
    gsap.from(board.children, { scale: 0.5, opacity: 0, duration: 0.5, stagger: 0.035, ease: 'back.out(1.8)' });
  }
  function flip(b) {
    if (lock || b.classList.contains('open')) return;
    pop();
    b.classList.add('open');
    if (!first) { first = b; return; }
    moves++;
    const a = first;
    first = null;
    if (a.dataset.k === b.dataset.k) {
      found++;
      setTimeout(() => { a.classList.add('done'); b.classList.add('done'); sparkle(); }, 380);
      if (found === N) setTimeout(() => { confettiBurst({ particleCount: 160 }); winCard(board, 'memoryWin', `<b>${moves}</b> ${T('moves')}`, deal); }, 1000);
    } else {
      lock = true;
      setTimeout(() => { a.classList.remove('open'); b.classList.remove('open'); lock = false; }, 900);
    }
    status();
  }
  onLang(status);
  deal();
}

// ================= SCRATCH CARDS =================
function buildScratch() {
  const row = $('#scratchRow'), again = $('#scratchAgain');
  const cards = GAMES.scratch.map((d, i) => {
    const c = el('div', 'scratch', `<div class="sc-under"><div class="sc-icon">${d.icon}</div><p></p></div><canvas></canvas>`);
    row.appendChild(c);
    const cv = $('canvas', c), ctx = cv.getContext('2d');
    const card = { c, cv, ctx, d, i, done: false, painted: false, moves: 0 };
    let down = false, lx = 0, ly = 0;
    const pt = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const scratch = (x, y) => {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = Math.max(30, cv.clientWidth * 0.16);
      ctx.lineCap = ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(x, y); ctx.stroke();
      ctx.globalCompositeOperation = 'source-over';
      lx = x; ly = y;
      if (++card.moves % 6 === 0) check(card);
    };
    cv.addEventListener('pointerdown', (e) => { if (card.done) return; down = true; [lx, ly] = pt(e); cv.setPointerCapture?.(e.pointerId); scratch(lx + 0.1, ly); });
    cv.addEventListener('pointermove', (e) => { if (down && !card.done) scratch(...pt(e)); });
    ['pointerup', 'pointercancel'].forEach((ev) => cv.addEventListener(ev, () => { down = false; }));
    return card;
  });

  function paint(card) {
    const { cv, ctx, i } = card;
    const w = cv.clientWidth, h = cv.clientHeight;
    if (!w) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = w * dpr; cv.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#ff8cc0'); g.addColorStop(0.5, '#c58cff'); g.addColorStop(1, '#8a55cf');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // glitter
    for (let k = 0; k < 70; k++) {
      ctx.fillStyle = `rgba(255,255,255,${0.15 + Math.random() * 0.4})`;
      const s = Math.random() < 0.15 ? 3 : 2;
      ctx.fillRect(Math.random() * w, Math.random() * h, s, s);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.setLineDash([6, 6]);
    ctx.lineWidth = 2;
    ctx.strokeRect(9, 9, w - 18, h - 18);
    ctx.setLineDash([]);
    pixelHeart(ctx, w / 2, h * 0.38, Math.min(56, w * 0.32), '#fff');
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.font = `${Math.max(9, Math.min(13, w * 0.065))}px ${ARCADE}`;
    ctx.fillText(T('scratchMe'), w / 2, h * 0.66);
    ctx.font = `10px ${ARCADE}`;
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fillText(`#${i + 1}`, w / 2, h * 0.8);
    card.painted = true;
    card.moves = 0;
  }
  function check(card) {
    const { cv, ctx } = card;
    const data = ctx.getImageData(0, 0, cv.width, cv.height).data;
    let clear = 0, n = 0;
    for (let k = 3; k < data.length; k += 4 * 37) { n++; if (data[k] < 40) clear++; }
    if (clear / n > 0.45) reveal(card);
  }
  function reveal(card) {
    card.done = true;
    card.c.classList.add('done');
    gsap.to(card.cv, { opacity: 0, duration: 0.5 });
    gsap.fromTo($('.sc-under', card.c), { scale: 0.85 }, { scale: 1, duration: 0.8, ease: 'elastic.out(1, 0.4)' });
    sparkle();
    const r = card.c.getBoundingClientRect();
    confettiBurst({ particleCount: 70, spread: 70, origin: { x: (r.left + r.width / 2) / innerWidth, y: (r.top + r.height / 2) / innerHeight } });
    if (cards.every((c) => c.done)) again.classList.remove('hidden');
  }
  const texts = () => cards.forEach((c) => { $('.sc-under p', c.c).textContent = tr(c.d); if (!c.done && c.painted && c.moves === 0) paint(c); });
  const paintAll = () => cards.forEach((c) => { if (!c.done) paint(c); });
  again.addEventListener('click', () => {
    pop();
    again.classList.add('hidden');
    cards.forEach((c) => { c.done = false; c.c.classList.remove('done'); gsap.set(c.cv, { opacity: 1 }); paint(c); });
  });
  onLang(texts);
  onShow('scratchGame', paintAll);
  addEventListener('resize', () => cards.forEach((c) => { if (!c.done && c.moves === 0) paint(c); }));
  texts();
  document.fonts?.ready.then(paintAll);
}

// ================= SPIN THE WHEEL =================
function buildWheel() {
  const svg = $('#wheel'), res = $('#wheelRes'), btn = $('#spinBtn');
  const items = GAMES.wheel, n = items.length, a = 360 / n;
  const COLS = ['#ff8cc0', '#d4b8ff', '#f06ba0', '#a77ae6'];
  const P = (r, deg) => { const t = (deg * Math.PI) / 180; return `${(r * Math.sin(t)).toFixed(2)} ${(-r * Math.cos(t)).toFixed(2)}`; };
  let html = `<circle r="98" fill="#fff"/><circle r="93" fill="#f06ba0"/>`;
  items.forEach((it, i) => {
    const s = i * a - a / 2, e = s + a;
    html += `<path d="M0 0 L${P(88, s)} A88 88 0 0 1 ${P(88, e)} Z" fill="${COLS[i % COLS.length]}" stroke="#fff" stroke-width="1.5"/>`;
    html += `<text transform="rotate(${i * a}) translate(0 -60)" font-size="21" text-anchor="middle" dominant-baseline="central">${it.icon}</text>`;
  });
  for (let k = 0; k < 16; k++) html += `<circle class="wb ${k % 2 ? 'b' : ''}" cx="${P(95.5, k * 22.5).split(' ')[0]}" cy="${P(95.5, k * 22.5).split(' ')[1]}" r="2.6"/>`;
  html += `<circle r="22" fill="#fff" opacity="0.35"/>`;
  svg.innerHTML = html;

  let rot = 0, spinning = false, current = -1;
  const show = () => {
    if (current < 0) { res.innerHTML = ''; return; }
    const it = items[current];
    res.innerHTML = `<small>${T('wheelGot')}</small><span>${it.icon} ${tr(it)}</span>`;
  };
  btn.addEventListener('click', () => {
    if (spinning) return;
    spinning = true;
    pop();
    res.classList.remove('on');
    const k = Math.floor(Math.random() * n);
    const want = (((-k * a) % 360) + 360) % 360;
    const now = ((rot % 360) + 360) % 360;
    const target = rot + 360 * 6 + ((want - now + 360) % 360) + (Math.random() - 0.5) * a * 0.6;
    let lastSeg = Math.floor(rot / a);
    const o = { r: rot };
    gsap.to(o, {
      r: target, duration: 5.2, ease: 'power4.out',
      onUpdate: () => {
        svg.style.transform = `rotate(${o.r}deg)`;
        const seg = Math.floor((o.r + a / 2) / a);
        if (seg !== lastSeg) { lastSeg = seg; gsap.fromTo('.wheel-pin', { rotate: -18 }, { rotate: 0, duration: 0.25 }); }
      },
      onComplete: () => {
        rot = target;
        spinning = false;
        current = k;
        show();
        res.classList.add('on');
        sparkle();
        confettiBurst({ particleCount: 140, spread: 90, origin: { y: 0.6 } });
        gsap.from(res, { scale: 0.6, opacity: 0, duration: 0.7, ease: 'back.out(2)' });
      },
    });
  });
  onLang(show);
}

// ================= PHOTO PUZZLE (tap to swap) =================
function buildPuzzle() {
  const box = $('#puzzle'), info = $('#puzInfo'), peek = $('#puzPeek');
  const N = 3;
  let order = [], tiles = [], sel = null, moves = 0, solved = false;
  const status = () => { info.innerHTML = `<span>${T('moves')} <b>${moves}</b></span>`; };

  const img = new Image();
  img.onload = () => {
    // centre-crop the photo to a square so the pieces are not stretched
    const s = Math.min(img.width, img.height), c = document.createElement('canvas');
    c.width = c.height = 720;
    c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2 * 0.6, s, s, 0, 0, 720, 720);
    const url = c.toDataURL('image/jpeg', 0.86);
    peek.src = url;
    tiles = Array.from({ length: N * N }, (_, id) => {
      const t = el('button', 'puz-tile', '<i></i>');
      const i = t.firstChild;
      i.style.backgroundImage = `url(${url})`;
      i.style.backgroundPosition = `${(id % N) * 50}% ${Math.floor(id / N) * 50}%`;
      t.addEventListener('click', () => tap(t));
      box.appendChild(t);
      return t;
    });
    scramble();
  };
  img.src = GAMES.puzzle;

  function place(anim) {
    order.forEach((id, pos) => {
      const t = tiles[id];
      t.dataset.pos = pos;
      t.style.left = `${(pos % N) * (100 / N)}%`;
      t.style.top = `${Math.floor(pos / N) * (100 / N)}%`;
      t.classList.toggle('ok', id === pos);
    });
  }
  function scramble() {
    do { order = shuffle([...Array(N * N).keys()]); } while (order.filter((id, p) => id === p).length > 2);
    moves = 0; solved = false; sel = null;
    box.classList.remove('solved');
    box.querySelector('.g-win')?.remove();
    tiles.forEach((t) => t.classList.remove('sel'));
    place();
    status();
    gsap.from(tiles, { scale: 0.4, opacity: 0, duration: 0.5, stagger: 0.04, ease: 'back.out(1.7)' });
  }
  function tap(t) {
    if (solved) return;
    pop();
    if (!sel) { sel = t; t.classList.add('sel'); return; }
    if (sel === t) { t.classList.remove('sel'); sel = null; return; }
    const p1 = +sel.dataset.pos, p2 = +t.dataset.pos;
    [order[p1], order[p2]] = [order[p2], order[p1]];
    sel.classList.remove('sel');
    sel = null;
    moves++;
    place();
    status();
    if (order.every((id, p) => id === p)) {
      solved = true;
      setTimeout(() => {
        box.classList.add('solved');
        sparkle();
        confettiBurst({ particleCount: 160 });
        setTimeout(() => winCard(box, 'puzzleWin', `<b>${moves}</b> ${T('moves')}`, scramble), 900);
      }, 380);
    }
  }
  $('#puzShuffle').addEventListener('click', () => { pop(); if (tiles.length) scramble(); });
  onLang(status);
  status();
}

export function buildGames() {
  buildHearts();
  buildMemory();
  buildScratch();
  buildWheel();
  buildPuzzle();
}
