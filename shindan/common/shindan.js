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
    try { const o = JSON.parse(localStorage.getItem(D.storageKey) || '{}'); return { marks: o.marks || {}, practice: o.practice || {} }; }
    catch (e) { return { marks: {}, practice: {} }; }
  }
  let S = load();
  function save() { try { localStorage.setItem(D.storageKey, JSON.stringify({ v: 1, marks: S.marks, practice: S.practice, t: Date.now() })); } catch (e) { /* 保存できない端末でも動く */ } }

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
    '</section>';
  document.body.appendChild(main);

  let view = 'home';
  function show(v) {
    view = v;
    ['home', 'result', 'quiz'].forEach(k => $('#' + k).classList.toggle('hide', k !== v));
    document.querySelectorAll('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.v === v || (v === 'quiz' && b.dataset.v === 'result')));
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
          `<div class="tname"><b>${t}</b> ${esc(T[t].name)}</div>` +
          `<div class="tinfo">× ${s.x} 問(${esc(s.where.join('、'))})` + (pr ? `　類題 ○${pr.ok} ×${pr.ng}` : '') + '</div>' +
          (back.length ? `<div class="tinfo">先に ${back.map(p => `<b>${p}</b> ${esc(T[p].name)}`).join('・')} を復習しよう</div>` : '') +
          `<div class="tbtn"><button class="action" data-t="${t}">類題をとく</button><a class="sbtn" href="${esc(slideUrl(t))}" target="_blank" rel="noopener">解き方スライド</a></div></div>`;
      });
    } else if (!blank) h += '<p class="okbox">全部 ○ です。よくできました!</p>';
    const good = IDS.filter(t => { const s = stat(t); return s.n && s.o === s.n; });
    if (good.length) h += '<h2>できている型</h2><p class="note">' + good.map(t => `${t} ${esc(T[t].name)}`).join('<br>') + '</p>';
    h += '<h2>ほかの型の類題</h2><div class="others">' + IDS.map(t => `<button data-t="${t}">${t} ${esc(T[t].name)}</button>`).join('') + '</div>';
    h += '<button class="reset" id="reset">もう一度診断する(印をすべて消す)</button>';
    $('#result').innerHTML = h;
    $('#result').querySelectorAll('[data-t]').forEach(b => (b.onclick = () => startQuiz(b.dataset.t)));
    $('#reset').onclick = () => { if (confirm('マスの印をすべて消します。よいですか?(類題の記録は残ります)')) { S.marks = {}; save(); show('home'); } };
  }

  // ===== 類題 =====
  let P = null, vals = {}, fields = [], active = null, level = 0, done = false, sel = [];
  function startQuiz(t) {
    P = D.make(t);
    vals = {}; fields = []; active = null; level = 0; done = false; sel = [];
    $('#qtag').textContent = `${t}　${T[t].name}`;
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
    $('#action').textContent = done ? '次の類題' : '答え合わせ';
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
    if (kind === 'ok') h += '<div class="feedback ok">○ 正解!</div>';
    if (kind === 'ng') h += '<div class="feedback ng">× ちがいます。' + (level < 3 ? 'ヒントを見て、もう一度。' : '') + '</div>';
    if (level >= 1 && level < 3) h += `<div class="kai"><b>ヒント1</b>${lines(P.hint1)}</div>`;
    if (level >= 2 && level < 3) h += `<div class="kai"><b>ヒント2</b>${lines(P.hint2)}</div>`;
    if (level >= 3 || kind === 'ok') h += `<div class="kai${kind === 'ok' ? ' hide' : ''}" id="sol"><b>解き方</b>${lines(P.steps)}<div class="ansline">答え　${mixed(P.ans)}</div></div>` +
      (kind === 'ok' ? '<button class="sub" id="solBtn">解き方を見る</button>' : '');
    $('#feedback').innerHTML = h;
    if (kind === 'ok') $('#solBtn').onclick = () => { $('#sol').classList.remove('hide'); $('#solBtn').remove(); };
  }
  function record(ok) { const r = S.practice[P.type] || { ok: 0, ng: 0 }; r[ok ? 'ok' : 'ng']++; S.practice[P.type] = r; save(); }
  $('#action').onclick = () => {
    if (done) { startQuiz(P.type); return; }
    const v = P.choices ? { sel } : Object.fromEntries(fields.map(f => [f, num(vals[f])]));
    if (D.types[P.type].judge(P, v)) {
      done = true; record(level === 0); feedback('ok');   // ヒントなしで正解したときだけ ○ と数える
    } else {
      level++;
      if (level >= 3) { done = true; record(false); }
      feedback('ng');
    }
    update();
  };
  $('#hintBtn').onclick = () => { if (done || level >= 2) return; level++; feedback('hint'); update(); };

  show('home');
})();
