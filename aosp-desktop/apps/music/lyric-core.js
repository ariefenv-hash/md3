/* ==================== lyric-core.js — 行级 LRC 打轴核（#121 v9.10 产出 · #180 v9.13 并入 music） ====================
 * v9.13 挂载位变更（#180 整改）：原 apps/lyricmaker/core.js 整体 git mv 至 music 内部模块。
 * 纯函数 IIFE 双挂载（terminal-core 沙箱直驱范式）：顶层零副作用，
 * 浏览器挂 window.__lyricCore，vitest 经 new Function('window', SRC) 沙箱提取。
 *
 * §7.35 逐字/词级歌词链路退役（浏览器端每帧 rAF 卡拉OK预览 + 每字 span 扫描开销过大）：
 *   逐字对齐、卡拉OK定位、增强标签解析、字数均分估算、逐字 JSON 导出五出口整体撤除，
 *   自有逐字 JSON 格式停用；只保留行级 LRC 能力。
 * §7.36 CSS 时间线整合（口径变更）：恢复的只是**外部 Enhanced LRC 的纯函数解析/序列化**，
 *   时戳来自离线工具产出，浏览器零模型、零均分造词、零每帧扫描；旧 rAF 预览/词级 span/
 *   自有 JSON 链路仍按 §7.35 阴性守护不回潮。
 * 职责：
 *   · parseTime / fmtTime —— "mm:ss.xx"（兼容 .xxx 与 mm:ss）↔ 毫秒；非法返回 null
 *   · parseLrc —— LRC 文本解析：一行多时间标签 / [ti:][ar:][al:][by:][offset:] 元标签 /
 *     未定时行保留（time=null）沉底 / offset 正值=整体提前显示（LRC 社区惯例）
 *   · serializeLrc —— 行级 LRC 导出（时间升序，元标签头，未定时行按原序附尾）
 *   · parseEnhancedLrc —— 外部 Enhanced LRC 词级标签解析（同 parseLrc 行语义，行内多 words）
 *   · serializeEnhancedLrc —— 规范化逐字 LRC 导出（三位小数 + 行末闭合标签）
 *   · clampMark —— 打点单调化：新点不得早于前点，快打钳 prev+1ms（防乱序）
 *   · DEMO —— 内置演示行级歌词
 * 格式注记：LRC 无 RFC 权威，[mm:ss.xx] 行标签为社区事实标准。
 */
(function () {
  'use strict';

  /** "mm:ss.xx" | "mm:ss.xxx" | "m:ss" → 毫秒；非法/秒>59 返回 null */
  function parseTime(s) {
    if (s == null) return null;
    var m = /^(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?$/.exec(String(s).trim());
    if (!m) return null;
    var min = parseInt(m[1], 10), sec = parseInt(m[2], 10);
    if (sec > 59) return null;
    var frac = m[3] ? parseInt(m[3], 10) : 0;
    var ms = frac * (m[3] && m[3].length === 3 ? 1 : 10);
    return min * 60000 + sec * 1000 + ms;
  }

  /** 毫秒 → "mm:ss.xx"（分不足 10 补零，超 99 自然进位） */
  function fmtTime(ms) {
    ms = Math.max(0, Math.round(ms));
    var min = Math.floor(ms / 60000);
    var sec = Math.floor((ms % 60000) / 1000);
    var cs = Math.floor((ms % 1000) / 10);
    return (min < 10 ? '0' + min : '' + min) + ':' + (sec < 10 ? '0' + sec : sec) +
      '.' + (cs < 10 ? '0' + cs : cs);
  }

  /** LRC 文本 → 行数组 [{time, text}]；一行多标签展开、元标签消费、未定时行沉底、时间稳定升序 */
  function parseLrc(text) {
    var src = String(text == null ? '' : text);
    var lines = [];
    var offset = 0;
    var rowRe = /\[(\d{1,3}:\d{1,2}(?:[.:]\d{1,3})?)\]/g;
    var metaRe = /^\[(ti|ar|al|by|offset):([^\]]*)\]$/i;
    src.split(/\r\n|\n|\r/).forEach(function (raw) {
      var row = raw.trim();
      if (!row) return;
      var meta = metaRe.exec(row);
      if (meta) {
        if (meta[1].toLowerCase() === 'offset') {
          var v = parseInt(meta[2], 10);
          if (!isNaN(v)) offset = v;
        }
        return;
      }
      var times = [], m2;
      rowRe.lastIndex = 0;
      while ((m2 = rowRe.exec(row))) {
        var t = parseTime(m2[1]);
        if (t != null) times.push(t);
      }
      var textPart = row.replace(rowRe, '').trim();
      if (!times.length) {
        lines.push({ time: null, text: textPart || row });
        return;
      }
      times.forEach(function (t) { lines.push({ time: t, text: textPart }); });
    });
    if (offset) {
      lines.forEach(function (l) { if (l.time != null) l.time = Math.max(0, l.time - offset); });
    }
    var timed = lines.filter(function (l) { return l.time != null; });
    var untimed = lines.filter(function (l) { return l.time == null; });
    timed.sort(function (a, b) { return a.time - b.time; });
    return timed.concat(untimed);
  }

  /** 行数组 → LRC 文本（元标签头可选 {ti,ar,al,by}；定时行升序，未定时行原序附尾） */
  function serializeLrc(lines, meta) {
    var out = [];
    if (meta) {
      ['ti', 'ar', 'al', 'by'].forEach(function (k) {
        if (meta[k]) out.push('[' + k + ':' + meta[k] + ']');
      });
    }
    var arr = (lines || []).slice();
    arr.filter(function (l) { return l.time != null; })
      .sort(function (a, b) { return a.time - b.time; })
      .forEach(function (l) { out.push('[' + fmtTime(l.time) + ']' + l.text); });
    arr.filter(function (l) { return l.time == null; })
      .forEach(function (l) { out.push(l.text); });
    return out.join('\n');
  }

  /** 毫秒 → "mm:ss.SSS"（词级标签三位小数口径，与行级 fmtTime 分离） */
  function fmtTime3(ms) {
    ms = Math.max(0, Math.round(ms));
    var min = Math.floor(ms / 60000);
    var sec = Math.floor((ms % 60000) / 1000);
    var f = ms % 1000;
    return (min < 10 ? '0' + min : '' + min) + ':' + (sec < 10 ? '0' + sec : sec) +
      '.' + (f < 10 ? '00' + f : f < 100 ? '0' + f : '' + f);
  }

  /** 外部 Enhanced LRC → 行数组 [{time,text,words|null}]（words=[{w,t,end}]，毫秒）
   *  与 parseLrc 行语义同构：一行多时间标签展开 / 元标签 / offset 正值提前 / 未定时沉底。
   *  词级标签来自离线对齐工具（Kiralrc/Lacuna/stable-ts 转换器等），此处只消费不生成：
   *  · 段内文本按码点拆字，首字取标签时戳，其余在段内均分（标签语义：中文按字、拉丁按词）
   *  · 行末闭合标签（段后无文本）只给前一段提供下界，不产生字
   *  · 时戳乱序钳到 max(前字+1, 行时间)，offset 行字同步平移 */
  function parseEnhancedLrc(text) {
    var src = String(text == null ? '' : text);
    var lines = [], offset = 0;
    var rowRe = /\[(\d{1,3}:\d{1,2}(?:[.:]\d{1,3})?)\]/g;
    var wordRe = /<(\d{1,3}:\d{1,2}(?:[.:]\d{1,3})?)>/g;
    var metaRe = /^\[(ti|ar|al|by|offset):([^\]]*)\]$/i;
    src.split(/\r\n|\n|\r/).forEach(function (raw) {
      var row = raw.trim();
      if (!row) return;
      var meta = metaRe.exec(row);
      if (meta) {
        if (meta[1].toLowerCase() === 'offset') {
          var v = parseInt(meta[2], 10);
          if (!isNaN(v)) offset = v;
        }
        return;
      }
      var times = [], m2;
      rowRe.lastIndex = 0;
      while ((m2 = rowRe.exec(row))) {
        var t = parseTime(m2[1]);
        if (t != null) times.push(t);
      }
      var body = row.replace(rowRe, ''); // 与 parseLrc 同语义：移除行时间标签，词级标签保留
      if (!times.length) { lines.push({ time: null, text: body.trim() || row, words: null }); return; }
      var marks = [], wm;
      wordRe.lastIndex = 0;
      while ((wm = wordRe.exec(body))) {
        var wt = parseTime(wm[1]);
        if (wt != null) marks.push({ t: wt, at: wm.index, end: wordRe.lastIndex });
      }
      var plainText = body.replace(wordRe, '').trim();
      times.forEach(function (lt) {
        var lineT = Math.max(0, lt - offset);
        var words = null;
        if (marks.length) {
          var segs = [], i;
          var lead = body.slice(0, marks[0].at);
          if (lead.trim()) segs.push({ t: lineT, chars: Array.from(lead) });
          for (i = 0; i < marks.length; i++) {
            var from = marks[i].end, to = i + 1 < marks.length ? marks[i + 1].at : body.length;
            segs.push({ t: marks[i].t, chars: Array.from(body.slice(from, to)) });
          }
          words = [];
          var prev = -1;
          segs.forEach(function (sg, si) {
            var next = si + 1 < segs.length ? segs[si + 1].t : null;
            sg.chars.forEach(function (ch, k) {
              var span = next != null ? next - sg.t : 0;
              var ct = Math.max(lineT, prev + 1, sg.t + (sg.chars.length ? span * k / sg.chars.length : 0) - offset);
              words.push({ w: ch, t: ct });
              prev = ct;
            });
          });
          for (i = 0; i < words.length; i++) {
            words[i].end = i + 1 < words.length ? words[i + 1].t : null;
          }
        }
        lines.push({ time: lineT, text: plainText, words: words });
      });
    });
    var timed = lines.filter(function (l) { return l.time != null; });
    var untimed = lines.filter(function (l) { return l.time == null; });
    timed.sort(function (a, b) { return a.time - b.time; });
    return timed.concat(untimed);
  }

  /** 行数组 → 规范化 Enhanced LRC（元标签头 + 三位小数词级标签 + 行末闭合结束标签）
   *  闭合标签防止播放器在末字起唱瞬间提前切字；无 words 的行按普通 LRC 输出。 */
  function serializeEnhancedLrc(lines, meta) {
    var out = [];
    if (meta) {
      ['ti', 'ar', 'al', 'by'].forEach(function (k) {
        if (meta[k]) out.push('[' + k + ':' + meta[k] + ']');
      });
    }
    var arr = (lines || []).filter(function (l) { return l.time != null; })
      .sort(function (a, b) { return a.time - b.time; });
    arr.forEach(function (l, i) {
      var head = '[' + fmtTime3(l.time) + ']';
      if (!l.words || !l.words.length) { out.push(head + l.text); return; }
      var s = head;
      l.words.forEach(function (w) { s += '<' + fmtTime3(w.t) + '>' + w.w; });
      var end = l.words[l.words.length - 1].end;
      if (end == null && i + 1 < arr.length) end = arr[i + 1].time;
      if (end != null) s += '<' + fmtTime3(end) + '>';
      out.push(s);
    });
    (lines || []).filter(function (l) { return l.time == null; })
      .forEach(function (l) { out.push(l.text); });
    return out.join('\n');
  }

  /** 文本是否含外部产出的词级时戳标签（零模型判定，只做字面检测） */
  function hasWordTimings(text) {
    return /<\d{1,3}:\d{1,2}(?:[.:]\d{1,3})?>/.test(String(text == null ? '' : text));
  }

  /** LRC / Enhanced LRC 文本 → 曲目 lyrics 数组（统一单源：三处导入链路共用）
   *  t / words.t / words.end 一律为**秒**（宿主 _lyricEls 与 li.dataset.t 同口径，
   *  #173 的"words 双重除 1000"坑由此规避）；无词级标签时 words=null。 */
  function lyricsFromLrc(text) {
    return parseEnhancedLrc(text).map(function (l) {
      return {
        t: l.time == null ? -1 : l.time / 1000,
        text: l.text,
        words: l.words ? l.words.map(function (w) {
          return { w: w.w, t: w.t / 1000, end: w.end == null ? null : w.end / 1000 };
        }) : null
      };
    });
  }

  /** 打点单调化：新点钳到 max(cur, prev+1)（非负）；prev 为 null 时仅钳非负 */
  function clampMark(curMs, prevMs) {
    var c = Math.round(Number(curMs) || 0);
    c = Math.max(0, c);
    if (prevMs == null) return c;
    return Math.max(c, prevMs + 1);
  }

  /** 内置演示歌词（自写内容，工程自定留痕非对标物）：预打时间轴 6 行 */
  var DEMO = {
    title: '演示 · 星轨',
    lines: [
      { time: 8000, text: '夜色把路灯调成慢镜头' },
      { time: 14000, text: '风翻过第几页的温柔' },
      { time: 20000, text: '你数着星星往南走' },
      { time: 27000, text: '影子跟在身后不回头' },
      { time: 34000, text: '把心事折成一只纸舟' },
      { time: 41000, text: '放进时间的河流慢慢游' }
    ]
  };

  window.__lyricCore = {
    parseTime: parseTime,
    fmtTime: fmtTime,
    parseLrc: parseLrc,
    serializeLrc: serializeLrc,
    parseEnhancedLrc: parseEnhancedLrc,
    serializeEnhancedLrc: serializeEnhancedLrc,
    fmtTime3: fmtTime3,
    lyricsFromLrc: lyricsFromLrc,
    hasWordTimings: hasWordTimings,
    clampMark: clampMark,
    DEMO: DEMO
  };
})();
