/* Routerel — site. JavaScript mic, fără biblioteci. Se încarcă cu „defer” (nu blochează afișarea). */

/* =====================================================================
   SETĂRI — SINGURUL LOC DE MODIFICAT
   ===================================================================== */

// 1) Linkul Google Play.
//    Gol ("")  → butoanele arată „În curând pe Google Play” (fără link).
//    Când aplicația e publică, pune linkul de mai jos între ghilimele și urcă site-ul:
//    "https://play.google.com/store/apps/details?id=ro.routerel.app"
//    Fiecare pagină adaugă singură de unde vine instalarea (referrer cu utm_source=routerel.app, utm_medium, utm_campaign),
//    din data-utm-medium / data-utm-campaign de pe <html>; în Play Console se vede la sursele de achiziție.
var PLAY_URL = "https://play.google.com/store/apps/details?id=ro.routerel.app";

// 2) Prețurile abonamentelor, în lei (cu punct zecimal, ca în exemplu). Apar pe paginile în română.
//    Se schimbă aici și apar peste tot: prețul, „adică X lei/lună” și reducerea față de lunar.
//    Prețul real e mereu cel din Google Play; țineți-le la fel.
var PRICES = {
  monthly: 49.99,    // Lunar
  quarterly: 124.99, // La 3 luni (Recomandat)
  yearly: 399.99     // Anual
};

// 3) Prețurile în dolari (USD), afișate pe paginile în engleză.
//    Din Play Console, prețurile pentru Statele Unite (confirmate de Sorin, 2026-11-06).
var PRICES_USD = {
  monthly: 10.99,    // Monthly
  quarterly: 25.99,  // Every 3 months (Recommended)
  yearly: 84.99      // Yearly
};

// 4) Cloudflare Web Analytics (numărul de vizite, fără cookie-uri; vezi politica de confidențialitate, secțiunea despre site).
//    Codul site-ului din Cloudflare → Web Analytics → routerel.app → Manage site (nu e secret: apare în orice pagină).
//    Se pornește doar pe routerel.app, nu pe calculator (localhost), ca probele să nu fie numărate. Gol ("") → oprit.
var CF_ANALYTICS_TOKEN = "770e57b2a5224f4d944b0b5b2de53a5f";

// 5) Sfaturile CCNA pe email: funcția din Supabase care primește abonările și confirmările (formularul de la finalul paginilor
//    și pagina /confirmare/). Nu se trimite nimic acolo până nu apasă omul butonul sau nu deschide linkul din email.
var NEWSLETTER_URL = "https://ecljpuvxljmwivwoxzyk.supabase.co/functions/v1/newsletter";

/* ===================================================================== */

(function () {
  "use strict";
  var doc = document.documentElement;
  var lang = (doc.getAttribute("lang") || "ro").slice(0, 2);
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  doc.classList.add("js");

  /* ---------- Google Play: „În curând” sau link ---------- */
  // Linkul din Play cu referrer-ul paginii (ex. utm_medium=guide, utm_campaign=<slug>), ca să se vadă ce pagină aduce instalări.
  // Fără data-utm-* pe <html> (sau dacă PLAY_URL are deja un referrer) rămâne PLAY_URL, neschimbat.
  function playHref() {
    var medium = doc.getAttribute("data-utm-medium"), campaign = doc.getAttribute("data-utm-campaign");
    if (!medium || !campaign || /[?&]referrer=/.test(PLAY_URL)) return PLAY_URL;
    var ref = "utm_source=routerel.app&utm_medium=" + medium + "&utm_campaign=" + campaign;
    return PLAY_URL + (PLAY_URL.indexOf("?") < 0 ? "?" : "&") + "referrer=" + encodeURIComponent(ref);
  }
  // App Store (doar când pagina e construită cu APP_STORE_LIVE: <html data-appstore="…"> și clasa app-ios; altfel nimic din cele de mai jos nu face nimic).
  // Linkul cu campania paginii (ct=<medium>-<campaign>, la fel ca referrer-ul din Play); insignele .appstore au deja linkul simplu în HTML.
  function appStoreHref() {
    var base = doc.getAttribute("data-appstore") || "";
    var medium = doc.getAttribute("data-utm-medium"), campaign = doc.getAttribute("data-utm-campaign");
    if (!base || !medium || !campaign) return base;
    var ct = (medium + "-" + campaign).replace(/[^A-Za-z0-9_-]/g, "-").slice(0, 40);
    return base + (base.indexOf("?") < 0 ? "?" : "&") + "ct=" + ct;
  }
  function setupPlay() {
    var live = typeof PLAY_URL === "string" && /^https:\/\/play\.google\.com\//.test(PLAY_URL);
    var href = live ? playHref() : "";
    var apple = doc.getAttribute("data-appstore") ? appStoreHref() : "";
    if (apple) {
      var badges = document.querySelectorAll("a.appstore[data-appstore]");
      for (var b = 0; b < badges.length; b++) badges[b].setAttribute("href", apple);
    }
    doc.classList.toggle("play-live", live);
    doc.classList.toggle("play-soon", !live);
    var els = document.querySelectorAll("[data-play]");
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (live && apple && !el.classList.contains("play")) {
        // buton general („Încearcă gratuit”, planurile, linkul din text): iPhone → App Store, Android → Play, calculator → secțiunea cu ambele insigne (dacă o are)
        var isIos = doc.classList.contains("is-ios"), isAndroid = doc.classList.contains("is-android");
        el.setAttribute("href", isIos ? apple : (!isAndroid && el.getAttribute("data-store-href")) || href);
        el.setAttribute("rel", "noopener");
        el.removeAttribute("aria-disabled");
        el.removeAttribute("role");
        el.removeAttribute("tabindex");
      } else if (live) {
        el.setAttribute("href", href);
        el.setAttribute("rel", "noopener");
        el.removeAttribute("aria-disabled");
        el.removeAttribute("role");
        el.removeAttribute("tabindex");
      } else if (el.hasAttribute("data-soon-href")) {
        // cât timp aplicația nu e publică, butonul duce la o secțiune a site-ului (ex. prețurile)
        el.setAttribute("href", el.getAttribute("data-soon-href"));
        el.removeAttribute("aria-disabled");
      } else {
        el.removeAttribute("href");
        el.setAttribute("aria-disabled", "true");
      }
    }
  }

  /* ---------- iPhone / iPad: aplicația e deocamdată doar pe Android ---------- */
  // html.is-ios ascunde butoanele Google Play din îndemnurile ghidurilor / tools și arată „Deocamdată doar pe Android”
  // (.cta-ios, .cta-inline-ios în style.css). iPad-ul nou se prezintă ca Mac, dar are ecran tactil.
  function setupPlatform() {
    var ua = navigator.userAgent || "";
    var ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && (navigator.maxTouchPoints || 0) > 1);
    doc.classList.toggle("is-ios", ios);
    doc.classList.toggle("is-android", /Android/.test(ua));
  }

  /* ---------- Prețuri: lei pe paginile în română, dolari pe cele în engleză ---------- */
  function fmt(n) {
    var s = n.toFixed(2);
    return lang === "ro" ? s.replace(".", ",") + " lei" : "$" + s;
  }
  function floor2(n) { return Math.floor(n * 100 + 1e-6) / 100; }
  function setupPrices() {
    var P = lang === "ro" ? PRICES : PRICES_USD;
    var per = { monthly: P.monthly, quarterly: floor2(P.quarterly / 3), yearly: floor2(P.yearly / 12) };
    var q = function (sel, fn) { var l = document.querySelectorAll(sel); for (var i = 0; i < l.length; i++) fn(l[i]); };
    q("[data-price]", function (el) { var k = el.getAttribute("data-price"); if (P[k]) el.textContent = fmt(P[k]); });
    q("[data-permonth]", function (el) { var k = el.getAttribute("data-permonth"); if (per[k]) el.textContent = fmt(per[k]); });
    q("[data-save]", function (el) {
      var k = el.getAttribute("data-save");
      var pct = Math.floor((1 - per[k] / P.monthly) * 100 + 1e-6);
      el.textContent = "−" + pct + "%";
      if (pct <= 0) el.hidden = true;
    });
    // Economia față de lunar, în bani (nu doar procent), și prețul anualului pe zi (rotunjit în sus: „sub X pe zi”).
    var months = { quarterly: 3, yearly: 12 };
    q("[data-saved]", function (el) {
      var k = el.getAttribute("data-saved");
      var s = Math.round((P.monthly * months[k] - P[k]) * 100) / 100;
      if (s <= 0) { el.hidden = true; return; }
      el.textContent = lang === "ro" ? "Economisești " + fmt(s) + " față de lunar" : "You save " + fmt(s) + " vs monthly";
    });
    q("[data-perday]", function (el) {
      var d = Math.ceil(P[el.getAttribute("data-perday")] / 365 * 100 - 1e-6) / 100;
      el.textContent = lang === "ro" ? "Sub " + fmt(d) + " pe zi" : "Under " + fmt(d) + " a day";
    });
    q("[data-from-permonth]", function (el) { el.textContent = fmt(Math.min(per.monthly, per.quarterly, per.yearly)); });
  }

  /* ---------- Limba aleasă (cookie „lang”, citit de funcția Cloudflare la intrarea pe site) ---------- */
  function setupLangChoice() {
    document.addEventListener("click", function (e) {
      var a = e.target && e.target.closest ? e.target.closest(".lang-switch a[hreflang], a[data-set-lang]") : null;
      if (!a || (a.getAttribute("href") || "").charAt(0) === "#") return; // ancorele din aceeași pagină (ex. paginile legale) nu schimbă limba site-ului
      var l = a.getAttribute("data-set-lang") || a.getAttribute("hreflang");
      if (l !== "ro" && l !== "en") return;
      try {
        document.cookie = "lang=" + l + "; Max-Age=31536000; Path=/; SameSite=Lax" + (location.protocol === "https:" ? "; Secure" : "");
      } catch (err) { /* cookie-uri blocate: comutatorul merge oricum, doar nu se ține minte */ }
    });
  }

  /* ---------- Tema (luminoasă / întunecată), ținută minte ---------- */
  function setupTheme() {
    var btns = document.querySelectorAll("[data-theme-toggle]");
    var mq = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
    function current() {
      var t = doc.getAttribute("data-theme");
      if (t === "dark" || t === "light") return t;
      return mq && mq.matches ? "dark" : "light";
    }
    function label() {
      var dark = current() === "dark";
      var txt = lang === "ro" ? (dark ? "Treci la tema luminoasă" : "Treci la tema întunecată") : (dark ? "Switch to light theme" : "Switch to dark theme");
      for (var i = 0; i < btns.length; i++) { btns[i].setAttribute("aria-label", txt); btns[i].setAttribute("title", txt); }
    }
    for (var i = 0; i < btns.length; i++) {
      btns[i].addEventListener("click", function () {
        var next = current() === "dark" ? "light" : "dark";
        doc.setAttribute("data-theme", next);
        try { localStorage.setItem("routerel-theme", next); } catch (e) { /* stocare indisponibilă */ }
        var meta = document.querySelector('meta[name="theme-color"]:not([media])');
        if (meta) meta.setAttribute("content", next === "dark" ? "#12151b" : "#ffffff");
        label();
      });
    }
    if (mq && mq.addEventListener) mq.addEventListener("change", label);
    label();
  }

  /* ---------- Meniul de pe telefon ---------- */
  function setupMenu() {
    var btn = document.querySelector("[data-menu-btn]");
    var panel = document.getElementById("mobile-nav");
    if (!btn || !panel) return;
    var icon = btn.querySelector("svg path");
    var ICON_MENU = "M4 6h16M4 12h16M4 18h16", ICON_CLOSE = "M6 6l12 12M18 6 6 18";
    var openY = 0, openT = 0;
    function set(open) {
      btn.setAttribute("aria-expanded", String(open));
      panel.hidden = !open;
      if (icon) icon.setAttribute("d", open ? ICON_CLOSE : ICON_MENU); // hamburger ↔ X
      openY = window.scrollY; openT = Date.now();
    }
    btn.addEventListener("click", function () { set(btn.getAttribute("aria-expanded") !== "true"); });
    panel.addEventListener("click", function (e) { if (e.target.closest("a")) set(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !panel.hidden) { set(false); btn.focus(); } });
    // dacă pagina se derulează cu meniul deschis, meniul se închide (nu rămâne agățat peste conținut)
    window.addEventListener("scroll", function () {
      if (panel.hidden) return;
      if (Date.now() - openT < 500) { openY = window.scrollY; return; } // o derulare deja pornită (inerție) nu-l închide imediat
      if (Math.abs(window.scrollY - openY) > 48) set(false);
    }, { passive: true });
  }

  /* ---------- Antetul (se micșorează la derulare) + bara de jos ---------- */
  function setupScroll() {
    var header = document.querySelector(".site-header");
    var sticky = document.querySelector(".sticky-cta");
    var hero = document.querySelector("[data-hero]");
    var footer = document.querySelector(".site-footer");
    // bara de jos se ascunde și cât timp se vede CTA-ul final, întrebarea demo sau prețurile (ar acoperi butoanele lor)
    var quiet = document.querySelectorAll("[data-final], [data-no-sticky]");
    var heroOut = false, footerIn = false, quietIn = [];
    var ticking = false;
    var pbar = document.querySelector(".promo-bar");
    function update() {
      ticking = false;
      if (header) header.classList.toggle("is-scrolled", window.scrollY > 8);
      // bara de ofertă stă în fluxul paginii; antetul fix coboară sub ea și urcă la 0 pe măsură ce bara iese din ecran
      if (pbar && pbar.offsetHeight) doc.style.setProperty("--promo-y", Math.max(0, pbar.offsetHeight - window.scrollY) + "px");
      if (sticky) {
        var show = heroOut && !footerIn && quietIn.length === 0;
        sticky.classList.toggle("is-visible", show);
        document.body.classList.toggle("sticky-on", show);
        sticky.setAttribute("aria-hidden", show ? "false" : "true");
        var links = sticky.querySelectorAll("a");
        for (var i = 0; i < links.length; i++) { if (show) links[i].removeAttribute("tabindex"); else links[i].setAttribute("tabindex", "-1"); }
      }
    }
    window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    if (sticky) document.body.classList.add("has-sticky");
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.target === hero) heroOut = !en.isIntersecting && en.boundingClientRect.top < 0;
          if (en.target === footer) footerIn = en.isIntersecting;
          if (en.target.matches("[data-final], [data-no-sticky]")) {
            var k = quietIn.indexOf(en.target);
            if (en.isIntersecting && k < 0) quietIn.push(en.target);
            if (!en.isIntersecting && k >= 0) quietIn.splice(k, 1);
          }
        });
        update();
      }, { threshold: 0 });
      [hero, footer].concat(Array.prototype.slice.call(quiet)).forEach(function (el) { if (el) io.observe(el); });
    }
    update();
  }

  /* ---------- Apariția la derulare + numărătoare ---------- */
  function countUp(el) {
    var target = parseInt(el.getAttribute("data-count"), 10);
    if (isNaN(target)) return;
    var suffix = el.getAttribute("data-suffix") || "";
    var sep = lang === "ro" ? "." : ",";
    function show(n) { el.textContent = String(n).replace(/\B(?=(\d{3})+(?!\d))/g, sep) + suffix; }
    if (reduceMotion) { show(target); return; }
    var t0 = null, dur = 1300;
    function step(t) {
      if (t0 === null) t0 = t;
      var p = Math.min(1, (t - t0) / dur);
      var e = 1 - Math.pow(1 - p, 3);
      show(Math.round(target * e));
      if (p < 1) requestAnimationFrame(step);
    }
    show(0);
    requestAnimationFrame(step);
  }
  function setupReveal() {
    var items = document.querySelectorAll(".reveal, [data-count], [data-animate]");
    if (!("IntersectionObserver" in window)) {
      for (var i = 0; i < items.length; i++) items[i].classList.add("is-in");
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target;
        el.classList.add("is-in");
        if (el.hasAttribute("data-count")) countUp(el);
        io.unobserve(el);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    for (var j = 0; j < items.length; j++) io.observe(items[j]);
  }

  /* ---------- Hero: capturile se schimbă singure în telefon; înclinare ușoară ---------- */
  function setupHero() {
    var frames = document.querySelectorAll("[data-cycle] img");
    if (frames.length > 1 && !reduceMotion) {
      var idx = 0, timer = null;
      var run = function () {
        timer = setInterval(function () {
          frames[idx].classList.remove("is-on");
          idx = (idx + 1) % frames.length;
          frames[idx].classList.add("is-on");
        }, 3200);
      };
      run();
      document.addEventListener("visibilitychange", function () {
        if (document.hidden) { clearInterval(timer); timer = null; } else if (!timer) run();
      });
    }
    // Paralaxă 2D (nu 3D): telefoanele se mută câțiva pixeli după mouse, cel din spate în sens opus, ca adâncime.
    // Doar pixeli întregi, fără perspectivă: un strat 3D sau deplasat cu fracțiuni de pixel se vede estompat.
    var vis = document.querySelector("[data-tilt]");
    if (!vis || reduceMotion) return;
    var fine = window.matchMedia && window.matchMedia("(pointer: fine)").matches;
    var px = 0, py = 0, sy = 0, raf = 0;
    function apply() {
      raf = 0;
      vis.style.setProperty("--tx", Math.round(px * 8) + "px");
      vis.style.setProperty("--ty", Math.round(py * 6 + sy) + "px");
      vis.style.setProperty("--bx", Math.round(px * -6) + "px");
      vis.style.setProperty("--by", Math.round(py * -4) + "px");
    }
    function queue() { if (!raf) raf = requestAnimationFrame(apply); }
    if (fine) {
      var host = vis.closest("[data-hero]") || vis;
      host.addEventListener("pointermove", function (e) {
        var r = vis.getBoundingClientRect();
        px = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / r.width));
        py = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / r.height));
        queue();
      });
      host.addEventListener("pointerleave", function () { px = 0; py = 0; queue(); });
    }
    window.addEventListener("scroll", function () {
      var y = window.scrollY;
      if (y > 1200) return;
      sy = y * -0.06;
      queue();
    }, { passive: true });
  }

  /* ---------- Mecanismul: linia dintre pași se umple la derulare ---------- */
  function setupProgressLine() {
    var wrap = document.querySelector("[data-steps]");
    if (!wrap) return;
    var fill = wrap.querySelector(".steps-fill");
    if (!fill) return;
    if (reduceMotion) { fill.style.transform = "scaleY(1)"; return; }
    var raf = 0;
    function upd() {
      raf = 0;
      var r = wrap.getBoundingClientRect();
      var vh = window.innerHeight;
      var p = (vh * 0.6 - r.top) / r.height;
      p = Math.max(0, Math.min(1, p));
      fill.style.transform = "scaleY(" + p.toFixed(3) + ")";
    }
    window.addEventListener("scroll", function () { if (!raf) raf = requestAnimationFrame(upd); }, { passive: true });
    window.addEventListener("resize", function () { if (!raf) raf = requestAnimationFrame(upd); });
    upd();
  }

  /* ---------- Galeria: butoanele înainte / înapoi ---------- */
  function setupGallery() {
    var g = document.querySelector("[data-gallery]");
    if (!g) return;
    var prev = document.querySelector("[data-gallery-prev]");
    var next = document.querySelector("[data-gallery-next]");
    function stepW() { var li = g.querySelector("li"); return li ? li.getBoundingClientRect().width + 16 : 280; }
    // puncte sub galerie pe telefon (unde nu sunt săgeți): arată la a câta captură ești
    var items = g.querySelectorAll(":scope > li");
    var dots = document.createElement("ul");
    dots.className = "gallery-dots";
    dots.setAttribute("aria-hidden", "true");
    for (var d = 0; d < items.length; d++) dots.appendChild(document.createElement("li"));
    (g.parentNode.parentNode || g.parentNode).insertBefore(dots, g.parentNode.nextSibling);
    function upd() {
      if (prev) prev.disabled = g.scrollLeft < 8;
      if (next) next.disabled = g.scrollLeft + g.clientWidth >= g.scrollWidth - 8;
      var w = stepW(), at = g.scrollLeft + g.clientWidth >= g.scrollWidth - 8 ? items.length - 1 : Math.round(g.scrollLeft / w);
      for (var i = 0; i < dots.children.length; i++) dots.children[i].classList.toggle("is-on", i === at);
    }
    if (prev) prev.addEventListener("click", function () { g.scrollBy({ left: -stepW(), behavior: reduceMotion ? "auto" : "smooth" }); });
    if (next) next.addEventListener("click", function () { g.scrollBy({ left: stepW(), behavior: reduceMotion ? "auto" : "smooth" }); });
    g.addEventListener("scroll", function () { requestAnimationFrame(upd); }, { passive: true });
    g.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { e.preventDefault(); g.scrollBy({ left: stepW(), behavior: "auto" }); }
      if (e.key === "ArrowLeft") { e.preventDefault(); g.scrollBy({ left: -stepW(), behavior: "auto" }); }
    });
    upd();
  }

  /* ---------- Întrebarea demo (ca în aplicație: alegi → VERIFICĂ → verde / roșu + explicația) ---------- */
  function setupDemo() {
    var root = document.querySelector("[data-demo]");
    if (!root) return;
    var dataEl = document.getElementById("demo-data");
    var data;
    try { data = JSON.parse(dataEl.textContent); } catch (e) { return; }
    var qLang = lang;
    var picked = null, checked = false;
    var stem = root.querySelector("[data-demo-stem]");
    var list = root.querySelector("[data-demo-options]");
    var checkBtn = root.querySelector("[data-demo-check]");
    var result = root.querySelector("[data-demo-result]");
    var resTitle = root.querySelector("[data-demo-title]");
    var resXp = root.querySelector("[data-demo-xp]");
    var resText = root.querySelector("[data-demo-expl]");
    var resLabel = root.querySelector("[data-demo-label]");
    var after = root.querySelector("[data-demo-after]");
    var retry = root.querySelector("[data-demo-retry]");
    var live = root.querySelector("[data-demo-live]");
    var langBtns = root.querySelectorAll("[data-demo-lang]");
    var mascotHappy = root.querySelector(".demo-mascot--happy");
    var mascotSad = root.querySelector(".demo-mascot--sad");
    var typeLbl = root.querySelector("[data-demo-type]");
    var topicLbl = root.querySelector("[data-demo-topic]");
    var hintLbl = root.querySelector("[data-demo-hint]");
    var ui = data.ui;

    function t(obj) { return obj[qLang] || obj.en; }

    function render() {
      stem.textContent = t(data.stem);
      typeLbl.textContent = ui[qLang].type;
      topicLbl.textContent = t(data.topic);
      checkBtn.querySelector("span").textContent = ui[qLang].check;
      resLabel.textContent = ui[qLang].remember;
      if (hintLbl) hintLbl.textContent = ui[qLang].hint;
      list.innerHTML = "";
      data.options.forEach(function (o, i) {
        var li = document.createElement("li");
        var b = document.createElement("button");
        b.type = "button";
        b.className = "opt";
        b.setAttribute("data-id", o.id);
        b.setAttribute("aria-pressed", "false");
        b.innerHTML = '<span class="opt-num" aria-hidden="true">' + (i + 1) + '</span><span class="opt-body"><span class="opt-text"></span><span class="opt-why" hidden></span></span>';
        b.querySelector(".opt-text").textContent = t(o.text);
        b.addEventListener("click", function () { pick(o.id); });
        li.appendChild(b);
        list.appendChild(li);
      });
      for (var i = 0; i < langBtns.length; i++) {
        langBtns[i].setAttribute("aria-pressed", String(langBtns[i].getAttribute("data-demo-lang") === qLang));
      }
    }

    function pick(id) {
      if (checked) return;
      picked = id;
      var bs = list.querySelectorAll(".opt");
      for (var i = 0; i < bs.length; i++) {
        var on = bs[i].getAttribute("data-id") === id;
        bs[i].classList.toggle("is-picked", on);
        bs[i].setAttribute("aria-pressed", String(on));
      }
      checkBtn.disabled = false;
      checkBtn.removeAttribute("aria-disabled");
    }

    function check() {
      if (!picked || checked) return;
      checked = true;
      var opt = data.options.filter(function (o) { return o.id === picked; })[0];
      var ok = !!opt.correct;
      var bs = list.querySelectorAll(".opt");
      for (var i = 0; i < bs.length; i++) {
        var b = bs[i];
        var o = data.options.filter(function (x) { return x.id === b.getAttribute("data-id"); })[0];
        b.disabled = true;
        b.classList.remove("is-picked");
        var why = b.querySelector(".opt-why");
        if (o.correct) {
          b.classList.add("is-correct");
          why.textContent = t(o.why); why.hidden = false;
          b.querySelector(".opt-num").textContent = "✓";
        } else if (o.id === picked) {
          b.classList.add("is-wrong");
          why.textContent = t(o.why); why.hidden = false;
          b.querySelector(".opt-num").textContent = "✕";
        } else {
          b.classList.add("is-dim");
        }
      }
      root.classList.toggle("is-ok", ok);
      root.classList.toggle("is-bad", !ok);
      resTitle.textContent = ok ? ui[qLang].good : ui[qLang].bad;
      resXp.textContent = "+" + (ok ? data.xp : data.xpWrong) + " XP";
      resText.textContent = t(data.explanation);
      // pe <svg>, proprietatea .hidden nu există: folosim atributul
      if (mascotHappy) mascotHappy.toggleAttribute("hidden", !ok);
      if (mascotSad) mascotSad.toggleAttribute("hidden", ok);
      result.hidden = false;
      after.hidden = false;
      checkBtn.hidden = true;
      retry.hidden = false;
      // reflow, apoi animația (doar transform / opacity)
      void result.offsetWidth;
      result.classList.add("is-in");
      after.classList.add("is-in");
      if (live) live.textContent = (ok ? ui[qLang].good : ui[qLang].bad) + " " + t(data.explanation);
      // explicația trebuie să se vadă întreagă (și cu mișcare redusă: atunci fără animație)
      var r = result.getBoundingClientRect();
      var headerH = 76, room = window.innerHeight - 12;
      if (r.bottom > room) {
        var dy = Math.min(r.bottom - room, r.top - headerH);
        if (dy > 0) window.scrollBy({ top: dy, behavior: reduceMotion ? "auto" : "smooth" });
      }
    }

    function reset(focusFirst) {
      picked = null; checked = false;
      root.classList.remove("is-ok", "is-bad");
      result.hidden = true; result.classList.remove("is-in");
      after.hidden = true; after.classList.remove("is-in");
      checkBtn.hidden = false; checkBtn.disabled = true; checkBtn.setAttribute("aria-disabled", "true");
      retry.hidden = true;
      render();
      if (focusFirst) { var f = list.querySelector(".opt"); if (f) f.focus(); }
    }

    checkBtn.addEventListener("click", check);
    retry.addEventListener("click", function () { reset(true); });
    for (var i = 0; i < langBtns.length; i++) {
      langBtns[i].addEventListener("click", function () {
        qLang = this.getAttribute("data-demo-lang");
        var wasChecked = checked, was = picked;
        reset(false);
        if (was) { pick(was); if (wasChecked) check(); }
      });
    }
    reset(false);
    root.classList.add("is-ready");
  }

  /* ---------- Telefon: comutatoare „Fără / Cu Routerel” și „Pentru cine”, „Vezi toate”, alegerea planului ----------
     Starea de pornire o dă CSS-ul (html.js), deci nu se mișcă nimic la încărcare; aici doar răspundem la atingeri.
     Fără JavaScript totul rămâne vizibil, iar comutatoarele și butonul „Vezi toate” nu apar. */
  function setupMobileUi() {
    var segs = document.querySelectorAll("[data-seg]");
    for (var i = 0; i < segs.length; i++) {
      (function (seg) {
        var target = document.getElementById(seg.getAttribute("data-seg"));
        if (!target) return;
        var btns = seg.querySelectorAll("[data-seg-val]");
        function set(val) {
          target.setAttribute("data-view", val);
          for (var j = 0; j < btns.length; j++) btns[j].setAttribute("aria-pressed", String(btns[j].getAttribute("data-seg-val") === val));
        }
        for (var j = 0; j < btns.length; j++) btns[j].addEventListener("click", function () { set(this.getAttribute("data-seg-val")); });
      })(segs[i]);
    }

    var more = document.querySelector("[data-stack-more]");
    var stack = more && document.getElementById(more.getAttribute("aria-controls"));
    if (more && stack) {
      more.addEventListener("click", function () {
        stack.classList.add("is-expanded");
        more.setAttribute("aria-expanded", "true");
        more.hidden = true; // după deschidere butonul dispare; lista rămâne întreagă
        var f = stack.children[4];
        if (f) { f.setAttribute("tabindex", "-1"); f.focus({ preventScroll: true }); }
      });
    }

    // cuprinsul ghidurilor: pe telefon e strâns; butonul îl deschide / închide
    var tocBtn = document.querySelector("[data-toc-toggle]");
    if (tocBtn) {
      tocBtn.addEventListener("click", function () {
        var nav = tocBtn.parentNode;
        var open = nav.classList.toggle("is-open");
        tocBtn.setAttribute("aria-expanded", String(open));
      });
    }

    var sum = document.querySelector("[data-plan-sum]");
    var picks = document.querySelectorAll("[data-plan-pick]");
    if (sum && picks.length) {
      var sName = sum.querySelector("[data-sum-name]"), sPrice = sum.querySelector("[data-sum-price]"), sPeriod = sum.querySelector("[data-sum-period]");
      var choose = function (btn) {
        for (var k = 0; k < picks.length; k++) {
          var on = picks[k] === btn;
          picks[k].setAttribute("aria-pressed", String(on));
          picks[k].parentNode.classList.toggle("is-selected", on);
        }
        var plan = btn.parentNode;
        var h = plan.querySelector("h3"), pr = plan.querySelector("[data-price]"), pe = plan.querySelector(".period");
        if (sName && h) sName.textContent = h.textContent.trim();
        if (sPrice && pr) sPrice.textContent = pr.textContent.trim();
        if (sPeriod && pe) sPeriod.textContent = pe.textContent.trim();
      };
      for (var p = 0; p < picks.length; p++) picks[p].addEventListener("click", function () { choose(this); });
      var cur = document.querySelector('[data-plan-pick][aria-pressed="true"]') || picks[0];
      choose(cur);
      var line = sName && sName.parentNode;
      if (line) line.setAttribute("aria-live", "polite"); // anunțăm doar schimbările făcute de om, nu și starea de pornire
    }
  }

  /* ---------- Tabelele din ghiduri: „glisează →” și umbra din dreapta doar când tabelul nu încape ---------- */
  function setupTables() {
    var boxes = document.querySelectorAll(".table-scroll");
    if (!boxes.length) return;
    function upd(box) {
      var w = box.querySelector(".table-wrap");
      if (!w) return;
      var over = w.scrollWidth > w.clientWidth + 2;
      box.classList.toggle("is-overflow", over);
      box.classList.toggle("is-end", over && w.scrollLeft + w.clientWidth >= w.scrollWidth - 4);
    }
    function all() { for (var i = 0; i < boxes.length; i++) upd(boxes[i]); }
    for (var i = 0; i < boxes.length; i++) {
      (function (box) {
        var w = box.querySelector(".table-wrap");
        if (w) w.addEventListener("scroll", function () { upd(box); }, { passive: true });
      })(boxes[i]);
    }
    var raf = 0;
    window.addEventListener("resize", function () { if (!raf) raf = requestAnimationFrame(function () { raf = 0; all(); }); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(all);
    all();
  }

  /* ---------- Cloudflare Web Analytics (doar pe routerel.app) ---------- */
  function setupAnalytics() {
    if (!CF_ANALYTICS_TOKEN || !/^(www\.)?routerel\.app$/.test(location.hostname)) return;
    var s = document.createElement("script");
    s.defer = true;
    s.src = "https://static.cloudflareinsights.com/beacon.min.js";
    s.setAttribute("data-cf-beacon", JSON.stringify({ token: CF_ANALYTICS_TOKEN }));
    document.body.appendChild(s);
  }

  /* ---------- Oferta de Crăciun: bara de sus + pop-up (50% la prima lună din planul lunar, până pe 25 decembrie 2026) ----------
     Bara e în HTML-ul paginilor (chrome.mjs), deci nu sare nimic la încărcare; scriptul mic din <head> pune clasa promo-off pe <html>
     după expirare sau pe iPhone, înainte de desenare, și definește window.__promoLeft (zilele rămase). Pop-up-ul se construiește aici,
     din JS, și apare o singură dată pe vizitator, la ~2 s după încărcarea paginii (nu peste conținut imediat). Clic pe bară îl
     deschide oricând. Se închide cu X, Esc sau clic în afară.
     Data (ceasul vizitatorului) și codul sunt aici și în <head>-ul din chrome.mjs; după data de mai jos nu pornește nimic.
     Ca să oprești oferta mai devreme: PROMO_END = 0 aici, în chrome.mjs și în paginile scrise de mână (testul le compară). */
  var PROMO_END = Date.UTC(2026, 11, 25, 21, 59, 59); // 25 dec 2026, 23:59:59 ora României (UTC+2)
  var PROMO_CODE = "CHRISTMAS50";
  var PROMO_KEY = "routerel-promo-christmas50";
  var PROMO_TEXT = {
    ro: {
      title: "Reducere de Crăciun", seal: "−50%", sub: "la prima&nbsp;lună din abonamentul&nbsp;lunar", until: "Până pe 25&nbsp;decembrie",
      body: "50% reducere la prima lună din abonamentul lunar, până pe 25 decembrie.",
      instead: "În locul celor 7 zile gratuite",
      codeLabel: "Codul tău", copy: "Copiază codul", copied: "Copiat",
      play: "Descarcă din Google&nbsp;Play", playAria: "Descarcă Routerel din Google Play",
      open: "Ai deja aplicația? Deschide oferta", more: "Cum folosesc codul și condiții",
      how: "<strong>Unde pui codul:</strong> în aplicație, <strong>Cont</strong> → <strong>Abonament</strong> → <strong>Vezi&nbsp;abonamentul</strong> → <strong>Ai un cod de reducere?</strong> → <strong>Aplică</strong>. Ai nevoie de&nbsp;cont.",
      terms: "Doar pentru planul lunar și doar pentru prima lună; apoi prețul normal. Înlocuiește proba gratuită de 7 zile. Nu se aplică abonaților de acum (cu abonament activ sau în probă). Dacă ai mai avut un abonament, aplicația îți poate arăta o ofertă de revenire în locul câmpului pentru cod. Valabil până pe 25 decembrie, ora 23:59 (ora&nbsp;României).",
      close: "Închide oferta"
    },
    en: {
      title: "Christmas discount", seal: "−50%", sub: "on the first&nbsp;month of the monthly&nbsp;plan", until: "Until December&nbsp;25",
      body: "50% off your first month of the monthly plan, until December 25.",
      instead: "Instead of the 7-day free trial",
      codeLabel: "Your code", copy: "Copy code", copied: "Copied",
      play: "Get it on Google&nbsp;Play", playAria: "Get Routerel on Google Play",
      open: "Already have the app? Open the offer", more: "How to use the code, and terms",
      how: "<strong>Where to enter it:</strong> in the app, <strong>Account</strong> → <strong>Subscription</strong> → <strong>See&nbsp;the&nbsp;subscription</strong> → <strong>Have a discount code?</strong> → <strong>Apply</strong>. You need an&nbsp;account.",
      terms: "Monthly plan only, first month only; then the regular price. It replaces the 7-day free trial. It doesn’t apply to current subscribers (active subscription or trial). If you had a subscription before, the app may show its own win-back offer instead of the code field. Valid until December 25, 11:59&nbsp;PM (Romania&nbsp;time).",
      close: "Close the offer"
    }
  };
  // Felul paginii, pentru utm_content (ce fel de pagină aduce instalări).
  function promoPage() {
    var p = location.pathname.replace(/index\.html$/, "");
    if (/^\/(en\/)?$/.test(p)) return "home";
    if (/^\/(test-ccna|en\/ccna-practice-test)\//.test(p)) return "test";
    if (/^\/(tools|en\/tools)\//.test(p)) return "tools";
    if (/^\/(ghiduri|en\/guides)\//.test(p)) return "guide";
    if (/^\/(articole|en\/articles)\//.test(p)) return "article";
    return "other";
  }
  // Linkul din Play cu referrer-ul campaniei (utm_campaign=christmas50), în felul celorlalte butoane de pe site.
  function promoPlayHref(page) {
    var ref = "utm_source=routerel.app&utm_medium=popup&utm_campaign=christmas50&utm_content=" + page;
    return PLAY_URL + (PLAY_URL.indexOf("?") < 0 ? "?" : "&") + "referrer=" + encodeURIComponent(ref);
  }
  var STAR = "M0-7 1.8-1.8 7 0 1.8 1.8 0 7-1.8 1.8-7 0-1.8-1.8z";
  // Decor: mic, cu poziții fixe în px (nu se mută cu lățimea): sub X, în dreapta textului, și pe marginile benzii cu data (doar pe ecrane late).
  var PROMO_DECO =
    '<svg class="promo-deco promo-deco-a promo-tw" viewBox="-8 -8 16 16" aria-hidden="true" focusable="false"><path fill="#ffd479" d="' + STAR + '"/></svg>' +
    '<svg class="promo-deco promo-deco-b" viewBox="-9 -9 18 18" aria-hidden="true" focusable="false"><path fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" d="M0-8v16M-7-4l14 8M-7 4l14-8"/></svg>' +
    '<svg class="promo-deco promo-deco-c promo-tw promo-tw2" viewBox="-8 -8 16 16" aria-hidden="true" focusable="false"><path fill="#fff" d="' + STAR + '"/></svg>';

  // Bara de ofertă: tot pe un rând, la orice mărime de font. Mai întâi dispar zilele, apoi textul butonului, apoi „prima lună cu”.
  function fitPromoBar(bar) {
    var tiers = ["promo-bar--t1", "promo-bar--t2", "promo-bar--t3"];
    tiers.forEach(function (c) { bar.classList.remove(c); });
    for (var i = 0; i < tiers.length && bar.scrollWidth > bar.clientWidth; i++) bar.classList.add(tiers[i]);
  }

  function setupPromo() {
    if (Date.now() >= PROMO_END) return; // oferta s-a terminat: nimic nu mai pornește
    var live = typeof PLAY_URL === "string" && /^https:\/\/play\.google\.com\//.test(PLAY_URL);
    var bar = document.querySelector("[data-promo-open]");
    if (!bar || !live || doc.classList.contains("is-ios") || doc.classList.contains("promo-off")) return; // fără bară în HTML (pagini legale, 404) nu e nimic de făcut
    var T = PROMO_TEXT[lang] || PROMO_TEXT.en;
    var page = promoPage();
    var android = /Android/i.test(navigator.userAgent || "");
    var wrap = null, opener = null, shown = false;
    var fitRaf = 0;
    function fit() { if (!fitRaf) fitRaf = requestAnimationFrame(function () { fitRaf = 0; fitPromoBar(bar); }); }
    fitPromoBar(bar);
    window.addEventListener("resize", fit);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
    var left = function () { return window.__promoLeft ? window.__promoLeft() : ""; };

    function remember() { try { localStorage.setItem(PROMO_KEY, "1"); } catch (e) { /* stocare indisponibilă: nimic */ } }
    function close() {
      if (!wrap) return;
      remember();
      document.removeEventListener("keydown", onKey, true);
      var w = wrap; wrap = null;
      w.classList.remove("is-in");
      setTimeout(function () { if (w.parentNode) w.parentNode.removeChild(w); }, reduceMotion ? 0 : 220);
      if (opener && opener.focus && document.contains(opener)) { try { opener.focus({ preventScroll: true }); } catch (e) { /* nimic */ } }
    }
    function onKey(e) {
      if (!wrap) return;
      if (e.key === "Escape") { e.preventDefault(); close(); return; }
      if (e.key !== "Tab") return;
      var f = wrap.querySelectorAll("a[href], button:not([disabled]), summary");
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1], at = document.activeElement;
      var card = wrap.querySelector(".promo-card");
      if (!wrap.contains(at)) { e.preventDefault(); first.focus(); }
      else if (e.shiftKey && (at === first || at === card)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && at === last) { e.preventDefault(); first.focus(); }
    }
    function copy(btn, status) {
      function done(ok) {
        if (!ok) return;
        btn.style.minWidth = btn.getBoundingClientRect().width + "px"; // lățimea rămâne aceeași când textul se schimbă
        btn.querySelector("span").textContent = T.copied;
        btn.classList.add("is-done");
        status.textContent = T.copied + ": " + PROMO_CODE;
        setTimeout(function () {
          if (!btn.isConnected) return;
          btn.querySelector("span").textContent = T.copy; btn.classList.remove("is-done"); status.textContent = "";
        }, 2400);
      }
      function fallback() {
        var ta = document.createElement("textarea");
        ta.value = PROMO_CODE; ta.setAttribute("readonly", ""); ta.style.cssText = "position:fixed;top:0;left:0;opacity:0";
        document.body.appendChild(ta); ta.select();
        var ok = false;
        try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
        document.body.removeChild(ta);
        btn.focus();
        done(ok);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(PROMO_CODE).then(function () { done(true); }, fallback);
      else fallback();
    }
    function show(manual) {
      if (shown && wrap) return;
      if (Date.now() >= PROMO_END) return;
      if (!manual) {
        // arătarea automată nu întrerupe pe cine scrie sau pe cine are meniul deschis: se încearcă din nou puțin mai târziu
        var a0 = document.activeElement;
        var menu = document.getElementById("mobile-nav");
        if ((a0 && (/^(INPUT|TEXTAREA|SELECT)$/.test(a0.tagName) || a0.isContentEditable)) || (menu && !menu.hidden)) { setTimeout(function () { show(false); }, 4000); return; }
        remember(); // o singură dată pe vizitator: socotit din clipa în care a apărut
      }
      shown = true;
      var a = document.activeElement;
      opener = a && a !== document.body ? a : null;
      var play = promoPlayHref(page);
      // Pe Android, linkul intent:// deschide aplicația direct pe ecranul de abonament cu codul; dacă aplicația lipsește,
      // browserul merge la Google Play (S.browser_fallback_url), nu la o eroare.
      var intent = "intent://paywall?code=" + PROMO_CODE + "#Intent;scheme=routerel;package=ro.routerel.app;S.browser_fallback_url=" + encodeURIComponent(play) + ";end";
      var days = left();
      wrap = document.createElement("div");
      wrap.className = "promo";
      wrap.innerHTML =
        '<div class="promo-backdrop" data-promo-close></div>' +
        '<section class="promo-card" role="dialog" aria-modal="true" aria-labelledby="promo-t" aria-describedby="promo-d" tabindex="-1">' +
        '<div class="promo-hero">' + PROMO_DECO +
        '<button type="button" class="promo-x" data-promo-close aria-label="' + T.close + '"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg></button>' +
        '<div class="promo-hero-row"><div class="promo-seal" aria-hidden="true"><span>' + T.seal + '</span></div>' +
        '<div class="promo-hero-text"><h2 class="promo-title" id="promo-t">' + T.title + '</h2><p class="promo-sub" aria-hidden="true">' + T.sub + '</p></div></div>' +
        '<p class="promo-until" aria-hidden="true"><span>' + T.until + '</span><span class="promo-left">' + days + '</span></p>' +
        '</div>' +
        '<p class="sr-only" id="promo-d">' + T.body + ' ' + days + '. ' + T.instead + '.</p>' +
        '<div class="promo-main">' +
        '<div class="promo-coupon"><div class="promo-coupon-main"><span class="promo-code-label">' + T.codeLabel + '</span><code class="promo-code-value">' + PROMO_CODE + '</code></div>' +
        '<div class="promo-coupon-stub"><button type="button" class="btn btn--ghost btn--sm promo-copy"><span>' + T.copy + '</span></button></div></div>' +
        '<p class="promo-status" role="status" aria-live="polite"></p>' +
        '<a class="btn btn--block promo-play" href="' + play + '" rel="noopener" aria-label="' + T.playAria + '"><span>' + T.play + '</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 12h14M12 5l7 7-7 7"/></svg></a>' +
        '<p class="promo-instead">' + T.instead + '</p>' +
        (android ? '<a class="promo-open" href="' + intent + '">' + T.open + '</a>' : '') +
        '<details class="promo-more"><summary>' + T.more + '</summary><p class="promo-how">' + T.how + '</p><p class="promo-terms">' + T.terms + '</p></details>' +
        '</div></section>';
      document.body.appendChild(wrap);
      wrap.addEventListener("click", function (e) {
        var t = e.target;
        if (!t.closest) return;
        if (t.closest("[data-promo-close]")) { close(); return; }
        var c = t.closest(".promo-copy");
        if (c) copy(c, wrap.querySelector(".promo-status"));
      });
      document.addEventListener("keydown", onKey, true);
      var card = wrap.querySelector(".promo-card");
      requestAnimationFrame(function () { if (wrap) { wrap.classList.add("is-in"); card.focus({ preventScroll: true }); } });
    }
    bar.addEventListener("click", function () { show(true); }); // bara deschide oferta și după ce vizitatorul a închis-o
    var seen = false;
    try { seen = !!localStorage.getItem(PROMO_KEY); } catch (e) { /* stocare indisponibilă: se arată o dată pe pagină */ }
    if (seen) return;
    // Apare de la început, dar nu instantaneu: ~1,8 s după încărcarea paginii (nu strică LCP, iar pagina se vede întâi).
    function arm() { setTimeout(function () { show(false); }, 1800); }
    if (document.readyState === "complete") arm(); else window.addEventListener("load", arm);
  }

  /* ---------- Sfaturile CCNA pe email: formularul (finalul paginilor) și pagina de confirmare ---------- */
  // Un POST JSON spre NEWSLETTER_URL. Rezultatul: { status, json } (status 0 = fără răspuns: rețea, timp depășit).
  function nlPost(body) {
    if (!window.fetch) return Promise.resolve({ status: 0, json: {} });
    var ctl = window.AbortController ? new AbortController() : null;
    var timer = ctl ? setTimeout(function () { ctl.abort(); }, 15000) : 0;
    return fetch(NEWSLETTER_URL, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
      credentials: "omit", referrerPolicy: "no-referrer", signal: ctl ? ctl.signal : undefined
    }).then(function (r) {
      clearTimeout(timer);
      return r.json().then(function (j) { return { status: r.status, json: j || {} }; }, function () { return { status: r.status, json: {} }; });
    }, function () { clearTimeout(timer); return { status: 0, json: {} }; });
  }
  var NL_PAGES = ["home", "test", "tools", "guide", "article", "command", "other"];
  var NL_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  function setupNewsletter() {
    var boxes = document.querySelectorAll("[data-nl]");
    for (var i = 0; i < boxes.length; i++) initNl(boxes[i]);
  }
  function initNl(box) {
    var form = box.querySelector(".nl-form"), ask = box.querySelector(".nl-ask"), ok = box.querySelector(".nl-ok");
    var input = box.querySelector(".nl-input"), btn = box.querySelector(".nl-btn"), label = btn && btn.querySelector("span");
    var err = box.querySelector(".nl-err"), trap = box.querySelector(".nl-hp input"), addr = box.querySelector("[data-nl-addr]");
    if (!form || !ask || !ok || !input || !btn || !err) return;
    var page = box.getAttribute("data-nl-page");
    if (NL_PAGES.indexOf(page) < 0) page = "other";
    var idle = label ? label.textContent : "";
    var busy = false;
    function say(key) {
      var m = key ? form.getAttribute("data-m-" + key) : "";
      err.textContent = m || "";
      if (m) input.setAttribute("aria-invalid", "true"); else input.removeAttribute("aria-invalid");
    }
    function setBusy(on) {
      busy = on;
      if (on) btn.setAttribute("aria-disabled", "true"); else btn.removeAttribute("aria-disabled");
      box.setAttribute("aria-busy", on ? "true" : "false");
      if (label) label.textContent = on ? form.getAttribute("data-m-sending") : idle;
    }
    input.addEventListener("input", function () { if (input.getAttribute("aria-invalid")) say(""); });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (busy) return;
      var email = input.value.trim();
      if (!email) { say("empty"); input.focus(); return; }
      if (email.length > 254 || !NL_EMAIL.test(email)) { say("email"); input.focus(); return; }
      say("");
      setBusy(true);
      nlPost({ action: "subscribe", email: email, lang: lang === "en" ? "en" : "ro", page: page, website: trap ? trap.value : "" }).then(function (r) {
        setBusy(false);
        if (r.status === 200 && r.json && r.json.ok) {
          if (addr) addr.textContent = email;
          ask.hidden = true; ok.hidden = false;
          var h = ok.querySelector(".nl-title");
          if (h) h.focus();
          try { box.dispatchEvent(new CustomEvent("nl:sent", { bubbles: true })); } catch (e) { /* nimic */ }
        } else if (r.status === 400 && r.json && r.json.error === "email") { say("email"); input.focus(); }
        else if (r.status === 429) say("rate");
        else say("fail");
      });
    });
    var change = box.querySelector("[data-nl-change]");
    if (change) change.addEventListener("click", function () {
      ok.hidden = true; ask.hidden = false; say("");
      input.focus();
    });
  }
  // Pagina de confirmare: tokenul vine din linkul din email (/confirmare/#t=…), se citește o dată și iese din bara de adrese.
  function setupNewsletterConfirm() {
    var root = document.querySelector("[data-nl-confirm]");
    if (!root) return;
    var panels = root.querySelectorAll("[data-nl-state]");
    var next = root.querySelector("[data-nl-next]"), slot = root.querySelector("[data-nl-formslot]");
    var m = /[#&]t=([^&]*)/.exec(location.hash || "");
    var token = "";
    if (m) { try { token = decodeURIComponent(m[1]); } catch (e) { token = ""; } }
    if (!/^[A-Za-z0-9._~-]{8,300}$/.test(token)) token = "";
    if (location.hash) { try { history.replaceState(null, "", location.pathname + location.search); } catch (e) { /* nimic */ } }
    function show(name, focus) {
      for (var i = 0; i < panels.length; i++) {
        var on = panels[i].getAttribute("data-nl-state") === name;
        panels[i].hidden = !on;
        if (on && focus) { var h = panels[i].querySelector("h2"); if (h) h.focus(); }
      }
      if (next) next.hidden = name !== "done";
      if (slot) slot.hidden = name !== "expired" && name !== "none";
    }
    function run() {
      show("checking", false);
      nlPost({ action: "confirm", token: token }).then(function (r) {
        if (r.status === 200 && r.json && r.json.ok) { token = ""; show("done", true); }
        else if (r.status === 410 || r.status === 400 || r.status === 404) { token = ""; show("expired", true); }
        else show("offline", true);
      });
    }
    // cine a cerut un link nou din starea „expirat” vede doar „Verifică-ți emailul”
    root.addEventListener("nl:sent", function () { for (var i = 0; i < panels.length; i++) panels[i].hidden = true; });
    var retry = root.querySelector("[data-nl-retry]");
    if (retry) retry.addEventListener("click", function () { if (token) run(); else show("none", true); });
    if (token) run(); else show("none", false);
  }

  function init() {
    window.__rtl = true; // semnal pentru scriptul mic din <head> (dacă lipsește, animațiile de apariție se opresc)
    setupPlatform();
    setupPlay();
    setupLangChoice();
    setupPrices();
    setupTheme();
    setupMenu();
    setupScroll();
    setupReveal();
    setupHero();
    setupProgressLine();
    setupGallery();
    setupDemo();
    setupMobileUi();
    setupTables();
    setupAnalytics();
    setupPromo();
    setupNewsletter();
    setupNewsletterConfirm();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
