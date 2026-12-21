// 自己診断 数学A 学年末考査対策(R8・4科)のデータ
// 画面と動きは common/shindan.js。このファイルには「マスと型の対応・類題の作り方・ヒントの文」だけを書く。
// 仕様: 自己診断_数学A学年末_仕様.md
// 式は $…$ の中に LaTeX で書く(表示は KaTeX。日本語はふつうの文字、数え方の数字「3つ」「4個」もふつうの文字)。
(function (root) {
  'use strict';

  // ===== 設定(1か所だけ) =====
  const SLIDE_BASE = 'https://t-immr9.github.io/kousa-taisaku/suuA/';
  const SLIDE_FILE = '07_gakunenmatsu_slide.html';   // 解き方スライドのファイル名

  // ===== 整数の道具 =====
  const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
  const lcm = (a, b) => a / gcd(a, b) * b;
  const divisors = n => { const d = []; for (let i = 1; i <= n; i++) if (n % i === 0) d.push(i); return d; };
  function factor(n) { const f = []; for (let p = 2; n > 1; p++) { let e = 0; while (n % p === 0) { n /= p; e++; } if (e) f.push([p, e]); } return f; }
  const isPrime = n => { if (n < 2) return false; for (let p = 2; p * p <= n; p++) if (n % p === 0) return false; return true; };
  function euclid(a, b) { const s = []; while (b) { s.push([a, b, Math.floor(a / b), a % b]); [a, b] = [b, a % b]; } return s; }

  // ===== 式の書き方(LaTeX) =====
  const pw = (p, e) => (e > 1 ? `${p}^{${e}}` : `${p}`);
  const ftex = f => f.map(([p, e]) => pw(p, e)).join('\\times ');
  const list = a => a.join(',\\ ');
  const par = v => (v < 0 ? `(${v})` : `${v}`);
  const lhs = (a, b) => `${a}x${b < 0 ? '-' : '+'}${Math.abs(b)}y`;
  const xm = (name, v) => (v === 0 ? name : v > 0 ? `${name}-${v}` : `${name}+${-v}`);
  const lk = (c, v) => `${c === 1 ? '' : c === -1 ? '-' : c}k${v > 0 ? '+' + v : v < 0 ? v : ''}`;
  const eqT = ([A, B, q, r]) => `$${A}=${B}\\times${q}+${r}$`;
  const remT = ([A, B, q, r]) => `$${r}=${A}-${B}\\times${q}$`;
  const KANA = ['ア', 'イ', 'ウ', 'エ', 'オ'];

  // ===== 出さない数値 =====
  // プリント(対策プリント 大問1〜9)の数値。2つの数の組は順番を問わない。方程式は x の係数と y の係数の大きさ(符号は問わない)
  const PRINT = {
    pairs: [[18, 30], [36, 48], [28, 42], [20, 32], [8, 12], [6, 15], [10, 14], [9, 12], [14, 21],
      [72, 120], [84, 126], [90, 150], [108, 180], [56, 140],
      [187, 68], [279, 217], [221, 91], [323, 221],
      [18, 42], [24, 60], [391, 323], [667, 551], [1147, 851], [1517, 1189], [851, 629], [1309, 1001],
      [9, 16], [15, 28], [253, 140], [12, 25], [26, 39], [20, 21], [506, 437], [10, 21], [33, 55], [27, 64], [143, 91], [323, 180]],
    singles: [390, 770, 1155, 546, 714],
    eqs: [[3, -2], [2, 5], [4, -3], [5, -3], [3, 7], [5, 2], [4, 7], [7, -5], [3, -11], [2, 9], [8, -3],
      [26, 11], [38, 27], [53, 37], [41, 29], [45, 32], [47, 35]],
  };
  // 解き方スライドの知識スライドで使った例の数値
  const EXAMPLE = {
    pairs: [[4, 10], [40, 100], [133, 57], [589, 403], [35, 52], [8, 35]],
    singles: [66],
    eqs: [[3, 4], [23, 10]],
    inType: { A: [40] },   // 型Aの例「40 の約数」: 型Aでは 40 を使わない
  };
  const pk = (a, b) => [a, b].sort((x, y) => x - y).join(',');
  const ek = (a, b) => a + ',' + Math.abs(b);
  const BAN = {
    pairs: new Set([...PRINT.pairs, ...EXAMPLE.pairs].map(([a, b]) => pk(a, b))),
    singles: new Set([...PRINT.singles, ...EXAMPLE.singles]),
    eqs: new Set([...PRINT.eqs, ...EXAMPLE.eqs].map(([a, b]) => ek(a, b))),
  };
  const banPair = (a, b, t) => BAN.pairs.has(pk(a, b)) || ((EXAMPLE.inType[t] || []).some(n => n === a || n === b));
  const banEq = (a, b) => BAN.eqs.has(ek(a, b));

  // ===== 乱数 =====
  const ri = (rng, lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
  const pick = (rng, a) => a[Math.floor(rng() * a.length)];

  // ===== 1次不定方程式の部品 =====
  // 係数の小さい文字について解いた式
  function solved(a, b) {
    const B = Math.abs(b);
    if (B <= a) return { v: 'y', tex: b > 0 ? `y=\\dfrac{1-${a}x}{${b}}` : `y=\\dfrac{${a}x-1}{${B}}` };
    return { v: 'x', tex: b > 0 ? `x=\\dfrac{1-${b}y}{${a}}` : `x=\\dfrac{1+${B}y}{${a}}` };
  }
  // 0, 1, −1, 2, −2, … を代入して、整数解を1つ見つける
  function findOne(a, b) {
    const s = solved(a, b);
    for (let i = 0; i < 40; i++) {
      const t = i % 2 ? (i + 1) / 2 : -i / 2;   // 0, 1, −1, 2, −2, …
      if (s.v === 'y') { const n = 1 - a * t; if (n % b === 0) return { s, sub: 'x', val: t, x: t, y: n / b }; }
      else { const n = 1 - b * t; if (n % a === 0) return { s, sub: 'y', val: t, x: n / a, y: t }; }
    }
    throw new Error('findOne ' + a + ',' + b);
  }
  // (イ) 整数解をすべて(解き方スライドと同じ書き方)
  function allSol(a, b, x0, y0) {
    const B = Math.abs(b), s = b < 0 ? '-' : '+', ry = b > 0 ? -a : a;
    return {
      lines: [
        `$${lhs(a, b)}=1$　…①`,
        `$${a}\\cdot${par(x0)}${s}${B}\\cdot${par(y0)}=1$　…②`,
        `①−②　$${a}(${xm('x', x0)})${s}${B}(${xm('y', y0)})=0$`,
        `$${a}(${xm('x', x0)})=${b > 0 ? '-' : ''}${B}(${xm('y', y0)})$`,
        `$${a}$ と $${B}$ は互いに素なので　$${xm('x', x0)}=${B}k$　($k$ は整数)`,
        `代入して　$${a}\\cdot${B}k=${b > 0 ? '-' : ''}${B}(${xm('y', y0)})$　より　$${xm('y', y0)}=${ry}k$`,
      ],
      ans: `$x=${lk(B, x0)},\\ y=${lk(ry, y0)}$　($k$ は整数)`,
      correct: { xa: B, xb: x0, ya: ry, yb: y0 },
    };
  }
  // 互除法を逆にたどる(ax + by = 1 の整数解を1つ。解き方スライドと同じ書き方)
  function backSub(a, b) {
    const steps = []; let A = a, B = b;
    for (;;) { const q = Math.floor(A / B), r = A % B; steps.push([A, B, q, r]); if (r === 1) break; if (r === 0) return null; A = B; B = r; }
    const n = steps.length;
    const body = t => (t.g ? `(${t.g[0]}-${t.g[1]}\\times${t.g[2]})${Math.abs(t.c) === 1 ? '' : '\\times' + Math.abs(t.c)}` : `${t.n}${Math.abs(t.c) === 1 ? '' : '\\times' + Math.abs(t.c)}`);
    const expr = ts => ts.map((t, i) => (t.c < 0 ? '-' : i ? '+' : '') + body(t)).join('');
    const val = ts => ts.reduce((s, t) => s + (t.g ? t.g[0] - t.g[1] * t.g[2] : t.n) * t.c, 0);
    const [A0, B0, q0] = steps[n - 1];
    let ts = [{ n: A0, c: 1 }, { n: B0, c: -q0 }];
    const lines = [`$1=${A0}-${B0}\\times${q0}$`];
    for (let j = n - 1; j >= 1; j--) {
      const [Ap, Bp, qp] = steps[j - 1], Y = steps[j][1], X = steps[j][0];
      const sub = ts.map(t => (t.n === Y ? { g: [Ap, Bp, qp], c: t.c } : t));
      if (val(sub) !== 1) throw new Error('backSub');
      lines.push(`$=${expr(sub)}$`);
      const u = ts.find(t => t.n === X).c, v = ts.find(t => t.n === Y).c;
      ts = [{ n: Ap, c: v }, { n: X, c: u - qp * v }].sort((s, t) => t.c - s.c);
      if (val(ts) !== 1) throw new Error('backSub');
      lines.push(`$=${expr(ts)}$`);
    }
    const x = ts.find(t => t.n === a).c, y = ts.find(t => t.n === b).c;
    return { steps, lines, x, y };
  }

  // ===== 候補の表(条件を満たす数値を先にすべて作っておく) =====
  const MN = [[2, 3], [2, 5], [3, 4], [3, 5], [4, 5]];   // 2 ≤ m < n ≤ 5 で互いに素
  const SMOOTH = []; for (let n = 2; n <= 200; n++) if (factor(n).every(([p]) => p <= 7)) SMOOTH.push(n);
  const CAND = {
    A: [], B: [], C: [], D: [], E: [], G: [], H: [], I: [], K: [],
  };
  for (let g = 2; g <= 14; g++) for (const [m, n] of MN) { const a = g * m, b = g * n; if (b <= 60 && !banPair(a, b, 'A')) CAND.A.push({ a, b, g, m, n }); }
  // 型B:m, n は 2〜6 で互いに素(m < n)、g は 2〜9、最小公倍数は 120 以下(2026-12-21 先生の指示で広げた)
  const MN6 = []; for (let m = 2; m <= 6; m++) for (let n = m + 1; n <= 6; n++) if (gcd(m, n) === 1) MN6.push([m, n]);
  for (let g = 2; g <= 9; g++) for (const [m, n] of MN6) { const a = g * m, b = g * n; if (g * m * n <= 120 && !banPair(a, b, 'B')) CAND.B.push({ a, b, g, m, n }); }
  for (const a of SMOOTH) for (const b of SMOOTH) {
    if (a >= b || b % a === 0) continue;   // 片方がもう片方の倍数のときは出さない(素因数をそろえる意味がうすい)
    const g = gcd(a, b), l = lcm(a, b);
    if (g >= 20 && g <= 50 && l <= 600 && !banPair(a, b, 'C')) CAND.C.push({ a, b });
  }
  for (const g of [13, 17, 19, 23, 29, 31]) for (const q1 of [1, 2]) for (const q2 of [1, 2, 3]) for (let q3 = 2; q3 <= 6; q3++) {
    const r1 = g * q3, b = r1 * q2 + g, a = b * q1 + r1;
    if (b >= 60 && a <= 400 && !banPair(a, b, 'D')) CAND.D.push({ a, b, g, q1, q2, q3, r1 });
  }
  const PR11 = [11, 13, 17, 19, 23, 29, 31, 37];
  for (const g of [13, 17, 19, 23, 29, 31, 37, 41, 43, 77]) for (const p of PR11) for (const q of PR11) {
    if (p <= q) continue;
    const a = g * p, b = g * q, n = euclid(a, b).length;
    if (a <= 1600 && n >= 3 && n <= 5 && !banPair(a, b, 'E')) CAND.E.push({ a, b, g, p, q });
  }
  {
    // 型G:2〜19 の素数から異なる4つ(11 以上を1つ以上)、n は 3000 以下(2026-12-21 先生の指示で広げた)
    const P8 = [2, 3, 5, 7, 11, 13, 17, 19], L8 = P8.length;
    for (let i = 0; i < L8; i++) for (let j = i + 1; j < L8; j++) for (let k = j + 1; k < L8; k++) for (let l = k + 1; l < L8; l++) {
      const ps = [P8[i], P8[j], P8[k], P8[l]], n = ps.reduce((m, p) => m * p, 1);
      if (n <= 3000 && ps.some(p => p >= 11) && !BAN.singles.has(n)) CAND.G.push({ n, ps });
    }
  }
  // 型H:a は 2〜7、b は 2〜9(2026-12-21 先生の指示で広げた)
  for (let a = 2; a <= 7; a++) for (let B = 2; B <= 9; B++) for (const b of [B, -B]) if (gcd(a, B) === 1 && !banEq(a, b)) CAND.H.push({ a, b });
  for (let a = 2; a <= 11; a++) for (let B = 2; B <= 11; B++) for (const b of [B, -B]) if (gcd(a, B) === 1 && !banEq(a, b)) CAND.I.push({ a, b });
  for (let a = 12; a <= 60; a++) for (let b = 11; b < a; b++) {
    if (gcd(a, b) !== 1 || banEq(a, b)) continue;
    const bs = backSub(a, b);
    if (bs && bs.steps.length >= 3 && bs.steps.length <= 4 && Math.abs(bs.x) <= 15) CAND.K.push({ a, b });
  }
  // 型Fの部品
  const PF = [7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83];
  const SEMI = []; for (let i = 0; i < PF.length; i++) for (let j = i + 1; j < PF.length; j++) { const n = PF[i] * PF[j]; if (n >= 100 && n <= 600) SEMI.push(n); }

  // ===== 型 =====
  const T = {};

  T.A = {
    name: '約数・公約数・最大公約数', prereq: [],
    gen(rng) {
      const { a, b, g } = pick(rng, CAND.A), cd = divisors(g);
      const pairs = n => `$${n}=` + divisors(n).filter(d => d * d <= n).map(d => `${d}\\times${n / d}`).join('=') + '$';
      return {
        data: { a, b, g },
        text: `$${a},\\ ${b}$ について、(ア) それぞれの正の約数をすべて　(イ) 正の公約数をすべて　(ウ) 最大公約数　を求めよ。`,
        note: '(ア)(イ) は「答えを見る」で自分で確かめる。(ウ) を入力する。',
        reveal: { label: '(ア)(イ) の答えを見る', lines: [`(ア) $${a}$：$${list(divisors(a))}$`, `　　 $${b}$：$${list(divisors(b))}$`, `(イ) $${list(cd)}$`] },
        form: [['(ウ) 最大公約数', { f: 'g' }]],
        correct: { g },
        hint1: 'それぞれの数の約数を、かけてその数になる2つの数(ペア)で書き出す。両方にある数のうち、いちばん大きい数が最大公約数。',
        steps: [pairs(a), pairs(b), `公約数(両方にある数)：$${list(cd)}$`, `いちばん大きい公約数：$${g}$`],
        ans: `最大公約数 $${g}$`,
      };
    },
    judge: (p, v) => v.g === p.correct.g,
  };

  T.B = {
    name: '最小公倍数', prereq: ['A'],
    gen(rng) {
      const { a, b } = pick(rng, CAND.B), l = lcm(a, b), steps = [];
      for (let k = 1; ; k++) { const m = b * k; steps.push(`$${b}\\times${k}=${m}$　→　$${a}$ で割り切れ${m % a ? 'ない' : 'る'}`); if (m % a === 0) break; }
      steps.push(`最小公倍数：$${l}$`);
      return {
        data: { a, b, l },
        text: `$${a},\\ ${b}$ の最小公倍数を求めよ。`,
        form: [['最小公倍数', { f: 'l' }]],
        correct: { l },
        hint1: `大きいほうの $${b}$ の倍数を小さい順に書き、$${a}$ で割り切れるかを調べる。`,
        steps, ans: `最小公倍数 $${l}$`,
      };
    },
    judge: (p, v) => v.l === p.correct.l,
  };

  T.C = {
    name: '素因数分解で最大公約数・最小公倍数', prereq: [],
    gen(rng) {
      const { a, b } = pick(rng, CAND.C), fa = factor(a), fb = factor(b), g = gcd(a, b), l = lcm(a, b);
      const ps = [...new Set([...fa, ...fb].map(x => x[0]))].sort((x, y) => x - y);
      const e = (f, p) => (f.find(x => x[0] === p) || [p, 0])[1];
      const G = ps.map(p => [p, Math.min(e(fa, p), e(fb, p))]).filter(x => x[1]), X = ps.map(p => [p, Math.max(e(fa, p), e(fb, p))]);
      return {
        data: { a, b, g, l },
        text: `$${a},\\ ${b}$ を素因数分解して、最大公約数と最小公倍数を求めよ。`,
        form: [['最大公約数', { f: 'g' }], ['最小公倍数', { f: 'l' }]],
        correct: { g, l },
        hint1: '2つの数を素因数分解する(小さい素数で割れるだけ割る)。同じ素数を縦にそろえて、指数をくらべる。',
        steps: [`$${a}=${ftex(fa)},\\ ${b}=${ftex(fb)}$`,
          `最大公約数：共通な素数を、指数の小さいほうで　$${ftex(G)}=${g}$`,
          `最小公倍数：すべての素数を、指数の大きいほうで　$${ftex(X)}=${l}$`],
        ans: `最大公約数 $${g}$、最小公倍数 $${l}$`,
      };
    },
    judge: (p, v) => v.g === p.correct.g && v.l === p.correct.l,
  };

  T.D = {
    name: '互除法の穴うめ', prereq: [],
    gen(rng) {
      const { a, b, g, q1, q2, q3, r1 } = pick(rng, CAND.D);
      return {
        data: { a, b, g, q1, q2, q3, r1 },
        text: `$${a}$ と $${b}$ の最大公約数を互除法で求める。[　] に数を入れよ。`,
        form: [
          ['①', `$${a}=${b}\\times$`, { f: 'q1' }, '$+$', { f: 'r1' }],
          ['②', `$${b}=$`, { f: 'r1b' }, `$\\times${q2}+$`, { f: 'g1' }],
          ['③', { f: 'r1c' }, '$=$', { f: 'g2' }, '$\\times$', { f: 'q3' }, '$+0$'],
          ['よって', { f: 'g3' }, 'が求める最大公約数'],
        ],
        correct: { q1, r1, r1b: r1, g1: g, r1c: r1, g2: g, q3, g3: g },
        hint1: `まず $${a}$ を $${b}$ で割り、商と余りを出す。`,
        steps: [...euclid(a, b).map(eqT), `余りが $0$ になったときの割る数 $${g}$ が最大公約数`],
        ans: `① $${q1},\\ ${r1}$　② $${r1},\\ ${g}$　③ $${r1},\\ ${g},\\ ${q3}$　最大公約数 $${g}$`,
      };
    },
    judge: (p, v) => Object.keys(p.correct).every(k => v[k] === p.correct[k]),
  };

  T.E = {
    name: '互除法で最大公約数', prereq: ['D'],
    gen(rng) {
      // 公約数 77 のような合成数は「まれに」:候補の中で 77 の問題は 20 回に 1 回くらいだけ選ぶ
      const pool = rng() < 0.05 ? CAND.E.filter(c => c.g === 77) : CAND.E.filter(c => c.g !== 77);
      const { a, b, g } = pick(rng, pool), s = euclid(a, b);
      return {
        data: { a, b, g, n: s.length },
        text: `$${a},\\ ${b}$ の最大公約数を求めよ。`,
        form: [['最大公約数', { f: 'g' }]],
        correct: { g },
        hint1: `まず大きい数を小さい数で割る($${a}\\div${b}$)。そのあとは「割る数 ÷ 余り」をくり返す(互除法)。`,
        steps: [...s.map(eqT), `余りが $0$ になったときの割る数 $${g}$ が最大公約数`],
        ans: `最大公約数 $${g}$`,
      };
    },
    judge: (p, v) => v.g === p.correct.g,
  };

  T.F = {
    name: '互いに素を選ぶ', prereq: ['E'],
    gen(rng) {
      const k = ri(rng, 2, 3), co = new Set();
      while (co.size < k) co.add(ri(rng, 0, 4));
      const used = new Set(), items = [];
      for (let i = 0; i < 5; i++) {
        const want = co.has(i);
        let a, b;
        for (let t = 0; ; t++) {
          if (i < 3) { a = ri(rng, 6, 63); b = ri(rng, a + 1, 64); if (isPrime(a) || isPrime(b) || b % a === 0) continue; }
          else { a = pick(rng, SEMI); b = pick(rng, SEMI); if (a === b) continue; if (a < b) [a, b] = [b, a]; }
          if ((gcd(a, b) === 1) !== want || banPair(a, b, 'F') || used.has(pk(a, b))) continue;
          break;
        }
        used.add(pk(a, b));
        items.push({ k: KANA[i], a, b, g: gcd(a, b) });
      }
      const sel = items.filter(c => c.g === 1).map(c => c.k);
      const how = c => {
        const n1 = c.a < c.b ? c.a : c.b, n2 = n1 === c.a ? c.b : c.a, ps = factor(n1).map(x => x[0]), hit = ps.filter(p => n2 % p === 0);
        return `${c.k}　$${n1}=${ftex(factor(n1))}$　→　$${n2}$ は ` + (hit.length ? `$${list(hit)}$ で割り切れる(最大公約数 $${c.g}$)　→　×` : `$${list(ps)}$ で割り切れない(最大公約数 $1$)　→　○`);
      };
      return {
        data: { items },
        text: '次のア〜オの2つの自然数のうち、互いに素であるものをすべて選べ。',
        choices: items.map(c => ({ k: c.k, tex: `$${c.a},\\ ${c.b}$` })),
        correct: { sel },
        hint1: '1組ずつ最大公約数を調べ、1 なら互いに素。小さいほうを素因数分解して、その素数でもう片方が割り切れるか調べるとよい。',
        steps: items.map(how),
        ans: `互いに素：${sel.join('，')}`,
      };
    },
    judge: (p, v) => Array.isArray(v.sel) && v.sel.length === p.correct.sel.length && p.correct.sel.every(k => v.sel.includes(k)),
  };

  T.G = {
    name: '互いに素な数の個数', prereq: ['C'],
    gen(rng) {
      const { n, ps } = pick(rng, CAND.G), rest = [];
      for (let m = 2; m <= 20; m++) if (ps.every(p => m % p)) rest.push(m);
      return {
        data: { n, ps, c: rest.length },
        text: `$2$ 以上 $20$ 以下の自然数のうち、$${n}$ と互いに素であるものは何個あるか。`,
        form: [['', { f: 'c' }, '個']],
        correct: { c: rest.length },
        hint1: `$${n}$ を素因数分解し、$2$〜$20$ の数から、その素数の倍数を消す。`,
        steps: [`$${n}=${ps.join('\\times ')}$`, `$2$〜$20$ から $${list(ps)}$ の倍数を消す`, `残った数：$${list(rest)}$`, `${rest.length} 個`],
        ans: `${rest.length} 個`,
      };
    },
    judge: (p, v) => v.c === p.correct.c,
  };

  // 整数解を1つ見つけるまでの行(H・I・J で共通)
  const oneLines = (a, b, o) => [`係数の小さい $${o.s.v}$ について解く　$${o.s.tex}$`, `$${o.sub}=${o.val}$ を代入すると　$${o.sub === 'x' ? 'y' : 'x'}=${o.sub === 'x' ? o.y : o.x}$　(整数)`];
  const HINT_ONE = '係数の小さい文字について解き、$0,\\ 1,\\ -1,\\ 2,\\ \\cdots$ を代入して、整数になる組を見つける。';

  T.H = {
    name: '整数解を3つ', prereq: [],
    gen(rng) {
      const { a, b } = pick(rng, CAND.H), o = findOne(a, b), B = Math.abs(b);
      const t = b > 0 ? 1 : -1, sol = [[o.x, o.y], [o.x + t * b, o.y - t * a], [o.x + 2 * t * b, o.y - 2 * t * a]];
      const sh = b > 0 ? `$x$ を $${B}$ 増やし、$y$ を $${a}$ 減らす` : `$x$ を $${B}$、$y$ を $${a}$ ずつ増やす`;
      return {
        data: { a, b },
        text: `方程式 $${lhs(a, b)}=1$ の整数解を3つ求めよ。`,
        form: [1, 2, 3].map(i => [`${i}組目　$x=$`, { f: 'x' + i }, '$,\\ y=$', { f: 'y' + i }]),
        correct: { x1: sol[0][0], y1: sol[0][1], x2: sol[1][0], y2: sol[1][1], x3: sol[2][0], y3: sol[2][1] },
        hint1: HINT_ONE + '1組見つけたら、$x$ は $y$ の係数の分、$y$ は $x$ の係数の分ずらす。',
        steps: [...oneLines(a, b, o), `${sh}と、ほかの解になる`, sol.map(([x, y]) => `$(${x},\\ ${y})$`).join('　')],
        ans: sol.map(([x, y]) => `$x=${x},\\ y=${y}$`).join('　') + '　など',
      };
    },
    judge(p, v) {
      const { a, b } = p.data, s = [1, 2, 3].map(i => [v['x' + i], v['y' + i]]);
      if (!s.every(([x, y]) => Number.isInteger(x) && Number.isInteger(y) && a * x + b * y === 1)) return false;
      return new Set(s.map(q => q.join(','))).size === 3;
    },
  };

  T.I = {
    name: '整数解を1つ', prereq: ['H'],
    gen(rng) {
      const { a, b } = pick(rng, CAND.I), o = findOne(a, b);
      return {
        data: { a, b },
        text: `方程式 $${lhs(a, b)}=1$ の整数解を1つ求めよ。`,
        form: [['$x=$', { f: 'x' }, '$,\\ y=$', { f: 'y' }]],
        correct: { x: o.x, y: o.y },
        hint1: HINT_ONE,
        steps: oneLines(a, b, o),
        ans: `$x=${o.x},\\ y=${o.y}$　など(代入して $1$ になれば○)`,
      };
    },
    judge: (p, v) => Number.isInteger(v.x) && Number.isInteger(v.y) && p.data.a * v.x + p.data.b * v.y === 1,
  };

  // 整数解をすべて:J と L で同じ入力と判定
  const FORM_ALL = [['$x=$', { f: 'xa' }, '$k+$', { f: 'xb' }], ['$y=$', { f: 'ya' }, '$k+$', { f: 'yb' }]];
  const NOTE_ALL = 'ひく数のときは − を付けて入力する(例:$2k-1$ は $2$ と $-1$)。';
  function judgeAll(p, v) {
    const { a, b } = p.data;   // a x + b y = 1(b は符号込み)
    if (![v.xa, v.xb, v.ya, v.yb].every(Number.isInteger)) return false;
    const coef = (v.xa === b && v.ya === -a) || (v.xa === -b && v.ya === a);
    return coef && a * v.xb + b * v.yb === 1;
  }

  T.J = {
    name: '整数解をすべて', prereq: ['I'],
    gen(rng) {
      const { a, b } = pick(rng, CAND.I), o = findOne(a, b), r = allSol(a, b, o.x, o.y);
      return {
        data: { a, b },
        text: `方程式 $${lhs(a, b)}=1$ の整数解をすべて求めよ。`,
        note: NOTE_ALL,
        form: FORM_ALL,
        correct: r.correct,
        hint1: `まず整数解を1つ見つける。$${a}\\times${par(o.x)}${b < 0 ? '-' : '+'}${Math.abs(b)}\\times${par(o.y)}=1$ のように、見つけた組を入れた式を作り、もとの式から引く。`,
        steps: [`整数解の1つ：$x=${o.x},\\ y=${o.y}$`, ...r.lines],
        ans: r.ans + '(ほかの形でも、正しければ○)',
      };
    },
    judge: judgeAll,
  };

  T.K = {
    name: '互除法の逆算で整数解を1つ', prereq: ['E'],
    gen(rng) {
      const { a, b } = pick(rng, CAND.K), bs = backSub(a, b);
      return {
        data: { a, b, n: bs.steps.length, x: bs.x, y: bs.y },
        text: `互除法を利用して、方程式 $${a}x+${b}y=1$ の整数解を1つ求めよ。`,
        form: [['$x=$', { f: 'x' }, '$,\\ y=$', { f: 'y' }]],
        correct: { x: bs.x, y: bs.y },
        hint1: ['余りが $1$ になるまで互除法：', ...bs.steps.map(eqT)],
        hint2: ['余りを「＝」の形に直す：', ...bs.steps.map(remT), 'いちばん下の $1=$ の式に、上の式を下から順に代入する'],
        steps: [...bs.lines, `よって　$${a}\\times${par(bs.x)}+${b}\\times${par(bs.y)}=1$`],
        ans: `$x=${bs.x},\\ y=${bs.y}$　など(代入して $1$ になれば○)`,
      };
    },
    judge: (p, v) => Number.isInteger(v.x) && Number.isInteger(v.y) && p.data.a * v.x + p.data.b * v.y === 1,
  };

  T.L = {
    name: '互除法の逆算で整数解をすべて', prereq: ['K', 'J'],
    gen(rng) {
      const { a, b } = pick(rng, CAND.K), bs = backSub(a, b), r = allSol(a, b, bs.x, bs.y);
      return {
        data: { a, b, n: bs.steps.length, x: bs.x, y: bs.y },
        text: `互除法を利用して、方程式 $${a}x+${b}y=1$ の整数解をすべて求めよ。`,
        note: NOTE_ALL,
        form: FORM_ALL,
        correct: r.correct,
        hint1: 'まず互除法を逆にたどって、整数解を1つ見つける。そのあとは「整数解をすべて」と同じ。',
        steps: [`互除法を逆にたどると　$${a}\\times${par(bs.x)}+${b}\\times${par(bs.y)}=1$`, ...r.lines],
        ans: r.ans + '(ほかの形でも、正しければ○)',
      };
    },
    judge: judgeAll,
  };

  // ヒント2 は、書いていなければ「途中式の1行目」
  for (const id of Object.keys(T)) { T[id].id = id; T[id].slide = 'kata' + id; }

  // 作った問題を答えで確かめてから出す
  function make(id, rng) {
    rng = rng || Math.random;
    for (let i = 0; i < 50; i++) {
      const p = T[id].gen(rng);
      p.type = id;
      if (!p.hint2) p.hint2 = p.steps[0];
      if (T[id].judge(p, p.correct)) return p;
    }
    throw new Error('問題を作れない: ' + id);
  }

  // ===== マス(全63)と型 =====
  const CELLS = [];
  const add = (q, labels, type) => labels.forEach(l => CELLS.push({ id: `${q}-${l}`, q, label: l, type }));
  const nums = (from, to) => { const a = []; for (let i = from; i <= to; i++) a.push(`(${i})`); return a; };
  add(1, nums(1, 4), 'A'); add(1, nums(5, 9), 'B');
  add(2, nums(1, 5), 'C');
  add(3, nums(1, 4), 'D');
  add(4, nums(1, 2), 'A'); add(4, nums(3, 8), 'E');
  add(5, nums(1, 3), 'F');
  add(6, nums(1, 5), 'G');
  add(7, nums(1, 5), 'H');
  for (let i = 1; i <= 6; i++) { add(8, [`(${i})ア`], 'I'); add(8, [`(${i})イ`], 'J'); }
  for (let i = 1; i <= 6; i++) { add(9, [`(${i})ア`], 'K'); add(9, [`(${i})イ`], 'L'); }

  const DATA = {
    id: '3A-R8-gakunenmatsu',
    title: '数学A 学年末考査対策 自己診断',
    subject: '3年 数学A 学年末考査対策(4科)プリント',
    storageKey: 'shindan:3A-R8-gakunenmatsu',
    slideBase: SLIDE_BASE, slideFile: SLIDE_FILE,
    questions: 9,
    cells: CELLS, types: T, make,
    // テスト用
    _: { PRINT, EXAMPLE, BAN, CAND, gcd, lcm, factor, isPrime, euclid, backSub, divisors },
  };
  if (typeof module === 'object' && module.exports) module.exports = DATA;
  else root.SHINDAN = DATA;
})(typeof window !== 'undefined' ? window : this);
