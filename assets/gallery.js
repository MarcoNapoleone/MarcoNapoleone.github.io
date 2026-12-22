// Gallery driven by photos.json. All text is inserted with textContent (no HTML injection).
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var grid = $("grid"), empty = $("empty"), controls = $("controls"), count = $("count");
  var selTag = $("f-tag"), selCam = $("f-camera"), selFilm = $("f-film"), selSort = $("f-sort");
  var lb = $("lb"), lbImg = $("lb-img");
  var all = [], view = [], current = -1, lastFocus = null;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function title(p) { return p.title || "Untitled"; }
  function exifLine(p) {
    return [p.focal_length, p.aperture, p.shutter, p.iso ? "ISO " + p.iso : "", p.film]
      .filter(Boolean).join(" · ");
  }
  function uniq(key, isList) {
    var s = {};
    all.forEach(function (p) {
      var v = p[key];
      (isList ? (v || []) : (v ? [v] : [])).forEach(function (x) { s[x] = 1; });
    });
    return Object.keys(s).sort();
  }
  function fillSelect(sel, values) {
    values.forEach(function (v) { var o = el("option", null, v); o.value = v; sel.appendChild(o); });
    sel.closest("label").hidden = values.length === 0;
  }

  function applyFilters() {
    var tag = selTag.value, cam = selCam.value, film = selFilm.value;
    view = all.filter(function (p) {
      return (!tag || (p.tags || []).indexOf(tag) >= 0) &&
             (!cam || p.camera === cam) && (!film || p.film === film);
    });
    var dir = selSort.value === "date-asc" ? 1 : -1;
    view.sort(function (a, b) { return dir * String(a.date || "").localeCompare(String(b.date || "")); });
    render();
  }

  function render() {
    grid.textContent = "";
    count.textContent = view.length + " / " + all.length + " figures";
    empty.hidden = all.length > 0;
    view.forEach(function (p, i) {
      var fig = el("figure", "fig");
      var ar = p.width && p.height ? p.width / p.height : 1.5;   // width/height: wide photos get more room
      fig.style.setProperty("--ar", ar.toFixed(4));
      var btn = el("button");
      btn.type = "button";
      btn.setAttribute("aria-label", "Open Fig. " + (i + 1) + ": " + title(p));
      var img = el("img");
      img.src = p.thumb || p.file; img.alt = p.alt || title(p); img.loading = "lazy";
      if (p.width && p.height) { img.width = p.width; img.height = p.height; }
      btn.appendChild(img);
      btn.addEventListener("click", function () { open(i); });
      var cap = el("figcaption");
      cap.appendChild(el("b", null, "Fig. " + (i + 1) + " "));
      cap.appendChild(document.createTextNode(title(p) + (p.date ? " · " + p.date : "")));
      var ex = exifLine(p);
      if (ex) cap.appendChild(el("span", "exif", ex));
      fig.appendChild(btn); fig.appendChild(cap);
      grid.appendChild(fig);
    });
  }

  var FIELDS = [
    ["Date", "date"], ["Location", "location"], ["Camera", "camera"], ["Lens", "lens"],
    ["Focal length", "focal_length"], ["Aperture", "aperture"], ["Shutter", "shutter"],
    ["ISO", "iso"], ["Film", "film"]
  ];
  function open(i) {
    if (i < 0 || i >= view.length) return;
    if (current < 0) lastFocus = document.activeElement;
    current = i;
    var p = view[i];
    lbImg.src = p.file; lbImg.alt = p.alt || title(p);
    $("lb-no").textContent = "Fig. " + (i + 1) + " / " + view.length;
    $("lb-title").textContent = title(p);
    $("lb-caption").textContent = p.caption || "";
    $("lb-caption").hidden = !p.caption;
    var t = $("lb-meta"); t.textContent = "";
    function row(k, v) {
      var tr = el("tr"); tr.appendChild(el("th", null, k)); tr.appendChild(el("td", null, v)); t.appendChild(tr);
    }
    FIELDS.forEach(function (f) { if (p[f[1]]) row(f[0], String(p[f[1]])); });
    if (p.width && p.height) row("Size", p.width + " × " + p.height + " px");
    if (p.tags && p.tags.length) row("Tags", p.tags.join(", "));
    lb.classList.add("open");
    document.body.style.overflow = "hidden";
    lb.querySelector(".close").focus();
    if (p.id) history.replaceState(null, "", "#" + encodeURIComponent(p.id));
  }
  function close() {
    lb.classList.remove("open"); current = -1;
    document.body.style.overflow = "";
    history.replaceState(null, "", location.pathname + location.search);
    if (lastFocus) lastFocus.focus();
  }

  var infoBtn = lb.querySelector(".info");
  function setInfo(on) {
    lb.classList.toggle("no-info", !on);
    infoBtn.setAttribute("aria-expanded", on ? "true" : "false");
    try { localStorage.setItem("lbInfo", on ? "1" : "0"); } catch (e) {}
  }
  (function () {
    var on = matchMedia("(min-width: 801px)").matches;       // default: open on desktop, closed on phones
    try { var v = localStorage.getItem("lbInfo"); if (v !== null) on = v === "1"; } catch (e) {}
    setInfo(on);
  })();
  infoBtn.addEventListener("click", function () { setInfo(lb.classList.contains("no-info")); });
  lb.querySelector(".close").addEventListener("click", close);
  lb.querySelector(".prev").addEventListener("click", function () { open(current - 1); });
  lb.querySelector(".next").addEventListener("click", function () { open(current + 1); });
  lb.querySelector(".stage").addEventListener("click", function (e) { if (e.target === e.currentTarget) close(); });
  document.addEventListener("keydown", function (e) {
    if (current < 0) return;
    if (e.key === "Escape") close();
    else if (e.key === "ArrowLeft") open(current - 1);
    else if (e.key === "ArrowRight") open(current + 1);
    else if (e.key === "i" || e.key === "I") setInfo(lb.classList.contains("no-info"));
  });
  [selTag, selCam, selFilm, selSort].forEach(function (s) { s.addEventListener("change", applyFilters); });

  fetch("photos.json", { cache: "no-cache" })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (data) {
      all = Array.isArray(data) ? data : (data.photos || []);
      controls.hidden = all.length === 0;
      fillSelect(selTag, uniq("tags", true));
      fillSelect(selCam, uniq("camera"));
      fillSelect(selFilm, uniq("film"));
      applyFilters();
      var h = decodeURIComponent(location.hash.slice(1));
      if (h) { var i = view.findIndex(function (p) { return p.id === h; }); if (i >= 0) open(i); }
    })
    .catch(function () {
      empty.hidden = false;
      empty.textContent = "Could not load photos.json (if you opened this file directly, serve it over http instead).";
    });
})();
