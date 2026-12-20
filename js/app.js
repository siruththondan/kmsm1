/* KMSM reading site: preferences, top bar, contents drawer, search, tables, continue-reading.
   Everything here is an enhancement: every page reads fine with JavaScript off. */
(function () {
  "use strict";
  var d = document, root = d.documentElement, ROOT = root.getAttribute("data-root") || "";
  var PREF = "kmsm1.prefs", LAST = "kmsm1.last";
  function $(s, c) { return (c || d).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); }
  function load(k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function anyOpen() { return $$("dialog[open]").length > 0; }

  /* ---------- reading preferences ("Aa") ---------- */
  var prefs = load(PREF) || {};
  var DEF_FS = 19;
  function apply() {
    var theme = prefs.theme || "paper";
    root.setAttribute("data-theme", theme);
    if (prefs.size) root.style.setProperty("--fs", prefs.size + "px"); else root.style.removeProperty("--fs");
    prefs.lh ? root.setAttribute("data-lh", prefs.lh) : root.removeAttribute("data-lh");
    prefs.width ? root.setAttribute("data-width", prefs.width) : root.removeAttribute("data-width");
    prefs.focus ? root.setAttribute("data-focus", "on") : root.removeAttribute("data-focus");
    prefs.paper ? root.setAttribute("data-paper", "on") : root.removeAttribute("data-paper");
    prefs.mode === "turn" ? root.setAttribute("data-mode", "turn") : root.removeAttribute("data-mode");
    prefs.spread === "1" ? root.setAttribute("data-spread", "1") : root.removeAttribute("data-spread");
    if (window.kmsmTurn) window.kmsmTurn();
    syncAa();
  }
  function setPref(k, v) { if (v === null || v === undefined || v === "") delete prefs[k]; else prefs[k] = v; save(PREF, prefs); apply(); }
  var aa = $("#aa");
  function syncAa() {
    if (!aa) return;
    var t = root.getAttribute("data-theme");
    $$("input[name=theme]", aa).forEach(function (i) { i.checked = i.value === t; });
    $$("input[name=lh]", aa).forEach(function (i) { i.checked = i.value === (prefs.lh || "normal"); });
    $$("input[name=width]", aa).forEach(function (i) { i.checked = i.value === (prefs.width || "standard"); });
    $$("input[name=paper]", aa).forEach(function (i) { i.checked = i.value === (prefs.paper ? "on" : "off"); });
    $$("input[name=mode]", aa).forEach(function (i) { i.checked = i.value === (prefs.mode || "scroll"); });
    $$("input[name=spread]", aa).forEach(function (i) { i.checked = i.value === (prefs.spread || "2"); });
    $$("[data-spread]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-spread") === (prefs.spread || "2"))); });
    var f = $("input[name=focus]", aa); if (f) f.checked = !!prefs.focus;
    var o = $("output", aa); if (o) o.textContent = (prefs.size || DEF_FS) + "px";
  }
  if (aa) {
    aa.addEventListener("change", function (e) {
      var n = e.target.name, v = e.target.value;
      if (n === "theme") setPref("theme", v);
      if (n === "lh") setPref("lh", v === "normal" ? null : v);
      if (n === "width") setPref("width", v === "standard" ? null : v);
      if (n === "focus") setPref("focus", e.target.checked ? 1 : null);
      if (n === "paper") setPref("paper", v === "on" ? 1 : null);
      if (n === "mode") setPref("mode", v === "turn" ? "turn" : null);
      if (n === "spread") setPref("spread", v === "1" ? "1" : null);
    });
    $$("[data-fs]", aa).forEach(function (b) {
      b.addEventListener("click", function () {
        var s = Math.max(15, Math.min(26, (prefs.size || DEF_FS) + Number(b.getAttribute("data-fs"))));
        setPref("size", s === DEF_FS ? null : s);
      });
    });
    var rs = $(".reset", aa);
    if (rs) rs.addEventListener("click", function () { prefs = {}; save(PREF, prefs); apply(); });
  }
  apply();

  /* ---------- dialogs ---------- */
  function openDlg(dl) { if (!dl) return; if (dl.showModal) { if (!dl.open) dl.showModal(); } else dl.setAttribute("open", ""); }
  $$("dialog").forEach(function (dl) {
    dl.addEventListener("click", function (e) { if (e.target === dl) dl.close(); });   // click on backdrop
    $$("[data-close]", dl).forEach(function (b) { b.addEventListener("click", function () { dl.close(); }); });
  });

  /* ---------- top bar: auto-hide + progress ---------- */
  var bar = $(".bar"), prog = $(".progress span"), text = $(".text"), lastY = window.scrollY, ticking = false;
  function onScroll() {
    var y = window.scrollY;
    if (bar && !d.body.classList.contains("drawer")) {
      if (y > lastY + 6 && y > 140) bar.classList.add("hide");
      else if (y < lastY - 6 || y < 140) bar.classList.remove("hide");
    }
    lastY = y;
    if (prog && text && root.getAttribute("data-mode") !== "turn") {
      var top = text.getBoundingClientRect().top + y, h = text.offsetHeight - window.innerHeight;
      var p = h > 0 ? Math.min(1, Math.max(0, (y - top) / h)) : 1;
      prog.style.transform = "scaleX(" + p.toFixed(4) + ")";
    }
    ticking = false;
  }
  window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();
  if (bar) bar.addEventListener("focusin", function () { bar.classList.remove("hide"); });

  /* ---------- contents: drawer on small screens, rail on desktop ---------- */
  var rail = $(".rail"), scrim = $(".scrim"), wide = matchMedia("(min-width: 1180px)");
  function drawer(open) {
    if (!rail) return;
    rail.classList.toggle("open", open);
    if (scrim) scrim.classList.toggle("on", open);
    d.body.classList.toggle("drawer", open);
    if (open) { var a = $("a[aria-current]", rail) || $("a", rail); if (a) a.focus({ preventScroll: false }); }
  }
  $$("[data-act=toc]").forEach(function (b) {
    b.addEventListener("click", function (e) {
      if (!rail) return;   // home page: plain link to the contents section
      e.preventDefault();
      if (wide.matches && !root.hasAttribute("data-focus")) {
        var off = root.getAttribute("data-rail") === "off";
        off ? root.removeAttribute("data-rail") : root.setAttribute("data-rail", "off");
      } else drawer(!rail.classList.contains("open"));
    });
  });
  $$("[data-act=toc-close]").forEach(function (b) { b.addEventListener("click", function (e) { e.preventDefault(); drawer(false); }); });
  if (scrim) scrim.addEventListener("click", function () { drawer(false); });
  if (rail) {
    rail.addEventListener("click", function (e) { if (e.target.closest("a") && !wide.matches) drawer(false); });
    var cur = $("a[aria-current]", rail);
    if (cur && wide.matches) cur.scrollIntoView({ block: "center" });
    if (location.hash === "#toc") { history.replaceState(null, "", location.pathname); if (!wide.matches) drawer(true); }
  }

  /* ---------- search (index fetched on first open only) ---------- */
  var sd = $("#search"), q = $("#q"), res = $("#srch-res"), st = $("#srch-status"), idx = null, loading = null, timer = 0;
  function norm(s) { return s.normalize("NFC").replace(/[​-‍﻿]/g, "").toLowerCase(); }
  function getIndex() {
    if (idx) return Promise.resolve(idx);
    if (!loading) {
      st.textContent = "தேடல் அட்டவணை ஏற்றப்படுகிறது… Loading the search index…";
      loading = fetch(ROOT + "data/search-index.json").then(function (r) { return r.json(); }).then(function (j) {
        j.n = j.e.map(function (e) { return norm(e[2]); });
        idx = j; return j;
      }).catch(function () { st.textContent = "தேடல் அட்டவணையை ஏற்ற முடியவில்லை. Could not load the search index."; loading = null; throw 0; });
    }
    return loading;
  }
  function snippet(t, nt, at, len) {
    var a = Math.max(0, at - 70), b = Math.min(t.length, at + len + 110);
    return (a > 0 ? "… " : "") + esc(t.slice(a, at)) + "<mark>" + esc(t.slice(at, at + len)) + "</mark>" + esc(t.slice(at + len, b)) + (b < t.length ? " …" : "");
  }
  function runSearch() {
    var raw = q.value.trim();
    if (raw.length < 2) { res.innerHTML = ""; st.textContent = raw ? "இன்னும் ஒரு எழுத்து… Type at least two characters." : ""; return; }
    getIndex().then(function (j) {
      var nq = norm(raw), out = [], total = 0;
      for (var i = 0; i < j.n.length; i++) {
        var at = j.n[i].indexOf(nq);
        if (at < 0) continue;
        total++;
        if (out.length < 80) out.push([i, at]);
      }
      st.textContent = total ? total + " இடங்களில் · " + total + (total === 1 ? " match" : " matches") + (total > 80 ? " (முதல் 80 · first 80 shown)" : "") : "எதுவும் கிடைக்கவில்லை · No matches.";
      res.innerHTML = out.map(function (m) {
        var e = j.e[m[0]], ch = j.c[e[0]], lab = j.l[e[1]] || "";
        var href = ROOT + "chapters/" + ch[0] + "#p" + ("000" + e[1]).slice(-4);
        return '<li><a href="' + href + '"><span class="m">' + esc(ch[1]) + (lab ? " · பக். " + esc(lab) : "") +
          '</span><span class="s">' + snippet(e[2], j.n[m[0]], m[1], nq.length) + "</span></a></li>";
      }).join("");
    }).catch(function () {});
  }
  function openSearch() {
    if (!sd) return;
    openDlg(sd); q.focus(); q.select();
    getIndex().then(function () { if (q.value.trim()) runSearch(); else st.textContent = "தமிழிலோ ஆங்கிலத்திலோ தேடலாம் · Search Tamil or English text, numbers too."; }).catch(function () {});
  }
  if (q) {
    q.addEventListener("input", function () { clearTimeout(timer); timer = setTimeout(runSearch, 140); });
    q.addEventListener("keydown", function (e) {
      if (e.key === "Enter") { var a = $("a", res); if (a) { e.preventDefault(); location.href = a.href; sd.close(); } }
      if (e.key === "ArrowDown") { var f = $("a", res); if (f) { e.preventDefault(); f.focus(); } }
    });
    res.addEventListener("keydown", function (e) {
      var li = e.target.closest("li"); if (!li) return;
      if (e.key === "ArrowDown" && li.nextElementSibling) { e.preventDefault(); $("a", li.nextElementSibling).focus(); }
      if (e.key === "ArrowUp") { e.preventDefault(); li.previousElementSibling ? $("a", li.previousElementSibling).focus() : q.focus(); }
    });
    res.addEventListener("click", function (e) { if (e.target.closest("a")) sd.close(); });
  }
  $$("[data-act=search]").forEach(function (b) { b.addEventListener("click", function (e) { e.preventDefault(); openSearch(); }); });
  $$("[data-act=aa]").forEach(function (b) { b.addEventListener("click", function (e) { e.preventDefault(); syncAa(); openDlg(aa); }); });

  /* ---------- keys: ← → chapters, / search, Esc ---------- */
  d.addEventListener("keydown", function (e) {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    var t = e.target, typing = t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
    if (e.key === "Escape") { if (rail && rail.classList.contains("open")) drawer(false); return; }
    if (typing || anyOpen()) return;
    if (e.key === "/") { e.preventDefault(); openSearch(); return; }
    if ((e.key === "ArrowLeft" || e.key === "ArrowRight") && root.getAttribute("data-mode") === "turn" && window.kmsmStep) {
      e.preventDefault(); window.kmsmStep(e.key === "ArrowLeft" ? -1 : 1); return;
    }
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      var l = $('link[rel="' + (e.key === "ArrowLeft" ? "prev" : "next") + '"]');
      if (l) location.href = l.href;
    }
  });

  /* ---------- tables: edge fades + expand ---------- */
  function fades(w) {
    var s = $(".tbl-scroll", w); if (!s) return;
    var max = s.scrollWidth - s.clientWidth;
    w.classList.toggle("fl", s.scrollLeft > 2);
    w.classList.toggle("fr", max > 2 && s.scrollLeft < max - 2);
  }
  var tbls = $$(".text .tbl");
  tbls.forEach(function (w) {
    var s = $(".tbl-scroll", w);
    s.addEventListener("scroll", function () { fades(w); }, { passive: true });
    fades(w);
  });
  window.addEventListener("resize", function () { tbls.forEach(fades); });
  var tx = $("#tblx");
  d.addEventListener("click", function (e) {
    var b = e.target.closest(".tbl-x"); if (!b || !tx) return;
    var w = b.closest(".tbl"), body = $(".tblx-body", tx);
    body.innerHTML = "";
    var c = w.cloneNode(true); var tools = $(".tbl-tools", c); if (tools) tools.remove();
    body.appendChild(c); openDlg(tx);
  });


  /* ---------- sheets: page-turn reveal; facsimile pages scaled to the column ---------- */
  var sheets = $$(".sheet");
  if ("IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var vh = window.innerHeight;
    var so = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); so.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -8% 0px" });
    sheets.forEach(function (s) { if (s.getBoundingClientRect().top > vh) { s.classList.add("pre"); so.observe(s); } });
  }
  var faxes = $$(".fax");
  var scaleFax = function (one) {
    (one && one.nodeType === 1 ? [one] : faxes).forEach(function (f) {
      var w = f.clientWidth, pw = 552;   /* 414pt */
      var mh = Number(f.getAttribute("data-maxh")) || 0, fh = parseFloat(f.style.getPropertyValue("--fh")) || 0;
      var sc = Math.min(1.35, w / pw); if (mh && fh) sc = Math.min(w / pw, mh / (fh * 4 / 3));
      if (w) f.style.setProperty("--s", sc.toFixed(4));
    });
  };
  if (faxes.length) { scaleFax(); window.addEventListener("resize", scaleFax); if (window.ResizeObserver) new ResizeObserver(scaleFax).observe(d.body); }


  /* ---------- turn-pages mode: the chapter becomes a book whose leaves curl and turn
     (StPageFlip 2.0.7, MIT, js/page-flip.js, loaded only in this mode) ---------- */
  var text = $("main.text"), cnt = $(".turnbar .cnt"), pn = $(".pn"), pf = null, pages = [];
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function isTurn() { return root.getAttribute("data-mode") === "turn"; }
  function spread() { return prefs.spread !== "1"; }
  var bookKey = isTurn() + "|" + spread();
  function sheetFor(id) {      /* book page holding this id */
    if (!id) return -1;
    var el = d.getElementById(id); if (!el) return -1;
    var pg = el.closest(".bpage"); return pg ? pages.indexOf(pg) : -1;
  }
  function sheetOf(p) { return pages[p] ? $(".sheet", pages[p]) : null; }   /* printed page on book page p */
  function firstPart(p) {     /* the sheet that carries the id (first book page of that printed page) */
    for (var i = p; i >= 0; i--) { var s = sheetOf(i); if (s && s.id) return s; }
    return null;
  }
  function two() { return pf && pf.getOrientation() === "landscape"; }
  /* the whole book, not one chapter: neighbouring chapters are fetched and joined on as you read */
  var ready = false;
  function later(fn) { (window.requestIdleCallback || function (f) { return setTimeout(f, 400); })(fn, { timeout: 2500 }); }
  var chapters = [], loading = null, pfState = "read", shown = null, geo = null, room = 0, sink = null, meas = null;
  function chapterOf(p) {
    var f = pages[p] && pages[p].getAttribute("data-ch");
    for (var i = 0; i < chapters.length; i++) if (chapters[i].file === f) return chapters[i];
    return null;
  }
  function chapterRange(c) {
    var a = -1, b = -1;
    for (var i = 0; i < pages.length; i++) if (pages[i].getAttribute("data-ch") === c.file) { if (a < 0) a = i; b = i; }
    return [a, b];
  }
  function showChapter(c, sheet) {
    if (shown !== c) {
      shown = c;
      root.setAttribute("data-chapter", c.file); root.setAttribute("data-title", c.title);
      if (c.doctitle) d.title = c.doctitle;
      var bc = $(".bar-ch"); if (bc) bc.textContent = c.title;
      $$(".rail a.ch").forEach(function (a) {
        if (a.pathname === c.path) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
      });
      var lp = $('link[rel="prev"]'), ln = $('link[rel="next"]');
      if (lp && c.prev) lp.href = c.prev; if (ln && c.next) ln.href = c.next;
    }
    history.replaceState(null, "", c.path + (sheet && sheet.id ? "#" + sheet.id : ""));
  }
  function status(p) {
    var s = sheetOf(p), c = chapterOf(p), first = firstPart(p);
    if (c) {
      var r = chapterRange(c), n = r[1] - r[0] + 1, at = p - r[0] + 1;
      if (cnt) cnt.textContent = (s && s.getAttribute("data-n") ? "பக். " + s.getAttribute("data-n") + " · " : "") + at + " / " + n;
      if (prog) prog.style.transform = "scaleX(" + Math.min(1, (at + (two() ? 1 : 0)) / n).toFixed(4) + ")";
      showChapter(c, first && pages.indexOf(first.closest(".bpage")) >= r[0] ? first : null);
    }
    if (first && first.id) save(LAST, { f: root.getAttribute("data-chapter"), id: first.id, t: root.getAttribute("data-title"), n: first.getAttribute("data-n") });
    if (ready) {
      if (pages.length - p < 30) later(function () { grow(1); });
      if (p < 30) later(function () { grow(-1); });
    }
  }
  window.kmsmStep = function (k) {
    if (!pf || pfState !== "read") return;
    var p = pf.getCurrentPageIndex();
    if (k > 0 ? p + (two() ? 2 : 1) >= pages.length : p <= 0) { if (ready) grow(k); return; }   /* the end of what is loaded */
    if (k > 0) pf.flipNext("bottom"); else pf.flipPrev("bottom");
  };
  /* lay out one chapter (its opening page and its printed pages) as book pages */
  function flowPart(c, withOpening, list, padEnd) {
    sink = [];
    if (withOpening) { var oi = newPage(meas, geo, "opening"); c.open.forEach(function (e) { oi.appendChild(e); }); }
    list.forEach(function (sh) { flowSheet(sh, meas, geo, room); });
    if (padEnd && geo.cols === 2 && sink.length % 2) newPage(meas, geo, "blank");
    while (meas.firstChild) meas.removeChild(meas.firstChild);
    sink.forEach(function (pg) { pg.setAttribute("data-ch", c.file); pg.style.width = pg.style.height = ""; });
    var out = sink; sink = null; return out;
  }
  function flowChapter(c) { return flowPart(c, true, c.sheets, true); }
  /* join pages onto the book when it is not mid-turn */
  function join(np, atStart) {
    return new Promise(function (done) {
      (function go() {
        if (pfState !== "read") { setTimeout(go, 150); return; }
        var cur = pf.getCurrentPageIndex();
        if (atStart) { pages = np.concat(pages); pf.updateFromHtml(pages); pf.turnToPage(cur + np.length); }
        else { pages = pages.concat(np); pf.updateFromHtml(pages); }
        if (scaleFax) scaleFax();
        done();
      })();
    });
  }
  function fetchChapter(url) {
    return fetch(url).then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); }).then(function (html) {
      var doc = new DOMParser().parseFromString(html, "text/html"), h = doc.documentElement;
      var lp = doc.querySelector('link[rel="prev"]'), ln = doc.querySelector('link[rel="next"]');
      var t = doc.querySelector("title");
      return {
        file: h.getAttribute("data-chapter"), title: h.getAttribute("data-title"), doctitle: t ? t.textContent : "",
        path: new URL(url, location.href).pathname,
        prev: lp ? new URL(lp.getAttribute("href"), url).href : null, next: ln ? new URL(ln.getAttribute("href"), url).href : null,
        open: Array.prototype.map.call(doc.querySelectorAll("main.text > .kicker, main.text > h1, main.text > .range, main.text > .orn-svg"), function (e) { return d.importNode(e, true); }),
        sheets: Array.prototype.map.call(doc.querySelectorAll("main.text .sheet"), function (e) { return d.importNode(e, true); })
      };
    });
  }
  function grow(dir) {
    if (!pf || !ready || loading) return loading;
    var edge = dir > 0 ? chapters[chapters.length - 1] : chapters[0], url = edge && (dir > 0 ? edge.next : edge.prev);
    if (!url || !/chapters\//.test(url)) return null;          /* the start or the end of the book */
    loading = fetchChapter(url).then(function (c) {
      var np = flowChapter(c);
      if (dir > 0) chapters.push(c); else chapters.unshift(c);
      return join(np, dir < 0);
    }).catch(function (e) { if (window.console) console.warn("chapter not joined", url, e); if (dir > 0) edge.next = null; else edge.prev = null; })
      .then(function () { loading = null; if (pf) status(pf.getCurrentPageIndex()); });
    return loading;
  }
  /* links into a chapter already in the book (contents, search) turn to that page instead of reloading */
  d.addEventListener("click", function (e) {
    if (!pf || e.defaultPrevented || e.button > 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
    var a = e.target.closest && e.target.closest("a[href]"); if (!a || a.target) return;
    var u = new URL(a.href, location.href); if (u.origin !== location.origin) return;
    var c = null; chapters.forEach(function (x) { if (x.path === u.pathname) c = x; });
    if (!c) return;
    var i = u.hash ? sheetFor(decodeURIComponent(u.hash.slice(1))) : chapterRange(c)[0];
    if (i < 0) i = chapterRange(c)[0];
    if (i < 0) return;
    e.preventDefault();
    pf.turnToPage(i); status(pf.getCurrentPageIndex());
    if (rail && rail.classList.contains("open") && typeof drawer === "function") drawer(false);
    $$("dialog[open]").forEach(function (dl) { if (dl.close) dl.close(); });
  }, true);
  /* where the reader is now, as a sheet id (to keep the place across a mode change) */
  function here() {
    if (pf) { var s = firstPart(pf.getCurrentPageIndex()); return s ? s.id : ""; }
    for (var i = 0; i < sheets.length; i++) if (sheets[i].getBoundingClientRect().bottom > 90) return sheets[i].id;
    return "";
  }
  function reopen() {
    var id = here();
    history.replaceState(null, "", location.pathname + location.search + (id ? "#" + id : ""));
    location.reload();
  }
  window.kmsmTurn = function () {
    if (isTurn() + "|" + spread() !== bookKey) reopen();
  };
  function geometry() {
    var narrow = window.innerWidth < 700, cs = getComputedStyle(text);
    var r = text.getBoundingClientRect();
    var aw = Math.min(r.right, window.innerWidth) - Math.max(r.left, 0) - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 4;
    var bk = $(".book"), top = bk ? bk.getBoundingClientRect().top + window.scrollY : 160;
    var ah = window.innerHeight - top - (narrow ? 8 : 16);
    var RATIO = 414 / 558;                       /* the printed page */
    var H = Math.max(420, ah), W = narrow ? aw : Math.round(H * RATIO);
    var cols = spread() && !narrow && aw >= 2 * 360 ? 2 : 1;
    if (W * cols > aw) { W = Math.floor(aw / cols); if (!narrow) H = Math.min(H, Math.round(W / RATIO)); }
    return { W: W, H: H, cols: cols, narrow: narrow };
  }
  function newPage(book, g, cls) {
    var pg = d.createElement("div"), inn = d.createElement("div");
    pg.className = "bpage" + (cls ? " " + cls : ""); inn.className = "bpage-in"; pg.appendChild(inn);
    pg.style.width = g.W + "px"; pg.style.height = g.H + "px";
    if (book === meas) while (meas.firstChild) meas.removeChild(meas.firstChild);   /* measure one page at a time */
    book.appendChild(pg); (sink || pages).push(pg);
    return inn;
  }
  /* flow one printed page (a sheet) over as many book pages as it needs, block by block */
  function flowSheet(s, book, g, room) {
    var rh = $(".rh", s), sb = $(".sb", s), blocks = sb ? Array.prototype.slice.call(sb.children) : [];
    function part(first) {
      var inn = newPage(book, g), sh = first ? s : s.cloneNode(false), body = sb;
      if (!first) {
        sh.removeAttribute("id"); sh.classList.add("part2");
        if (rh) sh.appendChild(rh.cloneNode(true));
        body = sb.cloneNode(false); sh.appendChild(body);
      }
      inn.appendChild(sh);
      return { inn: inn, body: body, pg: inn.parentNode };
    }
    if (!sb) { var only = part(true); if (only.inn.offsetHeight > room) only.pg.classList.add("over"); return; }
    blocks.forEach(function (b) { sb.removeChild(b); });
    var cur = part(true);
    function place(b) {
      var fx = b.classList && b.classList.contains("fax");
      if (fx) b.setAttribute("data-maxh", room - 6);
      cur.body.appendChild(b);
      if (fx && scaleFax) scaleFax(b);
      if (cur.inn.offsetHeight <= room) return;
      if (b.tagName === "P" && gaps(b).length > 12) {          /* split the paragraph between words */
        cur.body.removeChild(b);
        var n = gaps(b).length, lo = 0, hi = n - 1, best = -1;
        while (lo <= hi) {
          var mid = (lo + hi) >> 1, h = cut(b, mid, true);
          cur.body.appendChild(h);
          var ok = cur.inn.offsetHeight <= room;
          cur.body.removeChild(h);
          if (ok) { best = mid; lo = mid + 1; } else hi = mid - 1;
        }
        if (best >= 5) {
          var head = cut(b, best, true), tail = cut(b, best, false);
          head.classList.add("phead");
          $$("[id]", head).forEach(function (e) { var t = tail.querySelector('[id="' + e.id + '"]'); if (t) t.removeAttribute("id"); });
          cur.body.appendChild(head);
          cur = part(false);
          place(tail);
          return;
        }
        cur.body.appendChild(b);
      }
      if (cur.body.children.length > 1) { cur.body.removeChild(b); cur = part(false); place(b); return; }
      cur.pg.classList.add("over");    /* a table or figure taller than a page: it scrolls inside */
    }
    blocks.forEach(place);
  }
  /* word gaps inside an element, as [text node, offset just after the space] */
  function gaps(el) {
    var out = [], w = d.createTreeWalker(el, NodeFilter.SHOW_TEXT), t, re = /\s+/g, m;
    while ((t = w.nextNode())) { re.lastIndex = 0; while ((m = re.exec(t.data))) out.push([t, m.index + m[0].length]); }
    return out;
  }
  /* copy of el cut at word gap k: the head (words before it) or the tail (words after) */
  function cut(el, k, headPart) {
    var c = el.cloneNode(true), g = gaps(c)[k], r = d.createRange();
    if (headPart) { r.setStart(g[0], g[1]); r.setEndAfter(c.lastChild); }
    else { r.setStartBefore(c.firstChild); r.setEnd(g[0], g[1]); c.removeAttribute("id"); c.classList.add("pcont"); }
    r.deleteContents();
    return c;
  }
  function buildBook() {
    root.classList.add("booked");
    var book = d.createElement("div");
    book.className = "book";
    meas = d.createElement("div"); meas.className = "book-measure"; text.appendChild(meas);
    text.insertBefore(book, sheets[0].parentNode === text ? sheets[0] : (pn && pn.parentNode === text ? pn : null));
    window.scrollTo(0, 0);
    var g = geometry();
    geo = g; room = g.H - (g.narrow ? 34 : 56);
    var lp = $('link[rel="prev"]'), ln = $('link[rel="next"]');
    var first = {
      file: root.getAttribute("data-chapter"), title: root.getAttribute("data-title"), doctitle: d.title,
      path: location.pathname, prev: lp ? lp.href : null, next: ln ? ln.href : null,
      open: $$(".text > .kicker, .text > h1, .text > .range, .text > .orn-svg").map(function (e) { return e.cloneNode(true); }),
      sheets: sheets.slice()
    };
    chapters = [first];
    var hid = location.hash.slice(1), hel = hid && d.getElementById(hid), hs = hel && hel.closest(".sheet");
    var si = hs ? Math.max(0, sheets.indexOf(hs)) : 0;
    var headList = sheets.slice(0, si), restList = sheets.slice(si);
    pages = flowPart(first, si === 0, restList.slice(0, 3), restList.length <= 3);
    restList = restList.slice(3);
    pages.forEach(function (pg) { book.appendChild(pg); });
    book.style.height = g.H + "px"; book.style.width = (g.W * g.cols) + "px";
    var start = 0, h = sheetFor(location.hash.slice(1)), at = null;
    try { at = sessionStorage.getItem("kmsm1.at"); sessionStorage.removeItem("kmsm1.at"); } catch (e) {}
    if (h >= 0) start = h; else if (at === "last") start = pages.length - 1;
    shown = null;
    pf = new window.St.PageFlip(book, {
      width: g.W, height: g.H, size: "fixed", autoSize: false,
      minWidth: g.W, maxWidth: g.W, minHeight: g.H, maxHeight: g.H, usePortrait: true, showCover: false,
      startPage: start, flippingTime: reduce ? 1 : 850, maxShadowOpacity: 0.5, drawShadow: true,
      mobileScrollSupport: false, swipeDistance: 30, showPageCorners: true
    });
    pf.on("flip", function (e) { status(e.data); if (scaleFax) scaleFax(); });
    pf.on("changeState", function (e) { pfState = e.data; if (scaleFax) scaleFax(); });
    pf.loadFromHTML(pages);
    if (scaleFax) { scaleFax(); setTimeout(scaleFax, 60); }
    status(pf.getCurrentPageIndex());
    /* the rest of this chapter: a few printed pages at a time while the browser is idle */
    (function more() {
      if (restList.length) {
        later(function () {
          var buf = [];
          while (restList.length && buf.length < 40) buf = buf.concat(flowPart(first, false, restList.splice(0, 3), !restList.length));
          join(buf, false).then(more);
        });
      } else if (headList.length || si > 0) {
        later(function () {
          var hp = flowPart(first, true, headList, false); headList = []; si = 0;
          join(hp, true).then(more);
        });
      } else { ready = true; status(pf.getCurrentPageIndex()); }
    })();
    if (window.ResizeObserver) {
      var tw0 = text.clientWidth, rt2 = 0;
      new ResizeObserver(function () {
        clearTimeout(rt2);
        rt2 = setTimeout(function () { if (Math.abs(text.clientWidth - tw0) > 40) reopen(); }, 300);
      }).observe(text);
    }
    var w0 = window.innerWidth, rt = 0;
    window.addEventListener("resize", function () {
      clearTimeout(rt);
      rt = setTimeout(function () { if (Math.abs(window.innerWidth - w0) > 40) reopen(); }, 300);
    });
  }
  if (isTurn() && text && sheets.length) {
    var sc = d.createElement("script");
    sc.src = ROOT + "js/page-flip.js";
    sc.onload = function () { try { buildBook(); } catch (e) { root.classList.remove("booked"); if (window.console) console.error(e); } };
    d.head.appendChild(sc);
  }
  $$("[data-turn]").forEach(function (b) { b.addEventListener("click", function () { window.kmsmStep(Number(b.getAttribute("data-turn"))); }); });
  $$("[data-spread]").forEach(function (b) { b.addEventListener("click", function () { setPref("spread", b.getAttribute("data-spread") === "1" ? "1" : null); }); });
  window.addEventListener("hashchange", function () {
    if (!pf) return;
    var h = sheetFor(location.hash.slice(1)); if (h >= 0) pf.turnToPage(h);
  });

  /* ---------- continue reading ---------- */
  var chap = root.getAttribute("data-chapter");
  if (chap && "IntersectionObserver" in window) {
    var marks = $$(".text .sheet"), seen = null, t0 = 0;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (en.boundingClientRect.top < window.innerHeight * 0.5) seen = en.target;
      });
      clearTimeout(t0);
      t0 = setTimeout(function () {
        if (!seen) return;
        save(LAST, { f: chap, id: seen.id, t: root.getAttribute("data-title"), n: seen.getAttribute("data-n") });
      }, 600);
    }, { rootMargin: "0px 0px -50% 0px" });
    marks.forEach(function (m) { io.observe(m); });
    if (!marks.length) save(LAST, { f: chap, id: "", t: root.getAttribute("data-title"), n: "" });
  }
  var cont = $("#continue");
  if (cont) {
    var last = load(LAST);
    if (last && last.f) {
      var a = $("a", cont);
      a.href = ROOT + "chapters/" + last.f + (last.id ? "#" + last.id : "");
      $(".ct", cont).textContent = last.t + (last.n ? " · பக். " + last.n : "");
      cont.hidden = false;
    }
  }

  /* ---------- downloads follow data/book.json ---------- */
  var dls = $$("[data-dl]");
  if (dls.length) {
    fetch(ROOT + "data/book.json").then(function (r) { return r.json(); }).then(function (b) {
      dls.forEach(function (el) {
        var k = el.getAttribute("data-dl"), x = (b.downloads || []).filter(function (o) { return o.id === k; })[0];
        if (!x) return;
        if (x.href) el.href = x.href;
        var sz = $(".sz", el); if (sz && x.format) sz.textContent = x.format + (x.size ? " · " + x.size : "");
      });
      $$("[data-tva]").forEach(function (el) { if (b.tva && b.tva.url) el.href = b.tva.url; });
    }).catch(function () {});
  }
})();
