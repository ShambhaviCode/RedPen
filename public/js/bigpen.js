// The big pen on the front page. It rests beside the headline and leans a little towards the mouse. The pen is a set of photographs of a 3D model (src/pen3d.js),
// so all the browser does is move, turn and swap pictures.
const TURNS = 13, REST = 6;
const TIP = 0.07, LEAN = -45.4; // where the tip sits in a picture, and the angle the pen was photographed at

/** word is the circled word in the headline. On phones the pen rests beside it, as if it had just drawn the ring. */
export async function mountPen(shutter, box, word) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = box.querySelector('canvas'), shade = box.querySelector('img'), g = canvas.getContext('2d');
  const photos = new Array(TURNS).fill(null);
  const load = async (i) => { const img = new Image(); img.src = `pen/${i}.webp`; await img.decode(); photos[i] = img; };
  await load(REST);
  canvas.width = canvas.height = photos[REST].naturalWidth;

  let w = 0, h = 0, size = 600, phone = false, shown = -1, free = 0; // free: where the words end
  const home = { x: 0, y: 0 }, anchor = { x: 0, y: 0 };
  const tip = { x: 0, y: 0, u: 0, v: 0 }, tail = { x: 0, y: 0, u: 0, v: 0 };
  const cursor = { x: 0, y: 0, seen: false }, roll = { p: 0, v: 0 };
  let clock = 0, last = 0, raf = 0, awake = false;

  /** Is any other word of the headline on the same line, where the pen would lie? */
  const crowded = (ring) => {
    const range = document.createRange();
    range.selectNodeContents(shutter.querySelector('h1'));
    return [...range.getClientRects()].some((r) => r.width > 8 && r.left > ring.right - 12 && Math.abs(r.top + r.height / 2 - ring.top - ring.height / 2) < ring.height * 0.5);
  };

  /** How far right the words reach. The pen keeps to the right of that. */
  function wordsEnd(el, left) {
    const range = document.createRange();
    range.selectNodeContents(el);
    return Math.max(0, ...[...range.getClientRects()].filter((r) => r.width > 1).map((r) => r.right - left));
  }

  function measure() {
    w = shutter.clientWidth;
    h = shutter.clientHeight;
    if (!w || !h) return;
    phone = w < 900;
    const ring = phone && word()?.getBoundingClientRect(), top = shutter.getBoundingClientRect().top - shutter.scrollTop, beside = ring && w - ring.right > 84 && !crowded(ring);
    box.style.visibility = phone && !beside ? 'hidden' : ''; // on a phone it only shows where it covers no words
    size = phone ? (beside ? 350 : Math.min(h * 0.5, w)) : Math.min(h * 1.08, w * 0.54);
    const left = shutter.getBoundingClientRect().left;
    free = phone ? 0 : wordsEnd(shutter.querySelector('.hero'), left) + 22;
    const put = (at, x, y) => { at.x = x; at.y = y; };
    if (beside) { put(home, ring.right + 14, ring.bottom - top - ring.height * 0.3); put(anchor, ring.right + 300, ring.bottom - top - ring.height * 1.6); }
    else if (phone) { put(home, w * 0.42, h * 0.95); put(anchor, w * 1.12, h * 0.6); }
    else { put(home, w * 0.63, h * 0.78); put(anchor, w * 0.9, h * 0.04); }
    canvas.style.width = canvas.style.height = shade.style.width = shade.style.height = `${size}px`;
    if (!tip.x) { Object.assign(tip, still ? home : { x: home.x + 60, y: home.y - 260 }); Object.assign(tail, still ? anchor : { x: anchor.x + 160, y: anchor.y - 260 }); }
  }

  const spring = (s, x, y, k, d, dt) => {
    const f = Math.exp(-d * dt);
    s.u = (s.u + (x - s.x) * k * dt) * f;
    s.v = (s.v + (y - s.y) * k * dt) * f;
    s.x += s.u * dt;
    s.y += s.v * dt;
  };
  const spring1 = (s, to, k, d, dt) => { s.v = (s.v + (to - s.p) * k * dt) * Math.exp(-d * dt); s.p += s.v * dt; };

  function step(dt) {
    clock += dt;
    const sway = still ? 0 : 1, dx = cursor.seen ? cursor.x - home.x : 0, dy = cursor.seen ? cursor.y - home.y : 0, reach = 0.07;
    const shift = phone ? 0 : Math.max(0, free - home.x);
    const x = Math.max(free, home.x + shift + dx * reach + Math.sin(clock * 0.9) * 3 * sway), y = home.y + dy * reach + Math.sin(clock * 1.3) * 4 * sway;
    spring(tip, x, y, 95, 9, dt);
    spring(tail, anchor.x + shift + dx * 0.05, anchor.y + dy * 0.04 + Math.sin(clock * 0.8 + 1) * 4 * sway, 60, 8.5, dt);
    spring1(roll, (cursor.seen ? (cursor.x / w - 0.5) * 4 : 0) + Math.max(-3, Math.min(3, tip.u * 0.005)), 60, 9, dt);
  }

  function paint() {
    const f = Math.max(0, Math.min(TURNS - 1, REST + roll.p)), i = Math.floor(f);
    if (Math.abs(f - shown) > 0.03) {
      // Between two photographs, one fades into the next.
      const a = photos[i] || photos[REST], b = photos[i + 1];
      g.globalAlpha = 1;
      g.clearRect(0, 0, canvas.width, canvas.height);
      g.drawImage(a, 0, 0);
      if (b && a === photos[i] && f > i) { g.globalAlpha = f - i; g.drawImage(b, 0, 0); }
      shown = f;
    }
    const angle = (Math.atan2(tail.y - tip.y, tail.x - tip.x) * 180) / Math.PI - LEAN, x = tip.x - TIP * size, y = tip.y - (1 - TIP) * size;
    canvas.style.transform = `translate3d(${x}px,${y}px,0) rotate(${angle}deg)`;
    shade.style.transform = `translate3d(${x + 5}px,${y + 9}px,0) rotate(${angle + 12}deg)`;
  }

  function frame(t) {
    raf = awake && !still ? requestAnimationFrame(frame) : 0;
    const dt = Math.min(0.05, (t - last) / 1000 || 0.016), n = Math.max(1, Math.ceil(dt / 0.008));
    last = t;
    for (let i = 0; i < n; i++) step(dt / n);
    paint();
  }
  function wake() {
    if (still) { for (let i = 0; i < 400; i++) step(0.008); return paint(); }
    if (awake && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
  }

  const point = (e) => { const b = shutter.getBoundingClientRect(); cursor.x = e.clientX - b.left; cursor.y = e.clientY - b.top; cursor.seen = true; };
  shutter.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; point(e); if (!still) wake(); }, { passive: true }); // a finger scrolls, and the pen leaves it alone
  document.addEventListener('pointerleave', () => { cursor.seen = false; });
  const look = new ResizeObserver(() => { measure(); wake(); });
  look.observe(shutter);
  look.observe(shutter.querySelector('h1'));
  measure();
  box.classList.add('on');
  // The other turns arrive while nothing else is going on.
  (async () => { for (let d = 1; d <= REST; d++) for (const i of [REST - d, REST + d]) await load(i).catch(() => {}); })();
  return {
    awake(on) {
      awake = on;
      if (on) { cursor.seen = false; wake(); }
    },
  };
}
