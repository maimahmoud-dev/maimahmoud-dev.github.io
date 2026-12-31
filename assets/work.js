/* Mai Mahmoud — project case-study interactions */
(function () {
  "use strict";

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- reveal on scroll, once, only when JS is running ---------- */
  if (!reduce && "IntersectionObserver" in window) {
    var revs = Array.prototype.slice.call(document.querySelectorAll(".case-hero-grid, .feature-grid, .rail-wrap, .next-grid, .spec-grid, .facts, .stats"));
    if (revs.length) {
      document.documentElement.classList.add("js");
      var rio = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.add("in"); rio.unobserve(en.target); }
        });
      }, { rootMargin: "0px 0px -6% 0px", threshold: 0.06 });
      revs.forEach(function (el) { el.classList.add("rev"); rio.observe(el); });
      setTimeout(function () {
        revs.forEach(function (el) {
          if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add("in");
        });
      }, 800);
    }
  }

  /* ---------- scroll progress ---------- */
  var bar = document.querySelector(".scroll-progress");
  var onScrollBar = function () {
    if (!bar) return;
    var h = document.documentElement.scrollHeight - window.innerHeight;
    var p = h > 0 ? Math.min(1, Math.max(0, window.scrollY / h)) : 0;
    bar.style.transform = "scaleX(" + p + ")";
  };

  /* ---------- gentle parallax on the device shots ---------- */
  var layers = Array.prototype.slice.call(document.querySelectorAll("[data-parallax]"));
  var ticking = false;
  var paint = function () {
    var vh = window.innerHeight;
    layers.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) return;
      var mid = r.top + r.height / 2 - vh / 2;
      var speed = parseFloat(el.getAttribute("data-parallax")) || 0;
      el.style.setProperty("--py", (-mid * speed).toFixed(2) + "px");
    });
    ticking = false;
  };
  var requestPaint = function () {
    if (!ticking && !reduce) {
      ticking = true;
      window.requestAnimationFrame(paint);
    }
  };
  window.addEventListener("scroll", function () { onScrollBar(); requestPaint(); }, { passive: true });
  window.addEventListener("resize", requestPaint);
  onScrollBar();
  requestPaint();

  /* ---------- gallery rail ---------- */
  var rail = document.querySelector("[data-rail]");
  if (rail) {
    var track = rail.querySelector(".rail-track") || rail;
    var slides = Array.prototype.slice.call(rail.querySelectorAll(".slide"));
    var fill = document.querySelector(".rail-progress i");
    var prevBtn = document.querySelector(".rail-btn[data-dir='prev']");
    var nextBtn = document.querySelector(".rail-btn[data-dir='next']");
    var paused = false;

    var step = function () {
      if (!slides.length) return 320;
      var a = slides[0].getBoundingClientRect();
      var b = slides[1] ? slides[1].getBoundingClientRect() : null;
      return b ? b.left - a.left : a.width + 18;
    };

    var update = function () {
      var max = rail.scrollWidth - rail.clientWidth;
      var p = max > 0 ? rail.scrollLeft / max : 0;
      if (fill) fill.style.width = Math.max(12, p * 100) + "%";
      if (prevBtn) prevBtn.disabled = rail.scrollLeft < 4;
      if (nextBtn) nextBtn.disabled = rail.scrollLeft > max - 4;
    };

    rail.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();

    var go = function (dir) {
      rail.scrollBy({ left: dir * step(), behavior: reduce ? "auto" : "smooth" });
    };
    if (prevBtn) prevBtn.addEventListener("click", function () { go(-1); });
    if (nextBtn) nextBtn.addEventListener("click", function () { go(1); });

    /* slow drift, pausing on hover, touch, focus or when off screen */
    var visible = false;
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
      }, { threshold: 0.2 }).observe(rail);
    } else { visible = true; }

    ["pointerenter", "pointerdown", "focusin"].forEach(function (ev) {
      rail.addEventListener(ev, function () { paused = true; });
    });
    ["pointerleave", "pointerup", "focusout"].forEach(function (ev) {
      rail.addEventListener(ev, function () { paused = false; });
    });

    var drift = function () {
      if (!reduce && visible && !paused) {
        var max = rail.scrollWidth - rail.clientWidth;
        if (max > 4) {
          if (rail.scrollLeft >= max - 1) {
            rail.scrollTo({ left: 0, behavior: "auto" });
          } else {
            rail.scrollLeft = rail.scrollLeft + 0.45;
          }
        }
      }
      window.requestAnimationFrame(drift);
    };
    if (!reduce) window.requestAnimationFrame(drift);

    /* drag to scroll */
    var down = false, startX = 0, startLeft = 0, moved = 0;
    rail.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "touch") return;
      down = true; moved = 0;
      startX = e.clientX; startLeft = rail.scrollLeft;
      rail.classList.add("dragging");
    });
    window.addEventListener("pointermove", function (e) {
      if (!down) return;
      var dx = e.clientX - startX;
      moved = Math.abs(dx);
      rail.scrollLeft = startLeft - dx;
    });
    window.addEventListener("pointerup", function () {
      if (!down) return;
      down = false;
      rail.classList.remove("dragging");
      update();
    });
    rail.addEventListener("click", function (e) {
      if (moved > 6) { e.preventDefault(); e.stopPropagation(); }
    }, true);
  }

  /* ---------- lightbox ---------- */
  var lb = document.getElementById("lightbox");
  if (lb) {
    var lbImg = lb.querySelector("img");
    var lbCap = lb.querySelector(".lb-cap");
    var triggers = Array.prototype.slice.call(document.querySelectorAll("[data-zoom]"));
    var index = 0;

    var open = function (i) {
      index = (i + triggers.length) % triggers.length;
      var t = triggers[index];
      var img = t.querySelector("img");
      lbImg.src = img.getAttribute("data-full") || img.src;
      lbImg.alt = img.alt || "";
      lbCap.textContent = t.getAttribute("data-caption") || "";
      lb.classList.add("open");
      lb.removeAttribute("hidden");
      document.documentElement.style.overflow = "hidden";
      lb.querySelector(".lb-close").focus();
    };
    var close = function () {
      lb.classList.remove("open");
      lb.setAttribute("hidden", "");
      document.documentElement.style.overflow = "";
      if (triggers[index]) triggers[index].focus();
    };

    triggers.forEach(function (t, i) {
      t.addEventListener("click", function (e) { e.preventDefault(); open(i); });
    });
    lb.querySelector(".lb-close").addEventListener("click", close);
    lb.querySelector(".lb-nav.prev").addEventListener("click", function () { open(index - 1); });
    lb.querySelector(".lb-nav.next").addEventListener("click", function () { open(index + 1); });
    lb.addEventListener("click", function (e) { if (e.target === lb || e.target.classList.contains("lb-stage")) close(); });
    document.addEventListener("keydown", function (e) {
      if (!lb.classList.contains("open")) return;
      if (e.key === "Escape") close();
      if (e.key === "ArrowLeft") open(index - 1);
      if (e.key === "ArrowRight") open(index + 1);
    });
  }
})();
