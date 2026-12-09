(function () {
  'use strict';

  const AUTO_PLAY = false;   // true  進頁自動播放；false 點擊任意處觸發
  const ZOOM_SCALE = 20;      // 放大倍率
  const RESPECT_REDUCED_MOTION = false; //優化啟用
  const IMG_W = 3072, IMG_H = 2048;          // 尺寸
  const OBJ_AX = 0.5, OBJ_AY = 0.0;          // 對應 object-position:50% 0%
  // 座標
  const STARS = [
    [1123, 345], [1262, 397], [1389, 448], [1489, 501],
    [1623, 469], [1618, 565], [1523, 585]
  ];
  const CX = STARS.reduce((s, p) => s + p[0], 0) / STARS.length; // 1432
  const CY = STARS.reduce((s, p) => s + p[1], 0) / STARS.length; // 473

  const STAR_ORDER = [4, 5, 6, 3, 2, 1, 0];
  const LABEL_SIDE = ['top', 'top', 'top', 'top', 'top', 'bottom', 'bottom'];
  const FU_DIR = [-0.37, 0.93];
  const LABEL_MODES = [
    { name: 'full',    k: 1.3, padX: 56, padY: 80, minScale: 1 },
    { name: 'title',   k: 1,   padX: 38, padY: 52, minScale: 0.3 },
    { name: 'current', k: 0.8, padX: 38, padY: 46, minScale: 0 }
  ];
  const SIDE_MQ = window.matchMedia('(min-width: 900px), (min-width: 560px) and (min-aspect-ratio: 5/4)');

  const $ = id => document.getElementById(id);
  const scene   = $('scene');
  const bg      = $('bg');
  const lines   = $('lines');
  const sky     = $('sky');
  const stage   = $('skyStage');
  const panel   = $('expPanel');
  const index   = $('expIndex');
  const backBtn = $('backBtn');
  const items   = Array.from(document.querySelectorAll('.exp'));
  if (!scene || !bg || !sky || !stage || !panel || !index || !backBtn || !items.length) return;

  const skySvg      = $('skySvg');
  const skyLine     = $('skyLine');
  const skyProgress = $('skyProgress');
  const scroller    = $('expScroll');
  const h1          = $('expTitle');
  const countEl     = $('expCount');
  const starEl      = $('expStar');
  const homeBtn     = $('expHome');
  const prevBtn     = $('expPrev');
  const nextBtn     = $('expNext');
  const live        = $('expLive');

  const wait = ms => new Promise(r => setTimeout(r, ms));
  const settle = a => a.finished.catch(() => {});   
  const reduceMotion = RESPECT_REDUCED_MOTION &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let state = 'intro';    
  let run = 0;            
  let current = -1;       
  const anims = [];       
  const track = a => { anims.push(a); return a; };

  const pad = n => String(n).padStart(2, '0');
  function make(tag, cls, text) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text != null) el.textContent = text;
    return el;
  }
  const textOf = (el, sel) => {
    const t = el.querySelector(sel);
    return t ? t.textContent.trim() : '';
  };

  const N = Math.min(items.length, STARS.length);
  const data = items.slice(0, N).map(el => ({
    el,
    id: el.id,
    star: el.dataset.star || '',
    taoist: el.dataset.taoist || '',
    realm: textOf(el, '.exp-realm'),
    title: textOf(el, '.exp-title'),
    short: el.dataset.short || textOf(el, '.exp-title'),
    time: textOf(el, '.exp-time'),
    heading: el.querySelector('.exp-title')
  }));

  function updateOrigin() {
    const boxW = bg.clientWidth, boxH = bg.clientHeight;
    const scale = Math.max(boxW / IMG_W, boxH / IMG_H);
    const renderedW = IMG_W * scale, renderedH = IMG_H * scale;
    const offsetX = (boxW - renderedW) * OBJ_AX;
    const offsetY = (boxH - renderedH) * OBJ_AY;
    const screenX = offsetX + CX * scale;
    const screenY = offsetY + CY * scale;
    bg.style.transformOrigin = `${screenX}px ${screenY}px`;
  }

  function drawLines() {
    if (!lines || reduceMotion) return;
    lines.style.strokeDasharray = 100;
    lines.style.strokeDashoffset = 100;
    lines.animate(
      [{ strokeDashoffset: 100 }, { strokeDashoffset: 0 }],
      { duration: 1600, delay: 300, easing: 'ease-in-out', fill: 'forwards' }
    );
  }

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const shape = document.getElementById('starShape');
  const introStars = bg.querySelectorAll('.star');
  const looks = data.map((d, i) => {
    const u = introStars[STAR_ORDER[i]];
    const m = u && /scale\(([\d.]+)\)/.exec(u.getAttribute('transform') || '');
    return {
      scale: m ? parseFloat(m[1]) : 1,
      delay: u ? u.style.getPropertyValue('--d').trim() : ''
    };
  });

  function starArt(cls) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('class', cls);
    svg.setAttribute('viewBox', '-100 -100 200 200');
    if (shape) {
      const art = shape.cloneNode(true);
      art.removeAttribute('id');
      svg.append(art);
    }
    return svg;
  }

  const stars = data.map((d, i) => {
    const btn = make('button', 'sky-star');
    btn.type = 'button';
    btn.tabIndex = -1;           
    btn.dataset.i = i;
    if (looks[i].delay) btn.style.setProperty('--d', looks[i].delay);
    btn.style.setProperty('--tw', (3.4 + (i * 0.73) % 2.2).toFixed(2) + 's');

    const label = make('span', 'sky-label is-' + (LABEL_SIDE[STAR_ORDER[i]] || 'top'));
    label.append(make('span', 'sky-time', d.time), make('span', 'sky-title', d.short));

    btn.append(starArt('sky-glow'), label);
    stage.append(btn);
    return btn;
  });

  const fu = starArt('sky-fu');
  stage.append(fu);

  const picks = data.map((d, i) => {
    const btn = make('button', 'exp-pick spot');
    btn.type = 'button';
    btn.dataset.i = i;
    const time = make('span', 'exp-pick-time', d.time);
    if (d.realm) time.append(make('span', 'exp-pick-realm', d.realm));
    const main = make('span', 'exp-pick-main');
    main.append(time, make('span', 'exp-pick-title', d.title));
    const star = make('span', 'exp-pick-star');
    star.append(make('b', '', d.star), make('small', '', d.taoist));
    btn.append(make('span', 'exp-pick-num', pad(i + 1)), main, star);
    const li = document.createElement('li');
    li.append(btn);
    index.append(li);
    return btn;
  });

  const BOX = STARS.slice(0, N).reduce((b, [x, y]) => ({
    x0: Math.min(b.x0, x), y0: Math.min(b.y0, y),
    x1: Math.max(b.x1, x), y1: Math.max(b.y1, y)
  }), { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity });
  let pts = [], cum = [0], total = 1;

  const toPath = ps => ps.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');

  function layout() {
    const W = sky.clientWidth, H = sky.clientHeight;
    if (!W || !H) return;

    const edge = backBtn.offsetLeft;
    const x0 = edge, y0 = backBtn.offsetTop + backBtn.offsetHeight + 12;
    let x1 = W - edge, y1 = H - edge;
    if (SIDE_MQ.matches) x1 = panel.offsetLeft - edge;
    else y1 = panel.offsetTop - 12;
    const w = Math.max(1, x1 - x0), h = Math.max(1, y1 - y0);

    const bw = BOX.x1 - BOX.x0, bh = BOX.y1 - BOX.y0;
    let mode, s;
    for (mode of LABEL_MODES) {
      s = Math.min(2.4, (w - mode.padX * 2) / bw, (h - mode.padY * 2) / bh);
      if (s >= mode.minScale) break;
    }
    s = Math.max(0.3, s);
    const k = mode.k;
    const ox = x0 + w / 2 - (BOX.x0 + bw / 2) * s;
    const oy = y0 + h / 2 - (BOX.y0 + bh / 2) * s;
    stage.dataset.labels = mode.name;

    const at = ([x, y]) => [ox + x * s, oy + y * s];
    pts = data.map((d, i) => at(STARS[STAR_ORDER[i]]));
    stars.forEach((btn, i) => {
      btn.style.left = pts[i][0].toFixed(1) + 'px';
      btn.style.top = pts[i][1].toFixed(1) + 'px';
      btn.style.setProperty('--size', ((44 + 38 * looks[i].scale) * k).toFixed(1) + 'px');
    });

    const [mx, my] = at(STARS[1]);
    const off = Math.max(24, 24 * s);
    fu.style.left = (mx + FU_DIR[0] * off).toFixed(1) + 'px';
    fu.style.top = (my + FU_DIR[1] * off).toFixed(1) + 'px';
    fu.style.setProperty('--size', (34 * k).toFixed(1) + 'px');

    skySvg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    skyLine.setAttribute('d', toPath(pts) + (N === STARS.length ? ' ' + toPath([pts[3], pts[0]]) : ''));
    skyProgress.setAttribute('d', toPath(pts));
    cum = [0];
    for (let i = 1; i < N; i++) {
      cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    }
    total = cum[N - 1] || 1;
    skyProgress.style.strokeDasharray = `${total} ${total}`;
    setProgress(true);
  }

  function setProgress(instant) {
    if (instant) skyProgress.style.transition = 'none';
    skyProgress.style.strokeDashoffset = (total - (current > 0 ? cum[current] : 0)).toFixed(1);
    if (instant) {
      skyProgress.getBoundingClientRect();
      skyProgress.style.transition = '';
    }
  }

  function setHash(id) {
    const url = location.pathname + location.search + (id ? '#' + id : '');
    if (url === location.pathname + location.search + location.hash) return;
    try { history.replaceState(history.state, '', url); } catch (e) { /* 改不了網址就算了 */ }
  }

  function setStep(btn, j, dir, end) {
    const ok = j >= 0 && j < N;
    btn.setAttribute('aria-disabled', String(!ok));
    btn.querySelector('.exp-step-name').textContent = ok ? data[j].short : end;
    btn.setAttribute('aria-label', ok ? `${dir}：${data[j].title}` : `${dir}：${end}`);
  }

  function clearHover() {
    stars.forEach(b => b.classList.remove('is-hover'));
    picks.forEach(b => b.classList.remove('is-hover'));
  }

  function showEntry(entry) {
    const top = entry.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
    scroller.scrollTop = Math.max(0, scroller.scrollTop + top - 14);
    entry.classList.remove('is-target');
    void entry.offsetWidth;
    entry.classList.add('is-target');
  }

  function select(i, opt) {
    opt = opt || {};
    if (i < 0 || i >= N) return;
    current = i;
    sky.dataset.view = 'detail';
    data.forEach((d, j) => d.el.classList.toggle('is-current', j === i));
    stars.forEach((b, j) => {
      b.classList.toggle('is-current', j === i);
      b.classList.toggle('is-future', j > i);
    });
    clearHover();
    countEl.textContent = pad(i + 1) + ' / ' + pad(N);
    starEl.textContent = [data[i].star, data[i].taoist].filter(Boolean).join(' · ');
    setStep(prevBtn, i - 1, '上一顆', '已經是第一顆');
    setStep(nextBtn, i + 1, '下一顆', '未完待續');
    scroller.scrollTop = 0;
    if (opt.entry) showEntry(opt.entry);
    setProgress();
    setHash(opt.entry ? opt.entry.id : data[i].id);
    if (opt.focus) data[i].heading.focus({ preventScroll: true });
    live.textContent = opt.announce ? `第 ${i + 1} 顆星，${data[i].star}：${data[i].title}` : '';
  }

  function showOverview(opt) {
    opt = opt || {};
    const last = current;
    current = -1;
    sky.dataset.view = 'overview';
    data.forEach(d => d.el.classList.remove('is-current'));
    stars.forEach(b => b.classList.remove('is-current', 'is-future'));
    clearHover();
    scroller.scrollTop = 0;
    setProgress();
    setHash('');
    live.textContent = '';
    if (opt.focus) (picks[last] || h1).focus({ preventScroll: true });
  }

  function step(d) {
    const j = current + d;
    if (j >= 0 && j < N) select(j, { announce: true });
  }

  function showSky() {
    sky.classList.add('on');
    scene.setAttribute('inert', '');
    layout();
  }

  function reveal() {
    if (reduceMotion) return;
    const img = sky.querySelector('.sky-img');
    if (img) track(img.animate(
      [{ transform: 'scale(1.12)', filter: 'blur(6px)' }, { transform: 'none', filter: 'none' }],
      { duration: 1600, easing: 'cubic-bezier(.2,.8,.2,1)' }));
    stars.forEach((btn, i) => track(btn.animate(
      [{ opacity: 0, transform: 'scale(.2)' }, { opacity: 1, transform: 'none' }],
      { duration: 650, delay: 200 + i * 140, easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'backwards' })));
    track(fu.animate([{ opacity: 0 }, { opacity: 1 }],
      { duration: 900, delay: 200 + N * 140 + 200, fill: 'backwards' }));
    track(skyLine.animate([{ strokeDashoffset: 100 }, { strokeDashoffset: 0 }],
      { duration: 1400, delay: 260, easing: 'ease-in-out', fill: 'backwards' }));
    if (current > 0) track(skyProgress.animate(
      [{ strokeDashoffset: total }, { strokeDashoffset: total - cum[current] }],
      { duration: 240 + 140 * current, delay: 260, easing: 'ease-in-out', fill: 'backwards' }));
    const from = SIDE_MQ.matches ? 'translateX(32px)' : 'translateY(32px)';
    track(panel.animate([{ opacity: 0, transform: from }, { opacity: 1, transform: 'none' }],
      { duration: 650, delay: 650, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }));
    track(backBtn.animate([{ opacity: 0 }, { opacity: 1 }],
      { duration: 500, delay: 500, fill: 'backwards' }));
  }

  function arrived() {
    sky.style.opacity = '1';
    state = 'sky';
    if (current < 0) h1.focus({ preventScroll: true });
  }

  async function play() {
    if (state !== 'intro') return;   
    state = 'zooming';
    const token = ++run;
    scene.classList.add('go');
    document.body.classList.add('zooming');

    if (reduceMotion) {
      track(bg.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 600, fill: 'forwards' }));
      showSky();
      await settle(track(sky.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, fill: 'forwards' })));
      if (token === run) arrived();
      return;
    }

    updateOrigin();

    bg.querySelectorAll('.star').forEach((s, i) => {
      track(s.animate([{ opacity: 1 }],
        { duration: 450, delay: i * 45, fill: 'forwards' }));
    });
    if (lines) track(lines.animate([{ opacity: .35 }, { opacity: .95 }], { duration: 500, fill: 'forwards' }));
    await wait(380);
    if (token !== run) return;

    track(bg.animate([{ transform: 'scale(1)' }, { transform: `scale(${ZOOM_SCALE})` }],
      { duration: 1500, easing: 'cubic-bezier(.5,0,.85,.35)', fill: 'forwards' }));
    track(bg.animate([{ filter: 'brightness(1)' }, { filter: 'brightness(1.9)' }],
      { duration: 1500, easing: 'ease-in', fill: 'forwards' }));
    await wait(1050);
    if (token !== run) return;

    track(bg.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, fill: 'forwards' }));
    showSky();
    reveal();
    await settle(track(sky.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 550, fill: 'forwards' })));
    if (token === run) arrived();
  }

  function enterDirect(i, entry) {
    state = 'sky';
    run++;
    scene.classList.add('go');
    const nav = document.querySelector('.navbar');
    if (nav) {
      nav.style.transition = 'none';
      requestAnimationFrame(() => requestAnimationFrame(() => { nav.style.transition = ''; }));
    }
    document.body.classList.add('zooming');
    bg.style.opacity = '0';
    showSky();
    sky.style.opacity = '1';
    select(i, { entry });
    setProgress(true);   
    reveal();
  }

  function reset() {
    run++;
    anims.forEach(a => { try { a.cancel(); } catch (e) {} });
    anims.length = 0;
    bg.style.transform = '';
    bg.style.opacity = '';
    bg.style.filter = '';
    sky.style.opacity = '';
    sky.classList.remove('on');
    scene.removeAttribute('inert');
    scene.classList.remove('go');
    document.body.classList.remove('zooming');
    showOverview();
    state = 'intro';
    drawLines();   // 重新描繪星座連線
    scene.focus({ preventScroll: true });
  }

  function hashTarget() {
    let el = null;
    try {
      el = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    } catch (e) { /* 就當沒有 */ }
    const host = el && el.closest('.exp');
    const i = host ? data.findIndex(d => d.el === host) : -1;
    if (i < 0) return null;
    return { i, entry: el === host ? null : el.closest('.tl-item') };
  }

  // 啟動
  const deep = hashTarget();
  updateOrigin();
  if (deep) {
    enterDirect(deep.i, deep.entry);
  } else {
    drawLines();
    if (AUTO_PLAY) window.addEventListener('load', () => setTimeout(play, 1800));
  }

  const menuOpen = () => !!document.querySelector('.nav-right.show');
  scene.addEventListener('click', () => { if (!menuOpen()) play(); });
  scene.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); play(); }
  });

  backBtn.addEventListener('click', reset);

  const indexOf = (e, sel) => {
    const t = e.target.closest && e.target.closest(sel);
    return t ? Number(t.dataset.i) : -1;
  };

  stage.addEventListener('click', e => {
    const i = indexOf(e, '.sky-star');
    if (i >= 0 && i !== current) select(i, { focus: true });
  });
  index.addEventListener('click', e => {
    const i = indexOf(e, '.exp-pick');
    if (i >= 0) select(i, { focus: true });
  });
  homeBtn.addEventListener('click', () => showOverview({ focus: true }));
  prevBtn.addEventListener('click', () => step(-1));
  nextBtn.addEventListener('click', () => step(1));

  function hover(i, on) {
    if (stars[i]) stars[i].classList.toggle('is-hover', on);
    if (picks[i]) picks[i].classList.toggle('is-hover', on);
  }
  [[stage, '.sky-star'], [index, '.exp-pick']].forEach(([root, sel]) => {
    root.addEventListener('pointerover', e => {
      const i = indexOf(e, sel);
      if (i >= 0) hover(i, true);
    });
    root.addEventListener('pointerout', e => {
      const t = e.target.closest && e.target.closest(sel);
      if (t && !t.contains(e.relatedTarget)) hover(Number(t.dataset.i), false);
    });
  });
  index.addEventListener('focusin', e => {
    const i = indexOf(e, '.exp-pick');
    if (i >= 0) hover(i, true);
  });
  index.addEventListener('focusout', e => {
    const i = indexOf(e, '.exp-pick');
    if (i >= 0) hover(i, false);
  });

  document.addEventListener('keydown', e => {
    if (state !== 'sky' || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const d = e.key === 'ArrowRight' ? 1 : -1;
      if (current < 0) select(d > 0 ? 0 : N - 1, { announce: true });
      else step(d);
    } else if (e.key === 'Escape' && current >= 0) {
      showOverview({ focus: true });
    }
  });

  window.addEventListener('hashchange', () => {
    const t = hashTarget();
    if (!t) return;
    if (state === 'intro') enterDirect(t.i, t.entry);
    else if (state === 'sky' && (t.i !== current || t.entry)) select(t.i, { focus: true, entry: t.entry });
  });

  let resizeRaf = 0;
  window.addEventListener('resize', () => {
    updateOrigin();
    cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(() => { if (state !== 'intro') layout(); });
  });
})();
