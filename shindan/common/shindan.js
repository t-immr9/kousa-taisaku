// 自己診断:画面と動き(科目に共通)。問題・型・類題・ヒントは <科目>.data.js の window.SHINDAN にある
// 流れ:プリントを解く → 解答で丸付け → マスに○×を写す → 結果(弱い型を「まずここから」の順に) → 類題 → もう一度診断
// 記録は生徒の端末の localStorage だけ(保存キーは SHINDAN.storageKey。名前・番号は持たない)
(function () {
  'use strict';
  const D = window.SHINDAN;
  const T = D.types, IDS = Object.keys(T);
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ===== 式の表示(KaTeX。毎日3分数学と同じく \displaystyle で、KaTeX が読めないときは文字だけで出す) =====
  function plainTex(t) {
    return t.replace(/\\dfrac\{([^{}]*)\}\{([^{}]*)\}/g, '($1)/($2)').replace(/\\cdots/g, '…').replace(/\\times\s?/g, '×').replace(/\\cdot/g, '·')
      .replace(/\\div/g, '÷').replace(/\\ /g, ' ').replace(/\^\{([^{}]*)\}/g, '^$1').replace(/[{}]/g, '').replace(/-/g, '−');
  }
  function M(t) {
    if (window.katex) try { return katex.renderToString('\\displaystyle ' + t, { throwOnError: true }); } catch (e) { /* 下の文字の表示にする */ }
    return '<span class="plain">' + esc(plainTex(t)) + '</span>';
  }
  // 日本語まじりの文:$…$ の中だけ式(KaTeX)、外はふつうの文字
  const mixed = s => String(s).split(/\$([^$]*)\$/).map((x, i) => (i % 2 ? `<span class="nb">${M(x)}</span>` : esc(x))).join('');
  const lines = a => (Array.isArray(a) ? a : [a]).map(s => `<div>${mixed(s)}</div>`).join('');

  // ===== 記録 =====
  function load() {
    try { const o = JSON.parse(localStorage.getItem(D.storageKey) || '{}'); return { marks: o.marks || {}, practice: o.practice || {}, recent: o.recent || {}, diag: o.diag || 0 }; }
    catch (e) { return { marks: {}, practice: {}, recent: {}, diag: 0 }; }
  }
  let S = load();
  // practice[型] = { ok, hint, ng, clear, clearDiag }
  //   ok:ヒントなしで正解 / hint:ヒントで正解 / ng:解き方を見た / clear:3問ともヒントなしで正解した回がある / clearDiag:クリアしたときの診断の回(diag)
  // diag:「もう一度診断する」を押した回数。recent[型] = 最近出した問題(同じ問題を続けて出さないため)
  function save() { try { localStorage.setItem(D.storageKey, JSON.stringify({ v: 1, marks: S.marks, practice: S.practice, recent: S.recent, diag: S.diag, t: Date.now() })); } catch (e) { /* 保存できない端末でも動く */ } }
  // 類題クリアの印。クリアのあとの新しい診断でその型に×が付いたら「前回クリア」
  function badge(t, label) {
    const p = S.practice[t];
    if (!p || !p.clear) return '';
    if ((p.clearDiag || 0) < S.diag && stat(t).x > 0) return '<span class="clear old">前回クリア</span>';
    return `<span class="clear">${label}</span>`;
  }
  const ROUND = D.roundSize || 3;   // 類題は1回 3問
  const RECENT = 10;                // 最近出した 10問は出さない

  const slideUrl = id => D.slideBase + D.slideFile + '#' + T[id].slide;

  // ===== 画面の骨組み =====
  document.title = D.title;
  const main = document.createElement('main');
  main.innerHTML =
    `<span class="tag">自己診断</span><h1>${esc(D.title)}</h1>` +
    `<p class="note">${esc(D.subject)}。プリントを解いて解答で丸付けしたら、下のマスに ○ と × を写そう。結果を見ると、どの型から復習すればよいかがわかる。</p>` +
    '<div class="tabs"><button data-v="home">診断</button><button data-v="result">結果</button></div>' +
    '<section id="home" class="card"></section><section id="result" class="card hide"></section>' +
    '<section id="quiz" class="card hide">' +
    '<div class="head"><span class="tag" id="qtag"></span><button class="link" id="qback">結果にもどる</button></div>' +
    '<div class="question" id="question"></div><div id="reveal"></div><div id="form"></div><div id="choices"></div>' +
    '<div class="keys" id="keys"></div><div id="feedback"></div>' +
    '<button class="action" id="action" disabled>答え合わせ</button>' +
    '<div class="qfoot"><button class="link" id="hintBtn">ヒントを見る</button><a class="link" id="slide" target="_blank" rel="noopener">解き方スライド</a></div>' +
    '</section><section id="done" class="card hide"></section>';
  document.body.appendChild(main);

  let view = 'home';
  function show(v) {
    view = v;
    ['home', 'result', 'quiz', 'done'].forEach(k => $('#' + k).classList.toggle('hide', k !== v));
    document.querySelectorAll('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.v === v || ((v === 'quiz' || v === 'done') && b.dataset.v === 'result')));
    if (v === 'home') drawHome();
    if (v === 'result') drawResult();
    window.scrollTo(0, 0);
  }
  document.querySelectorAll('.tabs button').forEach(b => (b.onclick = () => show(b.dataset.v)));

  // ===== 診断(マス) =====
  const NEXT = { '': 'o', o: 'x', x: '' };   // 空 → ○ → × → 空
  const SYM = { o: '○', x: '×', '': '' };
  function drawHome() {
    const filled = D.cells.filter(c => S.marks[c.id]).length;
    let h = `<p class="note">マスをタップするたびに　空 → ○ → × → 空。空は「まだやっていない」。　<b>${filled} / ${D.cells.length}</b></p>`;
    for (let q = 1; q <= D.questions; q++) {
      const cs = D.cells.filter(c => c.q === q);
      h += `<div class="qrow"><div class="qh"><b>大問${q}</b><button class="allok" data-q="${q}">全部○</button></div><div class="cells${cs.some(c => /[アイ]$/.test(c.label)) ? ' pairs' : ''}">` +
        cs.map(c => `<button class="cell m${S.marks[c.id] || ''}" data-id="${c.id}"><small>${esc(c.label)}</small><span>${SYM[S.marks[c.id] || '']}</span></button>`).join('') +
        '</div></div>';
    }
    h += '<button class="action" id="toResult">結果を見る</button>';
    $('#home').innerHTML = h;
    $('#home').querySelectorAll('.cell').forEach(b => (b.onclick = () => {
      const id = b.dataset.id, m = NEXT[S.marks[id] || ''];
      if (m) S.marks[id] = m; else delete S.marks[id];
      save(); drawHome();
    }));
    $('#home').querySelectorAll('.allok').forEach(b => (b.onclick = () => {
      D.cells.filter(c => c.q === +b.dataset.q).forEach(c => (S.marks[c.id] = 'o'));
      save(); drawHome();
    }));
    $('#toResult').onclick = () => show('result');
  }

  // ===== 結果 =====
  // ×のある型を「まずここから」の順に:先に戻る型(さかのぼってたどる)に×があれば、そちらを先に
  function order() {
    const bad = new Set(D.cells.filter(c => S.marks[c.id] === 'x').map(c => c.type)), out = [], seen = new Set();
    const visit = t => { if (seen.has(t)) return; seen.add(t); T[t].prereq.forEach(visit); if (bad.has(t)) out.push(t); };
    IDS.forEach(t => bad.has(t) && visit(t));
    return out;
  }
  function stat(t) {
    const cs = D.cells.filter(c => c.type === t);
    return { n: cs.length, o: cs.filter(c => S.marks[c.id] === 'o').length, x: cs.filter(c => S.marks[c.id] === 'x').length, where: cs.filter(c => S.marks[c.id] === 'x').map(c => `${c.q}${c.label}`) };
  }
  function drawResult() {
    const ord = order(), blank = D.cells.filter(c => !S.marks[c.id]).length;
    let h = '';
    if (blank === D.cells.length) h += '<p class="warn">まだ印がありません。「診断」でマスに ○ と × を写そう。</p>';
    else if (blank) h += `<p class="note">印のないマスが ${blank} 個あります(まだやっていない問題)。</p>`;
    if (ord.length) {
      h += '<h2>復習する型</h2>';
      ord.forEach((t, i) => {
        const s = stat(t), pr = S.practice[t], back = T[t].prereq.filter(p => ord.includes(p));
        h += `<div class="type${i === 0 ? ' first' : ''}">` + (i === 0 ? '<div class="first-tag">まずここから</div>' : '') +
          `<div class="tname"><b>${t}</b> ${esc(T[t].name)}${badge(t, '類題クリア')}</div>` +
          `<div class="tinfo">× ${s.x} 問(${esc(s.where.join('、'))})` + (pr ? `　類題 ○${pr.ok}　ヒントで正解${pr.hint || 0}　×${pr.ng}` : '') + '</div>' +
          (back.length ? `<div class="tinfo">先に ${back.map(p => `<b>${p}</b> ${esc(T[p].name)}`).join('・')} を復習しよう</div>` : '') +
          `<div class="tbtn"><button class="action" data-t="${t}">類題をとく</button><a class="sbtn" href="${esc(slideUrl(t))}" target="_blank" rel="noopener">解き方スライド</a></div></div>`;
      });
    } else if (!blank) h += '<p class="okbox">全部 ○ です。よくできました!</p>';
    const good = IDS.filter(t => { const s = stat(t); return s.n && s.o === s.n; });
    if (good.length) h += '<h2>できている型</h2><p class="note">' + good.map(t => `${t} ${esc(T[t].name)}`).join('<br>') + '</p>';
    h += `<h2>ほかの型の類題</h2><p class="note">類題は1回 ${ROUND} 問。${ROUND} 問ともヒントなしで正解すると「類題クリア」。</p><div class="others">` +
      IDS.map(t => `<button data-t="${t}">${t} ${esc(T[t].name)} ${badge(t, 'クリア')}</button>`).join('') + '</div>';
    h += '<button class="reset" id="reset">もう一度診断する(印をすべて消す)</button>';
    $('#result').innerHTML = h;
    $('#result').querySelectorAll('[data-t]').forEach(b => (b.onclick = () => startQuiz(b.dataset.t)));
    $('#reset').onclick = () => { if (confirm('マスの印をすべて消します。よいですか?(類題の記録と「類題クリア」の印は残ります)')) { S.marks = {}; S.diag++; save(); show('home'); } };
  }

  // ===== 類題 =====
  let P = null, vals = {}, fields = [], active = null, level = 0, done = false, sel = [];
  let round = null;   // 1回分(ROUND 問)の記録 { t, res: [{ ok, how }] }
  // 最近出した問題(型ごとに RECENT 問)とちがう問題を作る
  function pickNew(t) {
    const rec = S.recent[t] || [];
    let p, k;
    for (let i = 0; i < 60; i++) {
      p = D.make(t); k = JSON.stringify(p.data);
      if (!rec.includes(k) || (i >= 40 && k !== rec[rec.length - 1])) break;   // 40回でも見つからなければ、直前の問題とちがえばよい
    }
    S.recent[t] = [...rec.filter(x => x !== k), k].slice(-RECENT); save();
    return p;
  }
  function startQuiz(t) { round = { t, res: [] }; nextProblem(); }
  function nextProblem() {
    const t = round.t;
    P = pickNew(t);
    vals = {}; fields = []; active = null; level = 0; done = false; sel = [];
    $('#qtag').textContent = `${t}　${T[t].name}　${round.res.length + 1} / ${ROUND} 問目`;
    $('#slide').href = slideUrl(t);
    $('#question').innerHTML = `<div class="mixed">${mixed(P.text)}</div>` + (P.note ? `<div class="instruction mixed">${mixed(P.note)}</div>` : '');
    $('#reveal').innerHTML = P.reveal ? `<button class="sub" id="revealBtn">${esc(P.reveal.label)}</button><div class="kai hide" id="revealBox">${lines(P.reveal.lines)}</div>` : '';
    if (P.reveal) $('#revealBtn').onclick = () => $('#revealBox').classList.toggle('hide');
    // 入力欄
    $('#form').innerHTML = (P.form || []).map(row => '<div class="frow">' + row.map(x => {
      if (typeof x === 'object') { fields.push(x.f); vals[x.f] = ''; return `<span class="fld" data-f="${x.f}"></span>`; }
      return `<span class="mixed">${mixed(x)}</span>`;
    }).join('') + '</div>').join('');
    $('#form').classList.toggle('box', fields.length > 0);
    $('#form').querySelectorAll('.fld').forEach(e => (e.onclick = () => focus(e.dataset.f)));
    // 選ぶ問題(ア〜オ)
    $('#choices').innerHTML = P.choices ? P.choices.map(c => `<button class="choice" data-k="${c.k}"><b>${c.k}</b>${mixed(c.tex)}</button>`).join('') : '';
    $('#choices').querySelectorAll('.choice').forEach(b => (b.onclick = () => {
      if (done) return;
      const k = b.dataset.k; sel = sel.includes(k) ? sel.filter(x => x !== k) : [...sel, k];
      b.classList.toggle('on', sel.includes(k)); update();
    }));
    $('#keys').classList.toggle('hide', !fields.length);
    makeKeys();
    $('#feedback').innerHTML = '';
    $('#hintBtn').classList.remove('hide');
    if (fields.length) focus(fields[0]);
    update();
    show('quiz');
  }
  $('#qback').onclick = () => show('result');

  function focus(f) {
    active = f;
    $('#form').querySelectorAll('.fld').forEach(e => e.classList.toggle('focus', e.dataset.f === f));
  }
  function drawFields() { $('#form').querySelectorAll('.fld').forEach(e => (e.textContent = vals[e.dataset.f])); }
  const num = s => (/^−?\d+$/.test(s) ? parseInt(s.replace('−', '-'), 10) : NaN);
  function ready() { return P.choices ? sel.length > 0 : fields.every(f => Number.isInteger(num(vals[f]))); }
  function update() {
    drawFields();
    $('#action').textContent = !done ? '答え合わせ' : round.res.length < ROUND ? '次の問題' : `${ROUND} 問の結果を見る`;
    $('#action').disabled = !done && !ready();
    $('#hintBtn').classList.toggle('hide', done || level >= 2);
  }

  // キー:毎日3分数学と同じ並び(1〜9 を 3×3、その下に − 0 ⌫、一番下にクリア)
  const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '−', '0', '⌫', 'クリア'];
  function makeKeys() {
    const z = $('#keys'); z.innerHTML = '';
    KEYS.forEach(v => { const b = document.createElement('button'); b.textContent = v; if (v === 'クリア') b.className = 'wide'; b.onclick = () => key(v); z.appendChild(b); });
  }
  function key(v) {
    if (done || !active) return;
    let s = vals[active];
    if (v === '⌫') s = s.slice(0, -1);
    else if (v === 'クリア') s = '';
    else if (v === '−') s = s.startsWith('−') ? s.slice(1) : '−' + s;   // 先頭の − を付ける・外す
    else if (s.replace('−', '').length < 6) s += v;
    vals[active] = s; update();
  }
  document.addEventListener('keydown', e => {
    if (view !== 'quiz' || e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^[0-9]$/.test(e.key)) key(e.key);
    else if (e.key === '-') key('−');
    else if (e.key === 'Backspace') { e.preventDefault(); key('⌫'); }
    else if (e.key === 'Enter') { e.preventDefault(); if (!$('#action').disabled) $('#action').click(); }
    else if (e.key === 'Tab' && fields.length) { e.preventDefault(); const i = fields.indexOf(active); focus(fields[(i + (e.shiftKey ? fields.length - 1 : 1)) % fields.length]); }
  });

  // まちがえたら ヒント1 → ヒント2 → 解き方 の順に出す
  function feedback(kind) {
    let h = '';
    if (kind === 'ok') h += '<div class="feedback ok">○ 正解!' + (level ? '<small>(ヒントを見たので、類題クリアには数えません)</small>' : '') + '</div>';
    if (kind === 'ng') h += '<div class="feedback ng">× ちがいます。' + (level < 3 ? 'ヒントを見て、もう一度。' : '') + '</div>';
    if (level >= 1 && level < 3) h += `<div class="kai"><b>ヒント1</b>${lines(P.hint1)}</div>`;
    if (level >= 2 && level < 3) h += `<div class="kai"><b>ヒント2</b>${lines(P.hint2)}</div>`;
    if (level >= 3 || kind === 'ok') h += `<div class="kai${kind === 'ok' ? ' hide' : ''}" id="sol"><b>解き方</b>${lines(P.steps)}<div class="ansline">答え　${mixed(P.ans)}</div></div>` +
      (kind === 'ok' ? '<button class="sub" id="solBtn">解き方を見る</button>' : '');
    $('#feedback').innerHTML = h;
    if (kind === 'ok') $('#solBtn').onclick = () => { $('#sol').classList.remove('hide'); $('#solBtn').remove(); };
  }
  // 1問ごとの記録。ヒントなしで正解したときだけ ○
  // kind:'ok' ヒントなしで正解 / 'hint' ヒントで正解 / 'ng' 解き方を見た。類題クリアに数えるのは 'ok' だけ
  function record(kind) {
    const r = S.practice[P.type] || { ok: 0, ng: 0 }; r[kind] = (r[kind] || 0) + 1; S.practice[P.type] = r; save();
    round.res.push(kind);
  }
  $('#action').onclick = () => {
    if (done) { if (round.res.length < ROUND) nextProblem(); else roundEnd(); return; }
    const v = P.choices ? { sel } : Object.fromEntries(fields.map(f => [f, num(vals[f])]));
    if (D.types[P.type].judge(P, v)) {
      done = true; record(level ? 'hint' : 'ok'); feedback('ok');
    } else {
      level++;
      if (level >= 3) { done = true; record('ng'); }
      feedback('ng');
    }
    update();
  };

  // 1回分(ROUND 問)の終わり。全部ヒントなしで正解なら「類題クリア」
  function roundEnd() {
    const t = round.t, all = round.res.filter(k => k === 'ok').length === ROUND;
    if (all) { S.practice[t].clear = true; S.practice[t].clearDiag = S.diag; save(); }
    const MARK = { ok: '○', hint: 'ヒントで正解', ng: '×<small>(解き方を見た)</small>' };
    $('#done').innerHTML =
      `<span class="tag">${t}　${esc(T[t].name)}</span>` +
      `<h2>類題 ${ROUND} 問 おわり!</h2>` +
      '<div class="rlist">' + round.res.map((k, i) => `<div class="${k}">${i + 1} 問目　${MARK[k]}</div>`).join('') + '</div>' +
      (all ? '<p class="okbox">全問ヒントなしで正解! 「類題クリア」です。</p>'
        : `<p class="note">${ROUND} 問ともヒントなしで正解すると「類題クリア」。解き方スライドで確かめてから、もう1回やってみよう。</p>`) +
      `<button class="action" id="again">もう1回(${ROUND} 問)</button>` +
      `<div class="tbtn2"><a class="sbtn" href="${esc(slideUrl(t))}" target="_blank" rel="noopener">解き方スライド</a><button class="sub" id="toRes">結果にもどる</button></div>`;
    $('#again').onclick = () => startQuiz(t);
    $('#toRes').onclick = () => show('result');
    show('done');
  }
  $('#hintBtn').onclick = () => { if (done || level >= 2) return; level++; feedback('hint'); update(); };

  show('home');
})();
