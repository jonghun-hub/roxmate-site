/* 홈페이지 언어. 한국어와 영어 글은 HTML 안에 있고(lang="ko", lang="en"),
   나머지 여섯 언어는 i18n/<언어>.js 에 "영어 글 → 번역" 으로 있다.
   영어 글을 고치면 여섯 파일의 같은 줄도 함께 고칠 것. 못 찾은 글은 영어로 보인다.
   파일을 고치면 아래 VER 와 HTML 의 lang.js?v= 숫자를 올린다. */
(function () {
  var VER = 11, IDS = ['ko', 'en', 'ja', 'zh-Hans', 'zh-Hant', 'de', 'es', 'fr'];
  var root = document.documentElement, dicts = {}, waiting = {}, subs = [], nodes = null, cur = 'en', first = true;

  // 앱(src/i18n/index.ts)과 같은 규칙. 모르는 언어면 빈 값
  function pick(tag) {
    var s = String(tag || '').toLowerCase();
    if (/^zh/.test(s)) return /hant|tw|hk|mo/.test(s) ? 'zh-Hant' : 'zh-Hans';
    var m = /^(ko|en|ja|de|es|fr)(?![a-z])/.exec(s);
    return m ? m[1] : '';
  }
  function store(kind, key, val) {
    try { if (val === undefined) return window[kind].getItem(key); window[kind].setItem(key, val); } catch (e) {}
    return null;
  }

  // ?l= 주소(이 창에서만 기억), 직접 고른 언어, 기기 언어 순서. 나머지는 영어
  var q = pick((/[?&]l=([\w-]+)/.exec(location.search) || [])[1]);
  if (q) store('sessionStorage', 'rm-lang', q);
  var start = q || pick(store('sessionStorage', 'rm-lang')) || pick(store('localStorage', 'rm-lang-pick')) ||
    pick((navigator.languages && navigator.languages[0]) || navigator.language) || 'en';

  function t(key) {
    var s = (dicts[cur] && dicts[cur][key]) || key, a = arguments;
    return s.replace(/\{(\d)\}/g, function (_, i) { return a[+i + 1]; });
  }
  function load(l, done) {
    if (l === 'ko' || l === 'en' || dicts[l]) return done();
    if (waiting[l]) return waiting[l].push(done);
    waiting[l] = [done];
    var s = document.createElement('script'), end = function () { var w = waiting[l]; delete waiting[l]; w.forEach(function (f) { f(); }); };
    s.src = 'i18n/' + l + '.js?v=' + VER;
    s.onload = s.onerror = end;
    document.head.appendChild(s);
  }
  function mark(l) {
    root.lang = l;
    root.dataset.l = l === 'ko' ? 'ko' : 'en';
    if (l === 'ko' || l === 'en') delete root.dataset.x; else root.dataset.x = l;
  }
  function paint() {
    if (cur !== 'ko' && cur !== 'en' && !dicts[cur]) { cur = 'en'; mark(cur); } // 번역 파일을 못 받으면 영어
    var d = dicts[cur];
    if (!nodes) {
      nodes = [].filter.call(document.querySelectorAll('[lang=en]'), function (e) { return e !== root && !e.parentElement.closest('[lang=en]:not(html)'); })
        .map(function (e) { var img = e.tagName === 'IMG'; return { e: e, p: img ? 'alt' : 'innerHTML', en: img ? e.alt : e.innerHTML, now: null }; });
    }
    nodes.forEach(function (n) {
      var s = d && d[n.en], v = s || n.en;
      if (n.now !== null ? n.now !== v : v !== n.en) n.e[n.p] = v;
      n.now = v;
      n.e.lang = s ? cur : 'en';
    });
    var og = document.querySelector('meta[property="og:title"]');
    document.title = cur === 'ko' ? root.dataset.ko : t(og.content);
    var sel = document.querySelector('select.lang');
    if (sel) sel.value = cur;
    subs.forEach(function (f) { f(cur); });
    delete root.dataset.wait;
    if (first) { // 글 길이가 달라져 밀린 자리를 다시 맞춘다
      first = false;
      var to = d && location.hash.length > 1 && document.getElementById(location.hash.slice(1));
      if (to) to.scrollIntoView();
    }
  }
  function set(l) {
    cur = l;
    load(l, function () { if (cur === l) { mark(l); paint(); } });
  }

  window.rmLang = {
    add: function (l, d) { dicts[l] = d; },
    get: function () { return cur; },
    t: t,
    on: function (f) { subs.push(f); }
  };

  cur = start;
  mark(start);
  if (root.dataset.x) {
    root.dataset.wait = '';
    setTimeout(function () { delete root.dataset.wait; }, 2500); // 느린 연결에서는 영어부터 보여 준다
    load(start, function () {});
  } else if (start === 'ko') document.title = root.dataset.ko;
  document.addEventListener('DOMContentLoaded', function () {
    var sel = document.querySelector('select.lang');
    if (sel) sel.addEventListener('change', function () {
      if (IDS.indexOf(sel.value) < 0) return;
      store('localStorage', 'rm-lang-pick', sel.value);
      store('sessionStorage', 'rm-lang', sel.value);
      set(sel.value);
    });
    set(cur);
  });
})();
