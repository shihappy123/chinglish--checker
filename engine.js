/* ============================================================================
 * 中式英语体检器 · 分析引擎
 * 纯函数，不碰 DOM，可在浏览器和 Node 里跑。
 * ========================================================================== */

(function (root) {
  'use strict';

  var lib = (typeof module !== 'undefined' && module.exports)
    ? { RULES: require('./rules.js').RULES, CATS: require('./rules.js').CATS }
    : { RULES: root.CHINGLISH_RULES, CATS: root.CHINGLISH_CATS };

  var RULES = lib.RULES;
  var CATS = lib.CATS;

  /* 统计英文单词数（汉字不计入） */
  function wordCount(text) {
    var m = String(text).match(/[A-Za-z][A-Za-z'’\-]*/g);
    return m ? m.length : 0;
  }

  /* 统计句子数 */
  function sentenceCount(text) {
    var parts = String(text).split(/[.!?]+/);
    var n = 0;
    for (var i = 0; i < parts.length; i++) {
      if (parts[i].trim().length > 0) n++;
    }
    return n;
  }

  /* 把规则的正则编译成带 g、d 标志的新实例，避免 lastIndex 复用问题 */
  function compile(rule) {
    var flags = (rule.pat.flags || '').replace(/[gyd]/g, '') + 'gd';
    return new RegExp(rule.pat.source, flags);
  }

  /* 从匹配结果里取出 focus 组的位置 */
  function spanOf(m, focus) {
    if (m.indices && m.indices[focus]) return m.indices[focus];
    var g = m[focus];
    if (g == null) return null;
    var off = m[0].indexOf(g);
    if (off < 0) return null;
    return [m.index + off, m.index + off + g.length];
  }

  /* 收集所有命中 */
  function collect(text) {
    var found = [];
    for (var i = 0; i < RULES.length; i++) {
      var rule = RULES[i];
      var re;
      try { re = compile(rule); } catch (e) { continue; }

      var m;
      while ((m = re.exec(text)) !== null) {
        if (m[0].length === 0) { re.lastIndex++; continue; }
        if (rule.guard && !rule.guard(text, m)) continue;

        var span = spanOf(m, rule.focus || 0);
        if (!span) continue;

        var s = span[0], e = span[1];
        while (s < e && /\s/.test(text[s])) s++;
        while (e > s && /\s/.test(text[e - 1])) e--;
        if (e <= s) continue;

        var matched = text.slice(s, e);
        var suggestion = null;
        if (typeof rule.suggest === 'function') {
          try { suggestion = rule.suggest(m, matched); } catch (err) { suggestion = null; }
        }
        /* 原句首字母大写时，建议也要跟着大写 */
        if (suggestion && /^[A-Z]/.test(matched) && /^[a-z]/.test(suggestion)) {
          suggestion = suggestion.charAt(0).toUpperCase() + suggestion.slice(1);
        }

        found.push({
          rule: rule,
          cat: rule.cat,
          sev: rule.sev,
          start: s,
          end: e,
          matched: matched,
          suggestion: suggestion,
          instead: rule.instead || null,
          auto: rule.auto !== false && suggestion !== null && suggestion !== undefined
        });
      }
    }
    return found;
  }

  /* 去重叠：按起点排序，同一位置优先保留更严重、更长的 */
  function dedupe(found) {
    found.sort(function (a, b) {
      return a.start - b.start || b.sev - a.sev || (b.end - b.start) - (a.end - a.start);
    });
    var kept = [];
    var lastEnd = -1;
    for (var i = 0; i < found.length; i++) {
      if (found[i].start < lastEnd) continue;
      kept.push(found[i]);
      lastEnd = found[i].end;
    }
    return kept;
  }

  /* 分级 */
  function gradeOf(index) {
    if (index <= 9)  return { name: '母语感',   desc: '几乎看不到中文结构的痕迹。',                       color: '#4a7c59' };
    if (index <= 29) return { name: '基本地道', desc: '整体读得顺，个别搭配要留意。',                     color: '#6b7f4a' };
    if (index <= 54) return { name: '轻度中式', desc: '句子的骨架还是中文的，但已经能读懂。',             color: '#b8802a' };
    if (index <= 79) return { name: '明显中式', desc: '多处按汉语语序逐词排出，母语者需要猜。',           color: '#c2482f' };
    return             { name: '重度中式', desc: '基本是中文句子的逐字替换，建议先重写句子结构。',      color: '#8f2d24' };
  }

  /**
   * 分析一段英文。
   * 指数公式：100 × (1 − e^(−加权密度/10))，加权密度 = 权重总和 / 词数 × 100。
   * 用饱和函数而不是线性，是为了让长文不被稀释、短文不被放大，且永远落在 0–100。
   */
  function analyze(text) {
    var src = String(text || '');
    var words = wordCount(src);
    var sentences = sentenceCount(src);

    var hits = dedupe(collect(src));

    var totalWeight = 0;
    var catMap = {};
    for (var i = 0; i < hits.length; i++) {
      var h = hits[i];
      totalWeight += h.sev;
      if (!catMap[h.cat]) {
        catMap[h.cat] = {
          cat: h.cat,
          label: CATS[h.cat] ? CATS[h.cat].label : h.cat,
          color: CATS[h.cat] ? CATS[h.cat].color : '#888',
          count: 0,
          weight: 0
        };
      }
      catMap[h.cat].count++;
      catMap[h.cat].weight += h.sev;
    }

    var byCat = [];
    for (var k in catMap) {
      if (Object.prototype.hasOwnProperty.call(catMap, k)) byCat.push(catMap[k]);
    }
    byCat.sort(function (a, b) { return b.weight - a.weight || b.count - a.count; });

    var denom = Math.max(words, 15);
    var density = totalWeight / denom * 100;
    var index = hits.length === 0
      ? 0
      : Math.min(99, Math.round(100 * (1 - Math.exp(-density / 10))));

    return {
      text: src,
      words: words,
      sentences: sentences,
      chars: src.length,
      matches: hits,
      byCat: byCat,
      totalWeight: totalWeight,
      density: density,
      index: index,
      grade: gradeOf(index),
      ruleCount: RULES.length
    };
  }

  /**
   * 生成改写版：把所有可机械替换的建议从后往前套用。
   */
  function rewrite(result) {
    var out = result.text;
    var applied = 0;
    for (var i = result.matches.length - 1; i >= 0; i--) {
      var h = result.matches[i];
      if (!h.auto || h.suggestion === null) continue;
      out = out.slice(0, h.start) + h.suggestion + out.slice(h.end);
      applied++;
    }
    out = out
      .replace(/[ \t]{2,}/g, ' ')
      .replace(/\s+([,.;:!?])/g, '$1')
      .replace(/([,.;:!?])(?=[A-Za-z])/g, '$1 ');
    return { text: out, applied: applied, changed: applied > 0 };
  }

  /* 生成纯文本报告，方便复制 */
  function toPlainText(result) {
    var L = [];
    L.push('中式英语体检报告');
    L.push('');
    L.push('词数 ' + result.words + '　句数 ' + result.sentences +
           '　问题 ' + result.matches.length + '　指数 ' + result.index +
           '（' + result.grade.name + '）');
    L.push(result.grade.desc);
    L.push('');
    if (result.matches.length === 0) {
      L.push('没有检测到明显的中式表达。');
      return L.join('\n');
    }
    for (var i = 0; i < result.matches.length; i++) {
      var h = result.matches[i];
      L.push('── ' + (i + 1) + '. [' + (CATS[h.cat] ? CATS[h.cat].label : h.cat) + '] ' + h.rule.title);
      L.push('   你的写法：' + h.matched);
      if (h.suggestion) L.push('   建议说法：' + h.suggestion);
      else if (h.instead) L.push('   建议说法：' + h.instead);
      L.push('   原因：' + h.rule.why);
      L.push('');
    }
    var rw = rewrite(result);
    if (rw.changed) {
      L.push('── 可机械替换的部分已改写为：');
      L.push(rw.text);
    }
    return L.join('\n');
  }

  var API = {
    RULES: RULES,
    CATS: CATS,
    wordCount: wordCount,
    sentenceCount: sentenceCount,
    analyze: analyze,
    rewrite: rewrite,
    toPlainText: toPlainText,
    gradeOf: gradeOf
  };

  root.CHINGLISH_ENGINE = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
