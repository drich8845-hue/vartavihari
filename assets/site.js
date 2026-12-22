// Reading progress, copy-link buttons, and search.
(function () {
  var bar = document.querySelector(".progress span");
  var art = document.querySelector(".article");
  if (bar && art) {
    var onScroll = function () {
      var r = art.getBoundingClientRect();
      var total = r.height - window.innerHeight;
      var pct = total > 0 ? Math.min(100, Math.max(0, (-r.top / total) * 100)) : 100;
      bar.style.width = pct + "%";
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  // The home page is built when stories are published. If the newest headlines are not from
  // today (IST), call them "latest" instead of "today's".
  var tb = document.querySelector(".today-bar");
  if (tb) {
    var nowIST = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
    if (tb.getAttribute("data-day") !== nowIST) {
      var t = tb.querySelector(".tb-text");
      if (t) t.textContent = "ಇತ್ತೀಚಿನ ಮುಖ್ಯಾಂಶಗಳು";
    }
  }

  // The date in the top bar is written when the site is built. Show today's date and day (IST)
  // instead, so it stays current every day without a rebuild, and roll over at midnight IST.
  var todayEl = document.querySelector(".topbar .today");
  if (todayEl) {
    var KN_DAYS = ["ಭಾನುವಾರ", "ಸೋಮವಾರ", "ಮಂಗಳವಾರ", "ಬುಧವಾರ", "ಗುರುವಾರ", "ಶುಕ್ರವಾರ", "ಶನಿವಾರ"];
    var KN_MONTHS = ["ಜನವರಿ", "ಫೆಬ್ರವರಿ", "ಮಾರ್ಚ್", "ಏಪ್ರಿಲ್", "ಮೇ", "ಜೂನ್", "ಜುಲೈ", "ಆಗಸ್ಟ್", "ಸೆಪ್ಟೆಂಬರ್", "ಅಕ್ಟೋಬರ್", "ನವೆಂಬರ್", "ಡಿಸೆಂಬರ್"];
    var IST_MS = 5.5 * 3600 * 1000;
    var showToday = function () {
      var ist = new Date(Date.now() + IST_MS); // read with getUTC* = IST wall clock
      todayEl.textContent = KN_DAYS[ist.getUTCDay()] + ", " + KN_MONTHS[ist.getUTCMonth()] + " " + ist.getUTCDate() + ", " + ist.getUTCFullYear();
      todayEl.setAttribute("data-day", ist.toISOString().slice(0, 10));
      var msToMidnight = 86400000 - ((Date.now() + IST_MS) % 86400000);
      setTimeout(showToday, msToMidnight + 1000);
    };
    showToday();
  }

  // "ಇಂದು" side panel: show the reader's own day of the panchanga, and switch tabs.
  var panel = document.getElementById("today-panel");
  if (panel) {
    var todayKey = new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
    var days = panel.querySelectorAll(".sp-day");
    var match = panel.querySelector('.sp-day[data-day="' + todayKey + '"]');
    if (days.length && match) {
      days.forEach(function (d) { d.hidden = d !== match; });
      var stripTithi = document.querySelector('[data-strip="tithi"]');
      var tithiVal = match.querySelector(".sp-list li .sp-v b");
      if (stripTithi && tithiVal) {
        var pakshaLine = match.querySelector(".sp-lead span").textContent.split("·");
        stripTithi.textContent = (pakshaLine[2] || "").replace("ಪಕ್ಷ", "").trim() + " " + tithiVal.textContent;
      }
    } else if (days.length) {
      // The page is too old to know today's panchanga: hide it rather than show a wrong day.
      var pTab = panel.querySelector('[data-tab="panchanga"]');
      var pPane = panel.querySelector('[data-pane="panchanga"]');
      if (pTab) pTab.remove();
      if (pPane) pPane.remove();
      var strip = document.querySelector('[data-strip="tithi"]');
      if (strip) strip.remove();
    }
    var tabs = panel.querySelectorAll(".sp-tabs button");
    var show = function (id) {
      tabs.forEach(function (t) { t.setAttribute("aria-selected", String(t.getAttribute("data-tab") === id)); });
      panel.querySelectorAll(".sp-pane").forEach(function (p) { p.hidden = p.getAttribute("data-pane") !== id; });
    };
    tabs.forEach(function (t) {
      t.addEventListener("click", function () {
        show(t.getAttribute("data-tab"));
        try { localStorage.setItem("vv-tab", t.getAttribute("data-tab")); } catch (e) {}
      });
    });
    var saved = null;
    try { saved = localStorage.getItem("vv-tab"); } catch (e) {}
    var first = tabs[0] && tabs[0].getAttribute("data-tab");
    show(saved && panel.querySelector('[data-tab="' + saved + '"]') ? saved : first);
    panel.classList.add("js");
  }

  document.querySelectorAll(".s-copy").forEach(function (b) {
    b.addEventListener("click", function () {
      var url = b.getAttribute("data-copy");
      (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () {
        b.classList.add("done");
        setTimeout(function () { b.classList.remove("done"); }, 1600);
      }).catch(function () { window.prompt("ಲಿಂಕ್ ನಕಲಿಸಿ:", url); });
    });
  });

  var q = document.getElementById("q");
  if (!q) return;
  var out = document.getElementById("results");
  var count = document.getElementById("search-count");
  var data = [];
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var run = function () {
    var term = q.value.trim().toLowerCase();
    if (!term) { out.innerHTML = ""; count.textContent = ""; return; }
    var hits = data.filter(function (p) { return (p.t + " " + p.s + " " + p.c + " " + p.g).toLowerCase().indexOf(term) !== -1; });
    count.textContent = hits.length + " ಫಲಿತಾಂಶಗಳು";
    out.innerHTML = hits.map(function (p) {
      return '<li class="row"><div><span class="kicker">' + esc(p.c) + '</span><h4 class="h-sm"><a href="' + p.u + '">' + esc(p.t) + '</a></h4><span class="meta">' + esc(p.d) + "</span></div></li>";
    }).join("") || '<li class="row">ಯಾವುದೇ ಲೇಖನ ಸಿಗಲಿಲ್ಲ.</li>';
  };
  fetch("/search.json").then(function (r) { return r.json(); }).then(function (d) {
    data = d;
    var pre = new URLSearchParams(location.search).get("q");
    if (pre) q.value = pre;
    run();
  });
  q.addEventListener("input", run);
})();
