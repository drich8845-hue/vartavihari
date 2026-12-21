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
