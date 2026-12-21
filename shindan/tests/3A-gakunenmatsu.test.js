// 自己診断(数学A 学年末)の自動テスト。仕様書「5. 確かめ」
// 実行:node shindan/tests/3A-gakunenmatsu.test.js(kousa-taisaku のフォルダで)
// プリントと知識スライドの数値は、データファイルとは別に、ここにもう一度書いて照合する(データの書きまちがいも見つけるため)
'use strict';
const path = require('path'), fs = require('fs');
const D = require('../3A-gakunenmatsu.data.js');
const katex = require('../common/katex/katex.min.js');

let fails = 0, checks = 0;
const ok = (c, msg) => { checks++; if (!c) { fails++; if (fails <= 40) console.log('  NG:', msg); } };

// ---- 乱数(毎回同じ問題で確かめられるように種を固定) ----
function rng32(seed) { return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---- 整数の道具(テスト用に別に書く) ----
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
const isPrime = n => { if (n < 2) return false; for (let p = 2; p * p <= n; p++) if (n % p === 0) return false; return true; };
const primeFactors = n => { const f = []; for (let p = 2; n > 1; p++) while (n % p === 0) { f.push(p); n /= p; } return f; };
const steps0 = (a, b) => { let n = 0; while (b) { [a, b] = [b, a % b]; n++; } return n; };          // 余りが 0 になるまでの段数
const steps1 = (a, b) => { let n = 0; for (;;) { const r = a % b; n++; if (r === 1) return n; if (r === 0) return -1; [a, b] = [b, r]; } };  // 余りが 1 になるまで

// ---- 出さない数値(対策プリント・解き方スライドの知識スライド) ----
const PRINT_PAIRS = [[18, 30], [36, 48], [28, 42], [20, 32], [8, 12], [6, 15], [10, 14], [9, 12], [14, 21], [72, 120], [84, 126], [90, 150], [108, 180], [56, 140],
  [187, 68], [279, 217], [221, 91], [323, 221], [18, 42], [24, 60], [391, 323], [667, 551], [1147, 851], [1517, 1189], [851, 629], [1309, 1001],
  [9, 16], [14, 21], [15, 28], [221, 91], [253, 140], [12, 25], [26, 39], [20, 21], [279, 217], [506, 437], [10, 21], [33, 55], [27, 64], [143, 91], [323, 180]];
const PRINT_SINGLES = [390, 770, 1155, 546, 714];
const PRINT_EQS = [[3, -2], [2, 5], [4, -3], [5, -3], [3, 7], [5, 2], [4, 7], [7, -5], [3, -11], [2, 9], [8, -3], [26, 11], [38, 27], [53, 37], [41, 29], [45, 32], [47, 35]];
const EX_PAIRS = [[4, 10], [40, 100], [133, 57], [589, 403], [35, 52], [8, 35]];
const EX_SINGLES = [66];
const EX_EQS = [[3, 4], [23, 10]];
const pk = (a, b) => [a, b].sort((x, y) => x - y).join(',');
const BADP = new Set([...PRINT_PAIRS, ...EX_PAIRS].map(([a, b]) => pk(a, b)));
const BADS = new Set([...PRINT_SINGLES, ...EX_SINGLES]);
const BADE = new Set([...PRINT_EQS, ...EX_EQS].map(([a, b]) => a + ',' + Math.abs(b)));
const freePair = (a, b) => !BADP.has(pk(a, b));
const freeEq = (a, b) => !BADE.has(a + ',' + Math.abs(b));

// ---- 表示(KaTeX で表示できるか) ----
function texOK(s, where) {
  String(s).split(/\$([^$]*)\$/).forEach((x, i) => {
    if (i % 2) { try { katex.renderToString('\\displaystyle ' + x, { throwOnError: true }); } catch (e) { ok(false, `KaTeX ${where}: ${x} :: ${e.message}`); } }
    else ok(!/[\\^_{}]/.test(x), `式の書き方が $ の外にある ${where}: ${x}`);
  });
}
function allText(p) {
  const out = [p.text, p.note, p.ans, ...[].concat(p.hint1), ...[].concat(p.hint2), ...p.steps];
  if (p.reveal) out.push(...p.reveal.lines);
  if (p.choices) out.push(...p.choices.map(c => c.tex));
  (p.form || []).forEach(r => r.forEach(x => typeof x === 'string' && out.push(x)));
  return out.filter(x => x != null);
}

// ---- 型ごとの条件 ----
const MN = new Set(['2,3', '2,5', '3,4', '3,5', '4,5']);
const COND = {
  A(p) { const { a, b, g } = p.data, m = a / g, n = b / g;
    return [Number.isInteger(m) && Number.isInteger(n) && MN.has(m + ',' + n), g >= 2 && g <= 14, a <= 60 && b <= 60, gcd(a, b) === g, a !== 40 && b !== 40, freePair(a, b)]; },
  // B・G・H は 2026-12-21 に広げた条件
  B(p) { const { a, b, l } = p.data, g = gcd(a, b), m = a / g, n = b / g;
    return [m >= 2 && m < n && n <= 6 && gcd(m, n) === 1, g >= 2 && g <= 9, l === g * m * n, l <= 120, freePair(a, b)]; },
  C(p) { const { a, b, g, l } = p.data, sm = n => primeFactors(n).every(q => q <= 7);
    return [sm(a) && sm(b), a <= 200 && b <= 200, g === gcd(a, b) && g >= 20 && g <= 50, l === a * b / g && l <= 600, freePair(a, b)]; },
  D(p) { const { a, b, g, q1, q2, q3, r1 } = p.data;
    return [isPrime(g) && g >= 13 && g <= 31, q1 >= 1 && q1 <= 2, q2 >= 1 && q2 <= 3, q3 >= 2 && q3 <= 6, b >= 60, a <= 400,
      a === b * q1 + r1 && b === r1 * q2 + g && r1 === g * q3, steps0(a, b) === 3, gcd(a, b) === g, freePair(a, b)]; },
  E(p) { const { a, b, g } = p.data, x = a / g, y = b / g;
    return [gcd(a, b) === g, (isPrime(g) && g >= 13 && g <= 43) || g === 77, isPrime(x) && isPrime(y) && x !== y && x >= 11 && x <= 37 && y >= 11 && y <= 37,
      Math.max(a, b) <= 1600, steps0(a, b) >= 3 && steps0(a, b) <= 5, freePair(a, b)]; },
  F(p) { const it = p.data.items, semi = n => { const f = primeFactors(n); return f.length === 2 && f[0] !== f[1]; };
    const co = it.filter(c => gcd(c.a, c.b) === 1).length;
    return [it.length === 5, it.slice(0, 3).every(c => c.a <= 64 && c.b <= 64), it.slice(3).every(c => c.a >= 100 && c.a <= 600 && c.b >= 100 && c.b <= 600 && semi(c.a) && semi(c.b)),
      co >= 2 && co <= 3, it.every(c => freePair(c.a, c.b)), new Set(it.map(c => pk(c.a, c.b))).size === 5]; },
  G(p) { const { n } = p.data, f = primeFactors(n), cnt = [...Array(19)].map((_, i) => i + 2).filter(m => gcd(m, n) === 1).length;
    return [f.length === 4 && new Set(f).size === 4, f.every(q => [2, 3, 5, 7, 11, 13, 17, 19].includes(q)), f.some(q => q >= 11), n <= 3000, p.correct.c === cnt, !BADS.has(n)]; },
  H(p) { const { a, b } = p.data; return [a >= 2 && a <= 7, Math.abs(b) >= 2 && Math.abs(b) <= 9, gcd(a, b) === 1, freeEq(a, b)]; },
  I(p) { const { a, b } = p.data; return [a >= 2 && a <= 11, Math.abs(b) >= 2 && Math.abs(b) <= 11, gcd(a, b) === 1, freeEq(a, b)]; },
  K(p) { const { a, b, x } = p.data, s = steps1(a, b);
    return [a >= 10 && a <= 60 && b >= 11 && b <= 99 && a > b, gcd(a, b) === 1, s >= 3 && s <= 4, Math.abs(x) <= 15, freeEq(a, b)]; },
};
COND.J = COND.I; COND.L = COND.K;

// ---- 判定(正解は○、まちがいは×) ----
function judgeTests(id, p) {
  const J = (v) => D.types[id].judge(p, v), c = p.correct;
  ok(J(c), `${id} 正解が○にならない ${JSON.stringify(p.data)}`);
  const { a, b } = p.data;
  switch (id) {
    case 'A': ok(!J({ g: c.g + 1 }), 'A まちがいが○'); break;
    case 'B': ok(!J({ l: c.l * 2 }), 'B まちがいが○'); break;
    case 'C': ok(!J({ g: c.g, l: c.l * 2 }) && !J({ g: c.g * 2, l: c.l }), 'C まちがいが○'); break;
    case 'D': ok(!J({ ...c, q3: c.q3 + 1 }) && !J({ ...c, g3: c.r1 }), 'D まちがいが○'); break;
    case 'E': ok(!J({ g: 1 }) && !J({ g: c.g * 2 }), 'E まちがいが○'); break;
    case 'F': ok(!J({ sel: c.sel.slice(1) }) && !J({ sel: ['ア', 'イ', 'ウ', 'エ', 'オ'] }), 'F まちがいが○'); break;
    case 'G': ok(!J({ c: c.c + 1 }), 'G まちがいが○'); break;
    case 'H': {
      ok(J({ x1: c.x3, y1: c.y3, x2: c.x1, y2: c.y1, x3: c.x2, y3: c.y2 }), 'H 順番を変えた正解が×');
      const x4 = c.x1 - 3 * b, y4 = c.y1 + 3 * a; ok(J({ ...c, x2: x4, y2: y4 }), 'H 別の正解が×');
      ok(!J({ ...c, x2: c.x1, y2: c.y1 }), 'H 同じ組が○'); ok(!J({ ...c, y3: c.y3 + 1 }), 'H 解でない組が○'); break;
    }
    case 'I': case 'K': {
      const x = p.correct.x, y = p.correct.y;
      for (const t of [-2, -1, 1, 5]) ok(J({ x: x + t * b, y: y - t * a }), `${id} 別の解が×`);
      ok(!J({ x: x + 1, y }), `${id} 解でないものが○`); ok(!J({ x: y, y: x }) || a * y + b * x === 1, `${id} x と y の入れかえが○`); break;
    }
    case 'J': case 'L': {
      // 別の特殊解から作った一般解、k の符号を逆にした形 → ○
      for (const t of [-3, -1, 1, 2, 4]) {
        const x0 = c.xb + t * b, y0 = c.yb - t * a;
        ok(J({ xa: c.xa, xb: x0, ya: c.ya, yb: y0 }), `${id} 別の特殊解が×`);
        ok(J({ xa: -c.xa, xb: x0, ya: -c.ya, yb: y0 }), `${id} k の符号を逆にした形が×`);
      }
      // 係数がずれたもの・定数が解でないもの → ×
      ok(!J({ ...c, xa: c.xa + 1 }), `${id} x の係数ずれが○`);
      ok(!J({ ...c, ya: c.ya - 1 }), `${id} y の係数ずれが○`);
      ok(!J({ ...c, xa: 2 * c.xa, ya: 2 * c.ya }), `${id} 係数2倍が○`);
      ok(!J({ ...c, xa: c.ya, ya: c.xa }), `${id} 係数の入れかえが○`);
      ok(!J({ ...c, xa: c.xa, ya: -c.ya }), `${id} y の係数の符号ちがいが○`);
      ok(!J({ ...c, xb: c.xb + 1 }), `${id} 定数が解でないのに○`);
      // 方程式の値で確かめ:一般解がどの k でも式を満たす
      for (const k of [-2, 0, 3]) ok(a * (c.xa * k + c.xb) + b * (c.ya * k + c.yb) === 1, `${id} 一般解が式を満たさない`);
      break;
    }
  }
}

// ===== 1. 型ごとに 1000 問 =====
const N = 1000;
const counts = {};
for (const id of Object.keys(D.types)) {
  const rng = rng32(1234 + id.charCodeAt(0)), seen = new Set();
  let f0 = fails;
  for (let i = 0; i < N; i++) {
    const p = D.make(id, rng);
    seen.add(JSON.stringify(p.data));
    const conds = COND[id](p);
    conds.forEach((c, j) => ok(c, `${id} 条件${j + 1} ${JSON.stringify(p.data)}`));
    judgeTests(id, p);
    ok(p.hint1 && p.hint2 && p.steps.length && p.ans, `${id} ヒント・解き方がない`);
    if (id !== 'K') ok(p.hint2 === p.steps[0], `${id} ヒント2 が途中式の1行目でない`);
    if (id === 'J') { const h = String(p.hint1), { a, b } = p.data;   // 文字ではなく、その問題の数で書く。見つけた組を入れると 1 になる式
      const m = /\$(\d+)\\times\(?(-?\d+)\)?([+-])(\d+)\\times\(?(-?\d+)\)?=1\$/.exec(h);
      ok(!/x_0|y_0|a\(|b\(/.test(h) && m && +m[1] === a && (m[3] === '-' ? -1 : 1) * +m[4] === b && a * +m[2] + b * +m[5] === 1, 'J ヒント1 の式: ' + h); }
    if (i < 60) allText(p).forEach(s => texOK(s, id));
  }
  counts[id] = { problems: N, kinds: seen.size, fails: fails - f0 };
}
// 型Eの「まれに 77」
{ const rng = rng32(99); let n77 = 0; for (let i = 0; i < 2000; i++) if (D.make('E', rng).data.g === 77) n77++; ok(n77 > 0 && n77 < 200, `E の 77 が「まれ」でない(2000問中 ${n77})`); counts.E.g77 = n77 + '/2000'; }

// ===== 2. マスと型 =====
ok(D.cells.length === 63, 'マスの数が63でない: ' + D.cells.length);
const perQ = { 1: 9, 2: 5, 3: 4, 4: 8, 5: 3, 6: 5, 7: 5, 8: 12, 9: 12 };
for (const q in perQ) ok(D.cells.filter(c => c.q === +q).length === perQ[q], `大問${q} のマスの数`);
ok(new Set(D.cells.map(c => c.id)).size === 63, 'マスの id が重なっている');
ok(D.cells.every(c => D.types[c.type]), 'どの型にも入らないマスがある');
ok(Object.keys(D.types).every(t => D.cells.some(c => c.type === t)), 'マスのない型がある');
const expectType = { '1-(1)': 'A', '1-(4)': 'A', '1-(5)': 'B', '1-(9)': 'B', '2-(3)': 'C', '3-(2)': 'D', '4-(1)': 'A', '4-(2)': 'A', '4-(3)': 'E', '4-(8)': 'E',
  '5-(2)': 'F', '6-(5)': 'G', '7-(1)': 'H', '8-(1)ア': 'I', '8-(6)イ': 'J', '9-(1)ア': 'K', '9-(6)イ': 'L' };
for (const k in expectType) ok((D.cells.find(c => c.id === k) || {}).type === expectType[k], `マス ${k} の型`);
const prereq = { A: [], B: ['A'], C: [], D: [], E: ['D'], F: ['E'], G: ['C'], H: [], I: ['H'], J: ['I'], K: ['E'], L: ['K', 'J'] };
for (const t in prereq) ok(JSON.stringify(D.types[t].prereq) === JSON.stringify(prereq[t]), `型${t} の先に戻る型`);

// ===== 3. 解き方スライドの目印 =====
const slide = path.join(__dirname, '..', '..', 'suuA', D.slideFile);
ok(fs.existsSync(slide), 'スライドのファイルがない: ' + D.slideFile);
if (fs.existsSync(slide)) { const s = fs.readFileSync(slide, 'utf8'); for (const t in D.types) ok(s.includes(`data-id="${D.types[t].slide}"`), `スライドに目印 ${D.types[t].slide} がない`); }
ok(D.storageKey.startsWith('shindan:3A-R8-gakunenmatsu'), '保存キー');

// ===== 結果 =====
// 作れる問題の数(候補の表の大きさ。J は I と、L は K と同じ表)
const cand = { ...Object.fromEntries(Object.entries(D._.CAND).map(([k, v]) => [k, v.length])) }; cand.J = cand.I; cand.L = cand.K; cand.F = '-';
console.log('型ごと(1000問ずつ):');
for (const id in counts) console.log(`  ${id} ${D.types[id].name.padEnd(16, '　')} 作れる問題 ${String(cand[id]).padStart(4)}  1000問中の種類 ${String(counts[id].kinds).padStart(4)}  NG ${counts[id].fails}${counts[id].g77 ? '  (公約数77: ' + counts[id].g77 + ')' : ''}`);
console.log(`確かめた数 ${checks}、NG ${fails}`);
process.exit(fails ? 1 : 0);
