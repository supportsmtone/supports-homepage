/* 써포츠 홈페이지 — 언어 자동 선택 (2026-12-10 추가, 의존성 없음, ES5)
 * head 에서 CSS 보다 먼저 동기 로드한다. 어떤 오류도 페이지를 막지 않는다(전부 try/catch).
 * - 대체 주소는 head 의 <link rel="alternate" hreflang> 에서 읽는다(목록을 따로 두지 않음).
 * - 저장된 선택(localStorage sp_lang)이 있으면 그 언어, 없으면 브라우저 언어(ko/ja/zh, 그 밖은 en).
 * - 이동하지 않음: 검색 로봇, ?lang=keep, localStorage 사용 불가, 대체 주소 없는 페이지,
 *   직전 자동 이동 뒤 10초 안(무한 이동 방지, sessionStorage sp_lang_hop).
 * - 언어 메뉴(a[data-sp-lang]) 클릭 시 sp_lang 저장 후 링크로 이동.
 */
(function () {
  var KEY = "sp_lang";
  var HOP = "sp_lang_hop";
  var BOT = /Yeti|Googlebot|bingbot|NaverBot|Daum|DuckDuckBot|Baiduspider|YandexBot|Applebot|facebookexternalhit|kakaotalk-scrap|Slackbot|Twitterbot|LinkedInBot|Discordbot|TelegramBot|Lighthouse|[a-z]bot\/|crawler|spider/i;

  function norm(l) {
    l = String(l || "").toLowerCase();
    if (l.indexOf("ko") === 0) return "ko";
    if (l.indexOf("ja") === 0) return "ja";
    if (l.indexOf("zh") === 0) return "zh";
    if (l.indexOf("en") === 0) return "en";
    return "";
  }

  function store(kind) {
    try {
      var s = window[kind];
      var t = "__sp_t";
      s.setItem(t, "1");
      s.removeItem(t);
      return s;
    } catch (e) {
      return null;
    }
  }

  function alternates() {
    var map = {};
    var links = document.getElementsByTagName("link");
    for (var i = 0; i < links.length; i++) {
      var l = links[i];
      if (String(l.getAttribute("rel") || "").toLowerCase() !== "alternate") continue;
      var h = String(l.getAttribute("hreflang") || "").toLowerCase();
      if (!h || h === "x-default") continue;
      var k = norm(h);
      if (k && !map[k]) map[k] = l.getAttribute("href");
    }
    return map;
  }

  // 대체 주소(절대 주소)를 지금 사이트 안의 경로로 바꾼다 — www·로컬 서버에서도 같은 호스트에 머문다.
  function pathOf(href) {
    var a = document.createElement("a");
    a.href = href;
    var p = a.pathname || "/";
    if (p.charAt(0) !== "/") p = "/" + p; // 옛 IE
    return p;
  }

  // 1) 자동 이동
  try {
    var html = document.documentElement;
    var cur = norm(html.getAttribute("lang"));
    var ua = navigator.userAgent || "";
    var search = location.search || "";
    var ls = store("localStorage");
    var ss = store("sessionStorage");
    var alts = alternates();
    var go = !!(cur && ls && ss && !BOT.test(ua) && !/[?&]lang=keep(&|$)/.test(search));
    if (go) {
      var last = parseInt(ss.getItem(HOP) || "0", 10) || 0;
      var now = new Date().getTime();
      if (last && now - last < 10000 && now >= last) go = false;
    }
    if (go) {
      var want = norm(ls.getItem(KEY));
      if (!want) {
        var langs = navigator.languages;
        var first = langs && langs.length ? langs[0] : (navigator.language || navigator.userLanguage || "");
        want = norm(first) || "en";
      }
      if (want !== cur && alts[want]) {
        var target = pathOf(alts[want]);
        if (target !== location.pathname) {
          ss.setItem(HOP, String(new Date().getTime()));
          location.replace(target + search + (location.hash || ""));
        }
      }
    }
  } catch (e) { /* 아무것도 하지 않는다 */ }

  // 2) 언어 메뉴 클릭 → 선택 저장
  try {
    var onClick = function (ev) {
      try {
        var t = ev.target || ev.srcElement;
        while (t && t.nodeType === 1 && !(t.tagName === "A" && t.getAttribute("data-sp-lang"))) t = t.parentNode;
        if (!t || t.nodeType !== 1) return;
        var ls2 = store("localStorage");
        if (ls2) ls2.setItem(KEY, t.getAttribute("data-sp-lang"));
      } catch (e2) { /* 저장 실패해도 링크 이동은 그대로 */ }
    };
    if (document.addEventListener) document.addEventListener("click", onClick, true);
    else if (document.attachEvent) document.attachEvent("onclick", onClick);
  } catch (e) { /* 무시 */ }

  // 3) 머리말 언어 드롭다운(<details>) — 바깥 클릭·Esc 로 닫기(JS 없어도 메뉴 자체는 동작)
  try {
    var closeAll = function (except) {
      var ds = document.querySelectorAll ? document.querySelectorAll("details.lang-menu[open]") : [];
      for (var i = 0; i < ds.length; i++) if (ds[i] !== except) ds[i].removeAttribute("open");
    };
    if (document.addEventListener) {
      document.addEventListener("click", function (ev) {
        try {
          var t = ev.target;
          while (t && t.nodeType === 1 && !(t.tagName === "DETAILS" && /(^|\s)lang-menu(\s|$)/.test(t.className))) t = t.parentNode;
          closeAll(t && t.nodeType === 1 ? t : null);
        } catch (e3) { /* 무시 */ }
      });
      document.addEventListener("keydown", function (ev) {
        try { if (ev.key === "Escape" || ev.keyCode === 27) closeAll(null); } catch (e4) { /* 무시 */ }
      });
    }
  } catch (e) { /* 무시 */ }
})();
