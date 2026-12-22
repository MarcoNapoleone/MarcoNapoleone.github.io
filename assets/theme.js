// Optional manual theme override; default follows the OS (prefers-color-scheme).
(function () {
  var root = document.documentElement;
  try { var saved = localStorage.getItem("theme"); if (saved) root.setAttribute("data-theme", saved); } catch (e) {}
  var btn = document.getElementById("theme-toggle");
  if (!btn) return;
  btn.addEventListener("click", function () {
    var dark = root.getAttribute("data-theme") === "dark" ||
      (!root.getAttribute("data-theme") && matchMedia("(prefers-color-scheme: dark)").matches);
    var next = dark ? "light" : "dark";
    root.setAttribute("data-theme", next);
    try { localStorage.setItem("theme", next); } catch (e) {}
  });
})();

// Mars telemetry strip: live Mars Sol Date / Coordinated Mars Time and Perseverance mission sol.
(function () {
  var header = document.querySelector(".site-header");
  if (!header) return;
  var bar = document.createElement("div");
  bar.className = "telemetry";
  bar.innerHTML = '<div class="wrap"><span><span class="dot"></span>Jezero Crater 18.38&deg;N 77.58&deg;E</span>' +
    '<span>Sol <b id="t-sol">-</b></span><span>MSD <b id="t-msd">-</b></span><span>MTC <b id="t-mtc">-</b></span></div>';
  header.parentNode.insertBefore(bar, header);
  var LANDING = Date.UTC(2021, 1, 18, 20, 55, 0), SOL_MS = 88775244; // Perseverance landing, mean sol in ms
  var pad = function (n) { return (n < 10 ? "0" : "") + n; };
  function tick() {
    var now = Date.now();
    var jdtt = now / 86400000 + 2440587.5 + 69.184 / 86400;        // UTC -> TT (leap secs + 32.184 s)
    var msd = (jdtt - 2405522.0028779) / 1.0274912517;              // Mars Sol Date
    var mtc = (msd - Math.floor(msd)) * 24;
    document.getElementById("t-sol").textContent = Math.floor((now - LANDING) / SOL_MS).toLocaleString("en-US");
    document.getElementById("t-msd").textContent = msd.toFixed(3);
    document.getElementById("t-mtc").textContent = pad(Math.floor(mtc)) + ":" + pad(Math.floor((mtc % 1) * 60)) + ":" + pad(Math.floor((mtc * 3600) % 60));
  }
  tick(); setInterval(tick, 1000);
})();
