/* ---------- keyboard: hide the tab bar while typing; sheets follow the visible part of the screen ---------- */
const COARSE = window.matchMedia('(pointer: coarse)');
const isTextField = el => !!el && el.matches && el.matches('textarea, input:not([type=checkbox]):not([type=radio]):not([type=submit]):not([type=button]):not([type=range]):not([type=file])');
let kbFocus = false, kbVV = false, kbT;
function setKb() { document.body.classList.toggle('kb-open', kbVV || (kbFocus && COARSE.matches)); }
document.addEventListener('focusin', e => { if (isTextField(e.target)) { clearTimeout(kbT); kbFocus = true; setKb(); } });
//@@live
document.addEventListener('focusout', () => { clearTimeout(kbT); kbT = setTimeout(() => { kbFocus = isTextField(document.activeElement); setKb(); }, 150); });
//@@beta
const kbCheck = () => { clearTimeout(kbT); kbT = setTimeout(() => { kbFocus = isTextField(document.activeElement); setKb(); }, 150); };
document.addEventListener('focusout', kbCheck);
/* Safari says nothing when a field that was being typed in leaves the page (back, another screen), and the bottom bar stayed hidden */
const kbGone = new MutationObserver(() => { if (kbFocus && !isTextField(document.activeElement)) kbCheck(); });
['view', 'sheet'].forEach(id => kbGone.observe(document.getElementById(id), { childList: true, subtree: true }));
//@@end
document.addEventListener('touchstart', () => {}, { passive: true });   /* lets :active press feedback show on iOS */
function vvUpdate() {
  const vv = window.visualViewport;
  if (!vv) { root.style.setProperty('--vvh', window.innerHeight + 'px'); root.style.setProperty('--vvt', '0px'); return; }
//@@beta
  const top = Math.max(0, vv.offsetTop);
  root.style.setProperty('--vvt', top + 'px');
//@@end
  root.style.setProperty('--vvh', vv.height + 'px');
//@@live
  root.style.setProperty('--vvt', Math.max(0, vv.offsetTop) + 'px');
  kbVV = window.innerHeight - vv.height > 120;
//@@beta
  const was = kbVV; kbVV = window.innerHeight - vv.height > 120;
  if (was && !kbVV) kbFocus = false;   /* the phone's back button closes the keyboard and leaves the cursor in the field: nobody is typing, so the bottom bar comes back */
//@@end
  setKb();
}
if (window.visualViewport) { visualViewport.addEventListener('resize', vvUpdate); visualViewport.addEventListener('scroll', vvUpdate); }
window.addEventListener('resize', vvUpdate);
vvUpdate();
//@@beta
/* once a sheet has settled above the keyboard, the field being filled is still in sight, and the button that sends it too when both fit */
document.getElementById('sheet').addEventListener('transitionend', e => { const el = document.activeElement; if (e.target.id === 'sheet' && kbVV && isTextField(el) && e.target.contains(el)) sheetFit(el); });
function sheetFit(el) {
  el.scrollIntoView({ block: 'nearest' });
  const p = el.closest('.sheet-panel'), b = el.form && el.form.querySelector('[type="submit"]'), h = p && p.querySelector('.sheet-head'); if (!b || !h) return;
  const over = b.getBoundingClientRect().bottom + 8 - p.getBoundingClientRect().bottom, room = el.getBoundingClientRect().top - h.getBoundingClientRect().bottom - 8;
  if (over > 0 && over <= room) p.scrollTop += over;
}
//@@end

/* ---------- motion (GSAP from cdnjs): the picture on "how it works" ----------
   The picture is drawn in its final state, so it is complete without any script. When the section is about to scroll into view, GSAP 3.12.5 is fetched
   from cdnjs (never at first paint), and a short timeline plays once: the request is written, travels to a maker, the two start to talk. If GSAP cannot load
   (offline, blocked) nothing happens and the final picture stays. With prefers-reduced-motion: reduce nothing is fetched. The other motion is CSS and WAAPI above. */
const FLOW_A = /[?&]anim=a(&|$)/.test(location.search);   /* the second how-it-works animation, opened with ?anim=b while it is being compared */
let FLOW_DONE = false, FLOW_IO = null, GSAP_P = null;
function loadGsap() {
  if (window.gsap) return Promise.resolve(window.gsap);
  const get = src => new Promise((res, rej) => {
    const sc = document.createElement('script');
    sc.src = src; sc.integrity = 'sha384-g4NTh/Iv5PPU4xPyhEWqPcwtNXOvdaDI8LLnyYfyNZOjKJeYQyjzQ9X5275eBjpt';
    sc.crossOrigin = 'anonymous'; sc.referrerPolicy = 'no-referrer';
    sc.onload = () => window.gsap ? res(window.gsap) : rej(new Error('no gsap')); sc.onerror = () => rej(new Error('gsap blocked'));
    document.head.appendChild(sc);
  });
  return GSAP_P || (GSAP_P = get('/gsap.min.js').catch(() => get('https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js')).catch(e => { GSAP_P = null; throw e; }));
}
function playFlow(root) {
  const q = s => root.parentNode.querySelectorAll(s), g = window.gsap, tl = g.timeline({ defaults: { ease: 'power3.out' } });
  tl.pause();
  const draw = (sel, at, dur) => { q(sel).forEach(p => { const L = p.getTotalLength(); tl.fromTo(p, { strokeDasharray: L, strokeDashoffset: L, autoAlpha: 1 }, { strokeDashoffset: 0, duration: dur, ease: 'power2.inOut' }, at); }); };
  tl.fromTo(q('.f-c1'), { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: .6 }, 0)
    .fromTo(q('.f-b1'), { autoAlpha: 0, y: 8, scale: .8, svgOrigin: '300 21' }, { autoAlpha: 1, y: 0, scale: 1, duration: .7, ease: 'back.out(1.8)' })
    .fromTo(q('.f-slip > .f-paper, .f-slip > .f-stamp'), { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: .8, ease: 'expo.out' }, '<.15')
    .fromTo(q('.f-l'), { scaleX: 0, transformOrigin: '100% 50%' }, { scaleX: 1, duration: .55, stagger: .22, ease: 'power2.inOut' }, '>-.25');
  tl.addLabel('toMakers', '>.2');
  draw('.f-a1', 'toMakers', .7);
  tl.fromTo(q('.f-b2'), { autoAlpha: 0, y: 8, scale: .8, svgOrigin: '180 21' }, { autoAlpha: 1, y: 0, scale: 1, duration: .7, ease: 'back.out(1.8)' }, 'toMakers+=.35')
    .fromTo(q('.f-c2'), { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: .6 }, 'toMakers+=.35')
    .fromTo(q('.f-m'), { autoAlpha: 0, y: 14, scale: .85 }, { autoAlpha: 1, y: 0, scale: 1, duration: .7, stagger: { each: .12, from: 'start' }, ease: 'power3.out' }, 'toMakers+=.45')
    ;
  tl.fromTo(q('.f-mini'), { autoAlpha: 0, x: 0, y: 0, scale: 1, svgOrigin: '300 82' }, { autoAlpha: 1, duration: .15, ease: 'none' }, '>.1')
    .to(q('.f-mini'), { x: -97, y: 25, scale: .8, duration: .65, ease: 'power2.inOut' }, '<')
    .fromTo(q('.f-target, .f-glyph2'), { autoAlpha: 0 }, { autoAlpha: 1, duration: .4, ease: 'sine.inOut' }, '>-.2')
    .to(q('.f-hit'), { scale: 1.14, svgOrigin: '203 107', duration: .28, yoyo: true, repeat: 1, ease: 'sine.inOut' }, '<')   /* a .to, so the origin is only set when the tile is already at rest: a fromTo set it at build time and left the tile about 3 units off its centre */
    .to(q('.f-mini'), { autoAlpha: 0, scale: .5, duration: .3, ease: 'power1.in' }, '<.2');   /* lands on the tile centre first (x and y are measured from the mini's own centre, 300 82 to 203 107), then fades and shrinks there */
  tl.addLabel('toTalk', '>.25');
  draw('.f-a2', 'toTalk', .7);
  tl.fromTo(q('.f-b3'), { autoAlpha: 0, y: 8, scale: .8, svgOrigin: '60 21' }, { autoAlpha: 1, y: 0, scale: 1, duration: .7, ease: 'back.out(1.8)' }, 'toTalk+=.35')
    .fromTo(q('.f-c3'), { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: .6 }, 'toTalk+=.35')
    .fromTo(q('.f-bub1'), { autoAlpha: 0, scale: .7, y: 6, transformOrigin: '100% 100%' }, { autoAlpha: 1, scale: 1, y: 0, duration: .65, ease: 'back.out(1.5)' }, '>.05')
    .fromTo(q('.f-bub2'), { autoAlpha: 0, scale: .7, y: 6, transformOrigin: '0% 100%' }, { autoAlpha: 1, scale: 1, y: 0, duration: .65, ease: 'back.out(1.5)' }, '>.35')
    .fromTo(q('.f-who'), { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, duration: .6, stagger: .12, ease: 'power2.out' }, '>.05');
  tl.eventCallback('onComplete', () => { tl.revert(); root.classList.add('f-done'); });
  return tl;
}
function playHow(root) {
  const q = s => root.querySelectorAll(s), one = s => root.querySelector(s), g = window.gsap;
  root.classList.add('live');
  const tl = g.timeline({ paused: true, repeat: -1, defaults: { ease: 'power2.out', duration: .5 } });
  const scene = [1, 2, 3, 4].map(n => one('.hw-' + n)), title = q('.hw-title span'), bar = q('.hw-steps i');
  const lines = q('.hw-line'), fill = one('.hw-pick .hw-fill'), picks = q('.hw-pick .hw-ic'), tiles = q('.hw-tile'), chosen = q('.hw-tile.on');
  const msgs = q('.hw-msg'), dots = one('.hw-dots'), last = msgs[2].querySelector('.hw-bub');
  const cup = one('.g-cup'), lid = one('.g-lid'), steam = q('.g-steam'), sparks = one('.g-sparks'), ground = q('.hw-ring, .hw-chk');
  const H = one('.hw-win').clientHeight, W = one('.hw-win').clientWidth, bits = q('.hw-bit');
  const START = [0, 3.3, 6.9, 11.1], END = 16.3;   /* the fourth scene stays long before the round starts again */
  g.set(scene, { opacity: i => i ? 0 : 1, y: i => i ? H * .16 : 0, scale: i => i ? .9 : 1 });
  g.set(title, { opacity: i => i ? 0 : 1, y: i => i ? 10 : 0 });
  g.set(bar, { scaleX: 0 });
  g.set(sparks, { opacity: 0, scale: .6, svgOrigin: '112 66' });
  /* one scene leaves upwards while the next arrives from below; the caption changes with it */
  const turn = (from, to, at) => tl
    .to(scene[from], { opacity: 0, y: -H * .16, scale: .92, duration: .5, ease: 'power2.in' }, at)
    .fromTo(scene[to], { opacity: 0, y: H * .16, scale: .9 }, { opacity: 1, y: 0, scale: 1, duration: .8, ease: 'power3.out', immediateRender: false }, at + .3)
    .to(title[from], { opacity: 0, y: -10, duration: .35, ease: 'power2.in' }, at)
    .fromTo(title[to], { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: .45, immediateRender: false }, at + .35);
  START.map((t, i) => (START[i + 1] || END) - t).forEach((d, i) => tl.fromTo(bar[i], { scaleX: 0 }, { scaleX: 1, duration: d - .1, ease: 'none', immediateRender: false }, START[i]));

  /* 1. the request is written */
  tl.fromTo(picks, { opacity: 0, y: H * .08 }, { opacity: 1, y: 0, stagger: .1, duration: .5, ease: 'back.out(1.7)' }, .05)
    .fromTo(fill, { opacity: 0, scale: .4 }, { opacity: 1, scale: 1, duration: .45, ease: 'back.out(2)' }, .6)
    .fromTo(lines, { scaleX: 0 }, { scaleX: 1, stagger: .3, duration: .6, ease: 'power2.inOut' }, .9);
  /* 2. the cups arrive and one is chosen */
  turn(0, 1, START[1]);
  tl.fromTo(tiles, { opacity: 0, scale: .5 }, { opacity: 1, scale: 1, stagger: .05, duration: .45, ease: 'back.out(1.6)' }, START[1] + .4);
  chosen.forEach((t, i) => {
    const at = START[1] + 1.4 + i * .55;
    tl.to(t, { scale: .93, duration: .14, yoyo: true, repeat: 1, ease: 'power1.inOut' }, at)
      .fromTo(t.querySelector('.hw-ring'), { opacity: 0, scale: 1.18 }, { opacity: 1, scale: 1, duration: .45 }, at + .1)
      .fromTo(t.querySelector('.hw-chk'), { opacity: 0, scale: .3 }, { opacity: 1, scale: 1, duration: .45, ease: 'back.out(2.4)' }, at + .18);
  });
  tl.to(Array.from(tiles).filter(t => !t.classList.contains('on')), { opacity: .45, duration: .5 }, START[1] + 1.9)
    .to(Array.from(chosen), { scale: 1.16, duration: .5, ease: 'back.out(2.4)' }, START[1] + 1.9);
  /* 3. the talk: a message, an answer, the dots of someone writing, one more */
  turn(1, 2, START[2]);
  const say = (m, at) => tl.fromTo(m, { opacity: 0, scale: .6, y: 10 }, { opacity: 1, scale: 1, y: 0, duration: .5, ease: 'back.out(1.7)' }, at);
  say(msgs[0], START[2] + .6); say(msgs[1], START[2] + 1.4);
  tl.set(msgs[2], { opacity: 1 }, START[2] + 2.1).set(last, { opacity: 0 }, START[2] + 2.1)
    .fromTo(dots, { opacity: 0 }, { opacity: 1, duration: .2 }, START[2] + 2.1)
    .fromTo(dots.children, { y: 0 }, { y: -H * .03, duration: .22, stagger: { each: .12, repeat: 1, yoyo: true }, ease: 'sine.inOut' }, START[2] + 2.15)
    .to(dots, { opacity: 0, duration: .15 }, START[2] + 2.85)
    .fromTo(last, { opacity: 0, scale: .6, transformOrigin: '0% 100%' }, { opacity: 1, scale: 1, duration: .5, ease: 'back.out(1.7)' }, START[2] + 2.9);
  /* 4. the box shakes a little, the lid comes off and the mug rises */
  tl.set(cup, { y: 58, opacity: 0 }, START[3] - .1).set(lid, { opacity: 1, y: 0, x: 0, rotation: 0 }, START[3] - .1);
  turn(2, 3, START[3]);
  tl.to(lid, { rotation: -4, svgOrigin: '110 106', duration: .09, yoyo: true, repeat: 3, ease: 'sine.inOut' }, START[3] + .85)
    .to(lid, { y: -56, x: -26, rotation: -18, opacity: 0, svgOrigin: '110 96', duration: .7, ease: 'power2.in' }, START[3] + 1.3)
    .set(cup, { opacity: 1 }, START[3] + 1.45)
    .to(cup, { y: 0, duration: .9, ease: 'back.out(1.4)' }, START[3] + 1.5)
    .fromTo(sparks, { opacity: 0, scale: .6 }, { opacity: 1, scale: 1, duration: .5, ease: 'back.out(2)', immediateRender: false }, START[3] + 2.1)
    .fromTo(steam, { opacity: 0, y: 8 }, { opacity: 1, y: 0, stagger: .15, duration: .7 }, START[3] + 2.2)
    .to(steam, { y: -5, duration: .9, yoyo: true, repeat: 1, stagger: .15, ease: 'sine.inOut' }, START[3] + 2.9);
  /* paper bits burst out with the mug, spread sideways, and fall */
  bits.forEach((b, i) => {
    const side = (i + .5) / bits.length * 2 - 1, up = H * (.3 + .17 * ((i * 7) % 5) / 4), at = START[3] + 1.5 + (i % 4) * .04;
    tl.fromTo(b, { x: 0, rotation: 0 }, { x: side * Math.min(H * .5, W * .47), rotation: (i % 2 ? 1 : -1) * (200 + i * 23), duration: 1.9, ease: 'power2.out' }, at)
      .fromTo(b, { y: 0 }, { y: -up, duration: .6, ease: 'power2.out' }, at).to(b, { y: H * .42, duration: 1.3, ease: 'power1.in' }, at + .6)
      .set(b, { opacity: 1 }, at).to(b, { opacity: 0, duration: .45, ease: 'none' }, at + 1.45);
  });
  /* back to the first scene, already empty, so the next round starts exactly where this one ends */
  tl.set([fill, ...picks], { opacity: 0 }, END - .2).set(lines, { scaleX: 0 }, END - .2).set(ground, { opacity: 0 }, END - .2).set(msgs, { opacity: 0 }, END - .2)
    .to(bar, { opacity: 0, duration: .3 }, END)
    .fromTo(scene[3], { opacity: 1, y: 0 }, { opacity: 0, y: -H * .16, duration: .5, ease: 'power2.in', immediateRender: false }, END)
    .to(title[3], { opacity: 0, y: -10, duration: .35, ease: 'power2.in' }, END)
    .fromTo(scene[0], { opacity: 0, y: H * .16, scale: .9 }, { opacity: 1, y: 0, scale: 1, duration: .6, immediateRender: false }, END + .3)
    .fromTo(title[0], { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: .45, immediateRender: false }, END + .3)
    .set(sparks, { opacity: 0 }, END + .8).set(bar, { scaleX: 0, opacity: 1 }, END + .85);
  tl.addLabel('s1', 0).addLabel('s2', START[1] + .5).addLabel('s3', START[2] + .5).addLabel('s4', START[3] + .5).addLabel('out', END);   /* where a swipe lands: the step is there and only starts to act */
  tl.addLabel('p1', START[1] - .05).addLabel('p2', START[2] - .05).addLabel('p3', START[3] - .15).addLabel('p4', END - .25);
  return tl;
}
/* swipe (or drag with the mouse) between the four steps, or press a step's bar. The page reads right to left, so a pull to the right brings the next step. It then plays on by itself */
function howSwipe(root, tl) {
  const win = root.querySelector('.hw-win'), g = window.gsap, W = () => win.clientWidth, S4 = [1, 2, 3, 4].map(n => tl.labels['s' + n]);
  let id = null, x0 = 0, y0 = 0, dx = 0, on = false;
  const now = () => { const t = tl.time(); return t >= tl.labels.out ? 0 : S4.filter(a => t >= a - .3).length - 1; };
  const slide = (n, dir) => {   /* dir 1: out to the right, the new step comes in from the left */
    g.killTweensOf(win);
    g.to(win, { x: dir * W() * .6, opacity: 0, duration: .16, ease: 'power2.in', onComplete() {
      if (FLOW_TL !== tl) return;
      tl.time(S4[(n + 4) % 4]); FLOW_HELD = false; flowGo();
      g.fromTo(win, { x: -dir * W() * .5, opacity: 0 }, { x: 0, opacity: 1, duration: .38, ease: 'power3.out' });
    } });
  };
  win.addEventListener('pointerdown', e => { if (id !== null || (e.pointerType === 'mouse' && e.button !== 0)) return; id = e.pointerId; x0 = e.clientX; y0 = e.clientY; dx = 0; on = false; });
  win.addEventListener('pointermove', e => {
    if (e.pointerId !== id) return;
    dx = e.clientX - x0;
    if (!on) { if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - y0)) return; on = true; g.killTweensOf(win); FLOW_HELD = true; flowGo(); try { win.setPointerCapture(id); } catch (x) { /* already lifted */ } }
    g.set(win, { x: dx * .8, opacity: 1 - Math.min(.5, Math.abs(dx) / W() * .7) });
  });
  const up = e => {
    if (e.pointerId !== id) return;
    id = null; if (!on) return; on = false;
    if (e.type !== 'pointercancel' && Math.abs(dx) > 36) return slide(now() + (dx > 0 ? 1 : -1), dx > 0 ? 1 : -1);
    FLOW_HELD = false; flowGo(); g.to(win, { x: 0, opacity: 1, duration: .25, ease: 'power2.out' });
  };
  win.addEventListener('pointerup', up); win.addEventListener('pointercancel', up); win.addEventListener('lostpointercapture', e => { if (e.target === win) up(e); });   /* not the one that passes from the drawing under the finger to the stage */
  root.querySelectorAll('.hw-steps b').forEach((b, n) => b.addEventListener('click', () => { const c = now(); if (n !== c) slide(n, n > c ? 1 : -1); }));
}
/* data that arrives redraws the page: a playing animation carries on from where it was. Nothing holds it still except a finger that is dragging it right now */
let FLOW_TL = null, FLOW_AT = 0, FLOW_HELD = false, FLOW_SEEN = false, FLOW_TURN = null;
/* plays whenever any of it is in view, no finger is dragging it, and the opening note does not cover it. Without the note (CONFIG.PRELAUNCH false) it starts as soon as it is seen */
function flowGo() { if (FLOW_TL) FLOW_TL.paused(!FLOW_SEEN || FLOW_HELD || document.body.classList.contains('pl-carded')); }
function motionFor(c) {
  if (FLOW_TL) { FLOW_TL.kill(); FLOW_TL = null; }
  if (FLOW_IO) { FLOW_IO.disconnect(); FLOW_IO = null; }
  FLOW_TURN = null;
  if (c.s !== 'home') return;
  const root = document.querySelector('.how, .flow-svg');
  if (!root || !('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) { if (root && root.classList.contains('how')) root.classList.add('still'); return; }
  const how = root.classList.contains('how');
  if (!how && FLOW_DONE) return;
  const start = () => {
    if (!root.isConnected) return;
    const tl = how ? playHow(root) : playFlow(root);   /* built paused, so the first frame is set before it can be seen */
    FLOW_TL = tl;
    tl.eventCallback('onUpdate', () => { FLOW_AT = tl.time(); });
    if (!how) { const end = tl.eventCallback('onComplete'); tl.eventCallback('onComplete', () => { FLOW_DONE = true; FLOW_TL = null; end(); }); }
    tl.seek(FLOW_AT, false);
    FLOW_HELD = false; if (how) howSwipe(root, tl);
    FLOW_IO = new IntersectionObserver(es => { FLOW_SEEN = es[es.length - 1].isIntersecting; flowGo(); });
    FLOW_IO.observe(root);
  };
  if (window.gsap) return start();
  const turn = FLOW_TURN = {};   /* a redraw while the library loads: only the newest page starts it */
  loadGsap().then(() => { if (FLOW_TURN === turn && !FLOW_TL) start(); }).catch(() => { if (how && FLOW_TURN === turn) root.classList.add('still'); });   /* offline or blocked: the still picture */
}

