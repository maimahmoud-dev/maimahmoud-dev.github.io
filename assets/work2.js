/* Mai Mahmoud — case studies v2: reveals, viewer, lightbox, parallax */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---- scroll progress ---- */
  var bar = document.querySelector(".progress");
  var raf = null;
  var paintBar = function () {
    if (!bar) return;
    var h = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.transform = "scaleX(" + (h > 0 ? Math.min(1, Math.max(0, window.scrollY / h)) : 0) + ")";
  };

  /* ---- parallax on the hero shot ---- */
  var layers = [].slice.call(document.querySelectorAll("[data-parallax]"));
  var paintParallax = function () {
    var vh = window.innerHeight;
    layers.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.bottom < -160 || r.top > vh + 160) return;
      var mid = r.top + r.height / 2 - vh / 2;
      var speed = parseFloat(el.getAttribute("data-parallax")) || 0;
      el.style.setProperty("--py", (-mid * speed).toFixed(1) + "px");
    });
  };

  var onScroll = function () {
    paintBar();
    if (!reduce) { if (raf) return; raf = requestAnimationFrame(function () { paintParallax(); raf = null; }); }
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  onScroll();
  paintParallax();

  /* ---- reveal on scroll ---- */
  var anims = [].slice.call(document.querySelectorAll(".anim"));
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    anims.forEach(function (el) { io.observe(el); });
    setTimeout(function () {
      anims.forEach(function (el) {
        if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add("in");
      });
    }, 900);
  } else {
    anims.forEach(function (el) { el.classList.add("in"); });
  }

  /* ---- image fade-in with shimmer removal ---- */
  [].slice.call(document.querySelectorAll(".img-wrap img")).forEach(function (img) {
    var wrap = img.parentNode;
    var done = function () { img.classList.add("loaded"); wrap.classList.add("done"); };
    if (img.complete && img.naturalWidth) done();
    else img.addEventListener("load", done, { once: true });
    img.addEventListener("error", function () { wrap.classList.add("done"); }, { once: true });
  });


  /* ---- desktop / mobile switch: sliding pill, cross-faded panes ---- */
  var shotToggle = document.querySelector("[data-shot-toggle]");
  if (shotToggle) {
    var panes = [].slice.call(document.querySelectorAll("[data-pane]"));
    var shotView = shotToggle.parentNode.querySelector(".shot-view");
    var ind = document.createElement("span");
    ind.className = "seg-ind";
    ind.setAttribute("aria-hidden", "true");
    shotToggle.appendChild(ind);
    shotToggle.classList.add("has-ind");

    var activeBtn = function () { return shotToggle.querySelector("button.on") || shotToggle.querySelector("button"); };
    var place = function () {
      var b = activeBtn();
      if (!b) return;
      ind.style.width = b.offsetWidth + "px";
      ind.style.transform = "translate3d(" + b.offsetLeft + "px,0,0)";
    };
    var paneHeight = function (p) {
      if (!p) return 0;
      var h = p.offsetHeight;
      if (h) return h;
      var im = p.querySelector("img");
      if (im && im.getAttribute("width") && shotView.clientWidth) {
        h = shotView.clientWidth * (parseFloat(im.getAttribute("height")) / parseFloat(im.getAttribute("width")));
      }
      return h || 0;
    };
    var fitHeight = function () {
      if (!shotView || !shotView.classList.contains("anim-ready")) return;
      var h = paneHeight(shotView.querySelector(".pane.on") || panes[0]);
      if (h) shotView.style.height = h + "px";
    };

    if (shotView && !reduce) {
      shotView.classList.add("anim-ready");
      fitHeight();
      window.addEventListener("resize", function () { place(); fitHeight(); });
      window.addEventListener("load", function () { place(); fitHeight(); });
      [].slice.call(shotView.querySelectorAll("img")).forEach(function (im) {
        if (!im.complete) im.addEventListener("load", fitHeight, { once: true });
      });
    }
    place();
    var shotLabel = document.querySelector("[data-shot-label]");
    var setLabel = function (kind) {
      if (shotLabel) shotLabel.textContent = (kind === "mobile" ? "Mobile \u00b7 390px" : "Desktop \u00b7 1440px");
    };

    shotToggle.addEventListener("click", function (e) {
      var b = e.target.closest("button");
      if (!b) return;
      var kind = b.getAttribute("data-kind");
      var animating = shotView && shotView.classList.contains("anim-ready");
      if (animating) shotView.style.height = shotView.offsetHeight + "px";
      shotToggle.querySelectorAll("button").forEach(function (x) { x.classList.toggle("on", x === b); });
      panes.forEach(function (p) {
        p.classList.toggle("on", p.getAttribute("data-pane") === kind);
        var im = p.querySelector("img");
        if (im && !im.complete) im.loading = "eager";
      });
      place();
      setLabel(kind);
      if (animating) {
        var nh = paneHeight(shotView.querySelector(".pane.on"));
        if (nh) requestAnimationFrame(function () { shotView.style.height = nh + "px"; });
      }
    });
  }

  /* ---- viewer ---- */
  var viewer = document.querySelector("[data-viewer]");
  if (viewer) {
    var track = viewer.querySelector(".viewer-track");
    var slides = [].slice.call(viewer.querySelectorAll(".v-slide"));
    var dotsBox = viewer.querySelector(".v-dots");
    var count = viewer.querySelector(".v-count b");
    var prev = viewer.querySelector(".v-btn[data-dir='prev']");
    var next = viewer.querySelector(".v-btn[data-dir='next']");
    var current = 0;

    var totalEl = viewer.querySelector(".v-count");
    var active = slides.slice();
    var dots = [];
    function buildDots() {
      dotsBox.innerHTML = "";
      dots = active.map(function (_, i) {
        var b = document.createElement("button");
        b.type = "button";
        b.setAttribute("aria-label", "Image " + (i + 1));
        b.addEventListener("click", function () { go(i); });
        dotsBox.appendChild(b);
        return b;
      });
    }
    function setTotal() {
      if (!totalEl) return;
      totalEl.innerHTML = "<b>" + String(current + 1).padStart(2, "0") + "</b> / " + String(active.length).padStart(2, "0");
    }

    function sync(i) {
      var moved = i !== current;
      current = Math.max(0, Math.min(active.length - 1, i));
      dots.forEach(function (d, k) { d.classList.toggle("on", k === current); });
      active.forEach(function (s, k) { s.classList.toggle("is-active", k === current); });
      if (count) count.textContent = String(current + 1).padStart(2, "0");
      setTotal();
      if (moved && totalEl) {
        totalEl.classList.remove("tick");
        void totalEl.offsetWidth;
        totalEl.classList.add("tick");
      }
      if (prev) prev.disabled = current === 0;
      if (next) next.disabled = current === active.length - 1;
    }

    function go(i) {
      var idx = Math.max(0, Math.min(active.length - 1, i));
      var s = active[idx];
      track.scrollTo({ left: s.offsetLeft - track.offsetLeft, behavior: reduce ? "auto" : "smooth" });
      sync(idx);
    }

    track.addEventListener("scroll", function () {
      var mid = track.scrollLeft + track.clientWidth / 2;
      var best = 0, dist = Infinity;
      active.forEach(function (s, i) {
        if (!s.clientWidth) return;
        var c = s.offsetLeft - track.offsetLeft + s.clientWidth / 2;
        var d = Math.abs(c - mid);
        if (d < dist) { dist = d; best = i; }
      });
      if (best !== current) sync(best);
      paintV();
    }, { passive: true });

    if (prev) prev.addEventListener("click", function () { go(current - 1); });
    if (next) next.addEventListener("click", function () { go(current + 1); });

    /* keyboard when the viewer has focus */
    viewer.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { e.preventDefault(); go(current + 1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); go(current - 1); }
    });

    var vprog = document.createElement("div");
    vprog.className = "v-prog";
    vprog.innerHTML = "<i></i>";
    track.parentNode.insertBefore(vprog, track.nextSibling);
    var vfill = vprog.firstChild;
    var paintV = function () {
      var max = track.scrollWidth - track.clientWidth;
      vfill.style.transform = "scaleX(" + (max > 4 ? Math.min(1, Math.max(0, track.scrollLeft / max)) : 0) + ")";
    };
    window.addEventListener("resize", paintV);

    buildDots();
    sync(0);
    paintV();

    /* gallery tabs: desktop / mobile */
    var tabs = document.querySelector("[data-tabs]");
    if (tabs) {
      var all = slides;
      var applyKind = function (kind) {
        all.forEach(function (s) { s.style.display = (s.getAttribute("data-kind") === kind) ? "" : "none"; });
        active = all.filter(function (s) { return s.getAttribute("data-kind") === kind; });
        if (!active.length) active = all.slice();
        buildDots();
        track.scrollTo({ left: 0, behavior: "auto" });
        sync(0);
        paintV();
      };
      tabs.addEventListener("click", function (e) {
        var b = e.target.closest("button");
        if (!b) return;
        var kind = b.getAttribute("data-kind");
        tabs.querySelectorAll("button").forEach(function (x) { x.classList.toggle("on", x === b); });
        applyKind(kind);
      });
      /* start on the first tab so the tallest slide does not set the row height */
      var firstTab = tabs.querySelector("button.on") || tabs.querySelector("button");
      if (firstTab) applyKind(firstTab.getAttribute("data-kind"));
    }

    /* ---- lightbox ---- */
    var lb = document.getElementById("lb");
    if (lb) {
      var lbImg = lb.querySelector("img");
      var lbCap = lb.querySelector(".lb-cap");
      var idx = 0;

      function show(i) {
        idx = (i + slides.length) % slides.length;
        var s = slides[idx];
        var img = s.querySelector("img");
        lbImg.src = img.getAttribute("data-full") || img.currentSrc || img.src;
        lbImg.alt = img.alt || "";
        lbCap.textContent = s.getAttribute("data-caption") || "";
      }
      function open(i) {
        show(i);
        lb.classList.add("open");
        lb.removeAttribute("hidden");
        document.documentElement.style.overflow = "hidden";
        lb.querySelector(".lb-x").focus();
      }
      function close() {
        lb.classList.remove("open");
        lb.setAttribute("hidden", "");
        document.documentElement.style.overflow = "";
      }

      slides.forEach(function (s, i) {
        s.addEventListener("click", function () { open(i); });
        s.setAttribute("tabindex", "0");
        s.setAttribute("role", "button");
        s.addEventListener("keydown", function (e) {
          if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(i); }
        });
      });

      lb.querySelector(".lb-x").addEventListener("click", close);
      lb.querySelector(".lb-nav.prev").addEventListener("click", function () { show(idx - 1); });
      lb.querySelector(".lb-nav.next").addEventListener("click", function () { show(idx + 1); });
      lb.addEventListener("click", function (e) {
        if (e.target === lb || e.target.classList.contains("lb-stage")) close();
      });
      document.addEventListener("keydown", function (e) {
        if (!lb.classList.contains("open")) return;
        if (e.key === "Escape") close();
        if (e.key === "ArrowRight") show(idx + 1);
        if (e.key === "ArrowLeft") show(idx - 1);
      });

      /* swipe in the lightbox */
      var sx = 0, sy = 0;
      lb.addEventListener("touchstart", function (e) {
        sx = e.touches[0].clientX; sy = e.touches[0].clientY;
      }, { passive: true });
      lb.addEventListener("touchend", function (e) {
        var dx = e.changedTouches[0].clientX - sx;
        var dy = e.changedTouches[0].clientY - sy;
        if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) show(dx < 0 ? idx + 1 : idx - 1);
      }, { passive: true });
    }
  }
})();
