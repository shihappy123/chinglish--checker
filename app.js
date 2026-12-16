/* ============================================================================
 * 中式英语体检器 · 界面逻辑
 * ========================================================================== */

(function () {
  'use strict';

  var E = window.CHINGLISH_ENGINE;
  var CATS = window.CHINGLISH_CATS;

  var $ = function (id) { return document.getElementById(id); };

  var essay = $('essay');
  var report = $('report');
  var counter = $('counter');

  var SEV = { 3: '硬伤', 2: '不地道', 1: '提示' };
  var STORE = 'chinglish.essay.v1';

  var RING_R = 52;
  var RING_C = 2 * Math.PI * RING_R;

  var SAMPLE = [
    'Dear teacher, Good morning! I am a Chinese student, and I very like English.',
    'Yesterday I go to the park with my friend, and we play the basketball.',
    'There have many people in the park. Although it was very hot, but we were very happy.',
    'I am agree that English is very important for us.',
    'In the weekend, I usually play computer at home.',
    'My English is poor, so I want to improve it.',
    'According to me, the best way is to read more books.',
    'Please borrow me some advices, thank you!'
  ].join(' ');

  /* ---------- 工具 ---------- */

  function esc(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy') ? resolve() : reject(new Error('copy failed'));
      } catch (e) {
        reject(e);
      } finally {
        document.body.removeChild(ta);
      }
    });
  }

  function flashButton(btn, text) {
    var old = btn.textContent;
    btn.textContent = text;
    btn.disabled = true;
    setTimeout(function () {
      btn.textContent = old;
      btn.disabled = false;
    }, 1400);
  }

  /* ---------- 输入区 ---------- */

  function updateCounter() {
    var n = E.wordCount(essay.value);
    counter.textContent = n + ' 词';
  }

  function saveLocal() {
    try { localStorage.setItem(STORE, essay.value); } catch (e) { /* 隐私模式忽略 */ }
  }

  function restoreLocal() {
    try {
      var v = localStorage.getItem(STORE);
      if (v) essay.value = v;
    } catch (e) { /* ignore */ }
  }

  /* ---------- 渲染 ---------- */

  function renderMarked(res) {
    var out = '';
    var cursor = 0;

    res.matches.forEach(function (h, i) {
      out += esc(res.text.slice(cursor, h.start));
      var color = CATS[h.cat] ? CATS[h.cat].color : '#c2482f';
      out += '<mark class="hit" data-i="' + i + '" style="--c:' + color +
             '" title="第 ' + (i + 1) + ' 条">' + esc(h.matched) + '</mark>';
      cursor = h.end;
    });
    out += esc(res.text.slice(cursor));

    var el = $('marked');
    el.innerHTML = out;

    el.querySelectorAll('mark.hit').forEach(function (mk) {
      mk.addEventListener('click', function () {
        var card = $('card-' + mk.getAttribute('data-i'));
        if (!card) return;
        card.scrollIntoView({ behavior: 'smooth', block: 'center' });
        card.classList.add('flash');
        setTimeout(function () { card.classList.remove('flash'); }, 1400);
      });
    });
  }

  function renderCats(res) {
    var box = $('cats');
    var max = 1;
    res.byCat.forEach(function (c) { if (c.weight > max) max = c.weight; });

    box.innerHTML = res.byCat.map(function (c) {
      var pct = Math.round(c.weight / max * 100);
      return '<div class="cat-row">' +
        '<span class="cat-name">' + esc(c.label) + '</span>' +
        '<span class="cat-track"><span class="cat-fill" data-w="' + pct +
          '" style="background:' + c.color + '"></span></span>' +
        '<span class="cat-count">' + c.count + '</span>' +
      '</div>';
    }).join('');

    // 下一帧再撑开，触发过渡
    requestAnimationFrame(function () {
      box.querySelectorAll('.cat-fill').forEach(function (f) {
        f.style.width = f.getAttribute('data-w') + '%';
      });
    });
  }

  function renderFindings(res) {
    var box = $('findings');

    box.innerHTML = res.matches.map(function (h, i) {
      var color = CATS[h.cat] ? CATS[h.cat].color : '#c2482f';
      var catLabel = CATS[h.cat] ? CATS[h.cat].label : h.cat;

      var compare = '<div class="compare-row"><span class="lbl">你的写法</span>' +
                    '<span class="yours">' + esc(h.matched) + '</span></div>';

      if (h.suggestion) {
        compare += '<div class="compare-row"><span class="lbl">建议说法</span>' +
                   '<span class="better">' + esc(h.suggestion || '（删掉）') + '</span></div>';
      } else if (h.instead) {
        compare += '<div class="compare-row"><span class="lbl">示范</span>' +
                   '<span class="better">' + esc(h.instead) + '</span></div>';
      }

      return '<article class="finding" id="card-' + i + '" style="--c:' + color + '">' +
        '<div class="finding-head">' +
          '<span class="finding-num">' + pad2(i + 1) + '</span>' +
          '<h4 class="finding-title">' + esc(h.rule.title) + '</h4>' +
          '<span class="tag sev' + h.sev + '">' + SEV[h.sev] + '</span>' +
          '<span class="tag">' + esc(catLabel) + '</span>' +
        '</div>' +
        '<div class="compare">' + compare + '</div>' +
        '<div class="finding-body"><p><span class="why-label">为什么</span>' +
          esc(h.rule.why) + '</p></div>' +
      '</article>';
    }).join('');

    $('findingCount').textContent = '共 ' + res.matches.length + ' 处';
  }

  function renderScore(res) {
    var num = $('scoreNum');
    num.textContent = res.index;

    var ring = $('ringFg');
    ring.style.stroke = res.grade.color;
    ring.style.strokeDasharray = RING_C;
    ring.style.strokeDashoffset = RING_C;
    requestAnimationFrame(function () {
      ring.style.strokeDashoffset = RING_C * (1 - res.index / 100);
    });

    $('gradeName').textContent = res.grade.name;
    $('gradeName').style.color = res.grade.color;
    $('gradeDesc').textContent = res.grade.desc;

    var serious = res.matches.filter(function (h) { return h.sev === 3; }).length;

    $('stats').innerHTML =
      '<li>词数 <b>' + res.words + '</b></li>' +
      '<li>句数 <b>' + res.sentences + '</b></li>' +
      '<li>问题 <b>' + res.matches.length + '</b></li>' +
      '<li>硬伤 <b>' + serious + '</b></li>';
  }

  function renderRewrite(res) {
    var box = $('rewrite');
    var w = E.rewrite(res);

    if (res.matches.length === 0) {
      $('rewriteBlock').hidden = true;
      return;
    }
    $('rewriteBlock').hidden = false;

    if (!w.changed) {
      box.className = 'rewrite none';
      box.textContent = '这些问题都需要改句子结构，没法靠替换词语自动修正——请按上面的说明逐条调整。';
      return;
    }
    box.className = 'rewrite';
    box.textContent = w.text;
  }

  function render(res) {
    report.hidden = false;

    var has = res.matches.length > 0;
    ['catBlock', 'markedBlock', 'findingsBlock'].forEach(function (id) {
      $(id).hidden = !has;
    });
    $('cleanNote').hidden = has;

    renderScore(res);
    if (has) {
      renderCats(res);
      renderMarked(res);
      renderFindings(res);
    }
    renderRewrite(res);
  }

  /* ---------- 主流程 ---------- */

  function run(opts) {
    var text = essay.value.trim();

    if (!text) {
      essay.focus();
      essay.classList.remove('shake');
      void essay.offsetWidth;
      essay.classList.add('shake');
      return;
    }

    var res = E.analyze(text);
    render(res);
    saveLocal();

    if (!opts || !opts.silent) {
      var top = report.getBoundingClientRect().top;
      if (top < 0 || top > window.innerHeight * 0.5) {
        report.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }

  /* ---------- 事件 ---------- */

  $('ruleCount').textContent = E.RULES.length;

  $('run').addEventListener('click', function () { run(); });

  $('sample').addEventListener('click', function () {
    essay.value = SAMPLE;
    updateCounter();
    run();
  });

  $('clear').addEventListener('click', function () {
    essay.value = '';
    updateCounter();
    report.hidden = true;
    essay.focus();
  });

  $('copyRewrite').addEventListener('click', function () {
    var w = E.rewrite(E.analyze(essay.value.trim()));
    copyText(w.text).then(function () { flashButton($('copyRewrite'), '已复制'); })
                     .catch(function () { flashButton($('copyRewrite'), '复制失败'); });
  });

  $('copyReport').addEventListener('click', function () {
    var res = E.analyze(essay.value.trim());
    copyText(E.toPlainText(res)).then(function () { flashButton($('copyReport'), '已复制'); })
                                .catch(function () { flashButton($('copyReport'), '复制失败'); });
  });

  essay.addEventListener('input', function () {
    updateCounter();
    saveLocal();
  });

  essay.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      run();
    }
  });

  restoreLocal();
  updateCounter();
  if (essay.value.trim()) run({ silent: true });
})();
