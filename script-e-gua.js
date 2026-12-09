/* script-e-gua.js — 經歷：一顆星一卦，點爻變卦
 *
 *   卦寫在 experience.html 每段時期的 <figure class="exp-gua" data-gua="卦名">，
 *   這支負責：
 *     1. 把六爻畫出來；點一爻就陰陽互換，卦名、卦序跟著變，按「復」回到本卦
 *     2. 氣：卦旁邊的微塵照上下卦的性飄（火往上、水往下、風往旁邊……），
 *        星空也蓋一層很淡的上下卦色
 *
 *   跟 script-e.js 沒有直接相依：看 #sky 的 data-view 和 .exp 的 is-current，
 *   就知道現在打開的是哪一段、該讓哪一卦的氣動起來。
 */
(function () {
  'use strict';

  const RESPECT_REDUCED_MOTION = false;   // 跟 fx.js、script-e.js 一樣

  /* 八卦照「由下而上三爻」編號：bit0 初爻、bit1 中爻、bit2 上爻（陽 = 1）
     0 坤、1 震、2 坎、3 兌、4 艮、5 離、6 巽、7 乾 */
  const XIANG = ['地', '雷', '水', '澤', '山', '火', '風', '天'];

  // 六十四卦：KW[上卦 * 8 + 下卦] = [卦名, 文王卦序]
  const KW = [
    ['坤', 2], ['復', 24], ['師', 7], ['臨', 19], ['謙', 15], ['明夷', 36], ['升', 46], ['泰', 11],
    ['豫', 16], ['震', 51], ['解', 40], ['歸妹', 54], ['小過', 62], ['豐', 55], ['恆', 32], ['大壯', 34],
    ['比', 8], ['屯', 3], ['坎', 29], ['節', 60], ['蹇', 39], ['既濟', 63], ['井', 48], ['需', 5],
    ['萃', 45], ['隨', 17], ['困', 47], ['兌', 58], ['咸', 31], ['革', 49], ['大過', 28], ['夬', 43],
    ['剝', 23], ['頤', 27], ['蒙', 4], ['損', 41], ['艮', 52], ['賁', 22], ['蠱', 18], ['大畜', 26],
    ['晉', 35], ['噬嗑', 21], ['未濟', 64], ['睽', 38], ['旅', 56], ['離', 30], ['鼎', 50], ['大有', 14],
    ['觀', 20], ['益', 42], ['渙', 59], ['中孚', 61], ['漸', 53], ['家人', 37], ['巽', 57], ['小畜', 9],
    ['否', 12], ['无妄', 25], ['訟', 6], ['履', 10], ['遯', 33], ['同人', 13], ['姤', 44], ['乾', 1]
  ];

  /* 卦性：微塵怎麼飄（px/s，vy 負的是往上）＋顏色
     vx / vy 是整體流向，sway 是左右晃的幅度，freq 是晃的快慢 */
  const QI = [
    { vx: 0,  vy: 4,    sway: 1.5, freq: .4,  rgb: [204, 170, 116] },  // 坤 地：沉
    { vx: 0,  vy: -6,   sway: 6,   freq: 3.2, rgb: [176, 146, 240] },  // 震 雷：躁，抖得快
    { vx: 0,  vy: 8,    sway: 5,   freq: .8,  rgb: [110, 160, 240] },  // 坎 水：潤下
    { vx: 4,  vy: -1,   sway: 6,   freq: .6,  rgb: [110, 218, 208] },  // 兌 澤：水面輕搖
    { vx: 0,  vy: .5,   sway: 1,   freq: .25, rgb: [164, 182, 150] },  // 艮 山：止
    { vx: 0,  vy: -9,   sway: 5,   freq: 1.8, rgb: [246, 146, 104] },  // 離 火：炎上
    { vx: 11, vy: -1.5, sway: 3.5, freq: 1,   rgb: [130, 220, 170] },  // 巽 風：橫著吹
    { vx: 0,  vy: -11,  sway: 1.8, freq: .5,  rgb: [200, 216, 246] }   // 乾 天：健，直直往上
  ];

  const POS = ['初', '二', '三', '四', '五', '上'];
  const CN = '一二三四五六七八九';
  const cnNum = n => n < 10 ? CN[n - 1]
    : n < 20 ? '十' + (n > 10 ? CN[n % 10 - 1] : '')
    : CN[Math.floor(n / 10) - 1] + '十' + (n % 10 ? CN[n % 10 - 1] : '');

  const sky = document.getElementById('sky');
  const skyQi = document.getElementById('skyQi');
  const figs = Array.from(document.querySelectorAll('.exp-gua[data-gua]'));
  if (!sky || !figs.length) return;

  const reduceMotion = RESPECT_REDUCED_MOTION &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function make(tag, cls, text) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text != null) el.textContent = text;
    return el;
  }

  // 卦名 → 六爻（由初到上）
  function linesOf(name) {
    const k = KW.findIndex(g => g[0] === name);
    if (k < 0) return null;
    const up = k >> 3, low = k & 7;
    return [low & 1, (low >> 1) & 1, (low >> 2) & 1, up & 1, (up >> 1) & 1, (up >> 2) & 1];
  }
  const triOf = (yao, from) => yao[from] + yao[from + 1] * 2 + yao[from + 2] * 4;

  // 重新觸發一次 CSS 動畫
  function replay(el, cls) {
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }

  /* ── 卦 ─────────────────────────────────────── */
  let active = null;   // 目前打開那段時期的卦（看總覽時是 null）

  const guas = figs.map(fig => {
    const base = linesOf((fig.dataset.gua || '').trim());
    if (!base) {
      console.warn('[script-e-gua] 找不到這一卦：', fig.dataset.gua);
      return null;
    }

    const box = make('div', 'gua-fig');
    const canvas = make('canvas', 'gua-qi');
    canvas.setAttribute('aria-hidden', 'true');

    // 爻由上往下排（DOM 順序 = 畫面順序），data-i 是由下往上數的爻位
    const lines = make('div', 'gua-lines');
    lines.setAttribute('role', 'group');
    lines.setAttribute('aria-label', '六爻，由上爻排到初爻');
    const buttons = [5, 4, 3, 2, 1, 0].map(i => {
      const b = make('button', 'yao');
      b.type = 'button';
      b.dataset.i = i;
      b.style.setProperty('--d', (160 + i * 70) + 'ms');   // 進場從初爻一路長上去
      const bar = make('span', 'yao-bar');
      bar.append(make('i'), make('i'));
      b.append(bar);
      b.addEventListener('animationend', e => {
        if (e.animationName === 'yao-kindle') b.classList.remove('turning');
      });
      lines.append(b);
      return b;
    });

    const reading = make('p', 'gua-reading');
    reading.setAttribute('aria-live', 'polite');
    const kind = make('span', 'sr-only');
    const name = make('span', 'gua-name');
    const nameText = document.createTextNode('');
    const seal = make('span', 'gua-seal');
    seal.setAttribute('aria-hidden', 'true');
    name.append(nameText, seal);
    const no = make('span', 'gua-no');
    reading.append(kind, name, no);

    const aside = make('div', 'gua-aside');
    const hint = make('span', 'gua-hint', '點爻，卦隨之變');
    hint.setAttribute('aria-hidden', 'true');
    const restore = make('button', 'gua-restore', '復');
    restore.type = 'button';
    restore.setAttribute('aria-label', '復：回到本卦');
    aside.append(hint, restore);

    box.append(canvas, lines, reading, aside);
    fig.prepend(box);

    const g = {
      fig, host: fig.closest('.exp'), base, yao: base.slice(), buttons,
      kind, nameText, seal, no, reading, canvas,
      up: 0, low: 0, ctx: null, W: 0, H: 0, motes: []
    };

    buttons.forEach(b => b.addEventListener('click', () => {
      g.yao[b.dataset.i] ^= 1;
      fig.classList.add('is-touched');
      replay(b, 'turning');
      stir(g, b);
      render(g, true);
    }));

    restore.addEventListener('click', () => {
      const moved = buttons.filter(b => g.yao[b.dataset.i] !== base[b.dataset.i]);
      g.yao = base.slice();
      render(g, true);
      moved.forEach((b, k) => setTimeout(() => replay(b, 'turning'), k * 70));
      // 「復」按完就藏起來了，焦點交給剛剛變回去的最上面那一爻
      if (document.activeElement === restore && moved[0]) moved[0].focus({ preventScroll: true });
    });

    render(g, false);
    return g;
  }).filter(Boolean);

  function render(g, animate) {
    const low = triOf(g.yao, 0), up = triOf(g.yao, 3);
    g.up = up;
    g.low = low;
    const [name, no] = KW[up * 8 + low];
    const changed = g.yao.some((v, i) => v !== g.base[i]);

    g.nameText.nodeValue = up === low ? name + '為' + XIANG[up] : XIANG[up] + XIANG[low] + name;
    g.no.textContent = '第' + cnNum(no) + '卦';
    g.seal.textContent = changed ? '之' : '本';
    g.kind.textContent = changed ? '變卦：' : '本卦：';
    g.fig.classList.toggle('is-changed', changed);

    g.buttons.forEach(b => {
      const i = b.dataset.i, yang = g.yao[i] === 1;
      b.dataset.yao = yang ? 'yang' : 'yin';
      b.classList.toggle('is-moved', g.yao[i] !== g.base[i]);
      b.setAttribute('aria-label', `${POS[i]}爻，${yang ? '陽' : '陰'}爻，按下變成${yang ? '陰' : '陽'}爻`);
    });

    if (animate) replay(g.reading, 'shifting');
    if (g === active) tint(g);
    if (reduceMotion && g === active) paint(g);
  }

  /* ── 氣：星空的上下卦色 ───────────────────────── */
  function tint(g) {
    if (!skyQi) return;
    skyQi.style.setProperty('--qi-up', `rgb(${QI[g.up].rgb})`);
    skyQi.style.setProperty('--qi-low', `rgb(${QI[g.low].rgb})`);
  }

  /* ── 氣：卦旁邊的微塵 ─────────────────────────── */
  function seed(g, m, fresh) {
    m.x = Math.random() * g.W;
    m.y = Math.random() * g.H;
    m.r = .5 + Math.pow(Math.random(), 2.2) * 1.5;
    m.a = (.5 - m.r * .1) * (.5 + Math.random() * .6);
    m.ph = Math.random() * 6.283;
    m.sd = Math.random() * 6.283;
    m.life = fresh ? 1 : 0;          // 重生的從 0 淡入，才不會憑空冒出來
    m.vx = m.vx || 0;
    m.vy = m.vy || 0;
    m.c = m.c || QI[g.low].rgb.slice();
    return m;
  }

  function sizeCanvas(g) {
    const cv = g.canvas;
    const w = cv.clientWidth, h = cv.clientHeight;
    if (!w || !h) return false;
    const r = Math.min(window.devicePixelRatio || 1, 2);
    if (!g.ctx) g.ctx = cv.getContext('2d');
    if (!g.ctx) return false;
    if (w !== g.W || h !== g.H) {
      cv.width = Math.round(w * r);
      cv.height = Math.round(h * r);
      g.ctx.setTransform(r, 0, 0, r, 0, 0);
      g.W = w;
      g.H = h;
      const want = Math.max(14, Math.min(40, Math.round(w * h / 1000)));
      while (g.motes.length > want) g.motes.pop();
      while (g.motes.length < want) g.motes.push(seed(g, {}, true));
      g.motes.forEach(m => { if (m.x > w || m.y > h) seed(g, m, true); });
    }
    return true;
  }

  function step(g, dt) {
    const qu = QI[g.up], ql = QI[g.low];
    const k = Math.min(1, dt * .8);
    for (const m of g.motes) {
      // 上半跟上卦走、下半跟下卦走，中間一段慢慢交接（一刀切的話氣會黏成一條線）
      let t = (m.y / g.H - .38) / .24;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const s = t * t * (3 - 2 * t);
      const mix = (a, b) => a + (b - a) * s;
      m.vx += (mix(qu.vx, ql.vx) - m.vx) * k;
      m.vy += (mix(qu.vy, ql.vy) - m.vy) * k;
      for (let c = 0; c < 3; c++) m.c[c] += (mix(qu.rgb[c], ql.rgb[c]) - m.c[c]) * k;
      const sway = mix(qu.sway, ql.sway);
      m.ph += mix(qu.freq, ql.freq) * dt;
      m.x += (m.vx + Math.sin(m.ph + m.sd) * sway + (Math.random() - .5) * 3) * dt;
      m.y += (m.vy + Math.cos(m.ph * .7 + m.sd) * sway * .4 + (Math.random() - .5) * 3) * dt;
      if (m.life < 1) m.life = Math.min(1, m.life + dt * .8);
      if (m.x < -8 || m.x > g.W + 8 || m.y < -8 || m.y > g.H + 8) seed(g, m, false);
    }
  }

  function paint(g) {
    if (!g.ctx || !g.W) return;
    const ctx = g.ctx;
    ctx.clearRect(0, 0, g.W, g.H);
    for (const m of g.motes) {
      const rgb = (m.c[0] | 0) + ',' + (m.c[1] | 0) + ',' + (m.c[2] | 0) + ',';
      const a = m.a * m.life;
      ctx.fillStyle = 'rgba(' + rgb + (a * .16).toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(m.x, m.y, m.r * 2.8, 0, 6.283); ctx.fill();
      ctx.fillStyle = 'rgba(' + rgb + a.toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, 6.283); ctx.fill();
    }
  }

  // 點下去的那一爻散出一小撮氣，再被當下的卦帶走
  function stir(g, b) {
    if (!g.W) return;
    const rb = b.getBoundingClientRect(), rc = g.canvas.getBoundingClientRect();
    const x = rb.left + rb.width / 2 - rc.left, y = rb.top + rb.height / 2 - rc.top;
    g.motes
      .map(m => [(m.x - x) ** 2 + (m.y - y) ** 2, m])
      .sort((p, q) => q[0] - p[0])
      .slice(0, 6)
      .forEach(([, m]) => {
        m.x = x + (Math.random() - .5) * rb.width * .8;
        m.y = y + (Math.random() - .5) * 8;
        m.vx = (Math.random() - .5) * 60;
        m.vy = (Math.random() - .5) * 36;
        m.life = 1;
      });
    if (reduceMotion) paint(g);
  }

  /* ── 現在該讓哪一卦動起來 ─────────────────────── */
  let raf = 0, last = 0;

  function frame(now) {
    raf = 0;
    if (!active || document.hidden) return;
    const dt = Math.min(.05, (now - last) / 1000 || .016);
    last = now;
    step(active, dt);
    paint(active);
    raf = requestAnimationFrame(frame);
  }

  function loop() {
    const want = !reduceMotion && active && active.ctx && !document.hidden;
    if (want && !raf) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    } else if (!want && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  }

  const ro = 'ResizeObserver' in window
    ? new ResizeObserver(() => { if (active && sizeCanvas(active) && reduceMotion) paint(active); })
    : null;

  function sync() {
    const open = sky.classList.contains('on') && sky.dataset.view === 'detail';
    const cur = open ? guas.find(g => g.host && g.host.classList.contains('is-current')) || null : null;
    if (cur !== active) {
      if (ro && active) ro.unobserve(active.canvas);
      active = cur;
      if (active) {
        sizeCanvas(active);
        if (ro) ro.observe(active.canvas);
        tint(active);
        paint(active);
      }
    }
    if (skyQi) skyQi.classList.toggle('is-on', !!active);
    loop();
  }

  // script-e.js 換段落、回總覽、返回進場時，改的就是這幾個屬性
  const mo = new MutationObserver(sync);
  mo.observe(sky, { attributes: true, attributeFilter: ['class', 'data-view'] });
  guas.forEach(g => { if (g.host) mo.observe(g.host, { attributes: true, attributeFilter: ['class'] }); });
  document.addEventListener('visibilitychange', loop);
  sync();   // 網址帶 #… 直接打開某段的話，script-e.js 已經先切好了
})();
