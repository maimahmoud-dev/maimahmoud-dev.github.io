(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* header background after scrolling */
  var header = document.getElementById("siteHeader");
  var onScroll = function () {
    if (!header) return;
    if (window.scrollY > 24) header.classList.add("scrolled");
    else header.classList.remove("scrolled");
  };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  /* reveal on scroll, with a safety net so nothing can stay hidden */
  var reveals = Array.prototype.slice.call(document.querySelectorAll(".reveal")).filter(function (el) {
    return !el.classList.contains("skill-group");
  });
  if (reveals.length && "IntersectionObserver" in window && !reduceMotion) {
    document.documentElement.classList.add("anim");
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            io.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.06 }
    );
    reveals.forEach(function (el) { io.observe(el); });
    /* safety net: never let content above the fold stay hidden */
    window.setTimeout(function () {
      reveals.forEach(function (el) {
        if (el.getBoundingClientRect().top < window.innerHeight * 1.1) {
          el.classList.add("in");
        }
      });
    }, 1200);
    /* if the observer never fired at all, show everything */
    window.setTimeout(function () {
      if (!document.querySelector(".anim .reveal.in")) {
        reveals.forEach(function (el) { el.classList.add("in"); });
      }
    }, 3000);
  }

  /* stats: count up once the band comes into view */
  var statsEl = document.querySelector(".stats");
  if (statsEl) {
    var counters = Array.prototype.slice.call(statsEl.querySelectorAll("[data-count]"));
    var runCounters = function () {
      counters.forEach(function (el) {
        var raw = el.getAttribute("data-count");
        var target = parseFloat(raw);
        var suffix = el.getAttribute("data-suffix") || "";
        var decimals = raw.indexOf(".") > -1 ? 1 : 0;
        var label = function (value) { return value.toFixed(decimals) + suffix; };
        if (reduceMotion) { el.textContent = label(target); return; }
        var started = null;
        var tick = function (now) {
          if (started === null) started = now;
          var progress = Math.min(1, (now - started) / 1100);
          var eased = 1 - Math.pow(1 - progress, 3);
          el.textContent = label(target * eased);
          if (progress < 1) window.requestAnimationFrame(tick);
          else el.textContent = label(target);
        };
        el.textContent = label(0);
        window.requestAnimationFrame(tick);
      });
    };
    if ("IntersectionObserver" in window && !reduceMotion) {
      var statsIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            runCounters();
            statsIO.disconnect();
          }
        });
      }, { threshold: 0.15 });
      statsIO.observe(statsEl);
    }
  }

  /* skills: stagger the chips in and let a soft glow follow the pointer */
  var skillSection = document.getElementById("skills");
  if (skillSection) {
    var groups = skillSection.querySelectorAll(".skill-group");
    Array.prototype.forEach.call(groups, function (group) {
      var chips = group.querySelectorAll("li");
      Array.prototype.forEach.call(chips, function (chip, index) {
        chip.style.setProperty("--i", String(Math.min(index, 12)));
      });
    });
    if (reduceMotion) document.documentElement.classList.add("anim-fade");
    if ("IntersectionObserver" in window) {
      var skillIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) entry.target.classList.add("in");
        });
      }, { threshold: 0.16, rootMargin: "0px 0px -8% 0px" });
      Array.prototype.forEach.call(groups, function (group) { skillIO.observe(group); });
      window.setTimeout(function () {
        Array.prototype.forEach.call(groups, function (group) {
          if (group.getBoundingClientRect().top < window.innerHeight * 1.2) group.classList.add("in");
        });
      }, 1000);
      window.setTimeout(function () {
        if (!skillSection.querySelector(".skill-group.in")) {
          Array.prototype.forEach.call(groups, function (group) { group.classList.add("in"); });
        }
      }, 2500);
    } else {
      Array.prototype.forEach.call(groups, function (group) { group.classList.add("in"); });
    }
    if (!reduceMotion) {
      var pending = 0, lastX = 0, lastY = 0;
      skillSection.addEventListener("pointermove", function (event) {
        lastX = event.clientX;
        lastY = event.clientY;
        if (pending) return;
        pending = window.requestAnimationFrame(function () {
          pending = 0;
          var box = skillSection.getBoundingClientRect();
          skillSection.style.setProperty("--mx", (lastX - box.left) + "px");
          skillSection.style.setProperty("--my", (lastY - box.top) + "px");
        });
      }, { passive: true });
      skillSection.addEventListener("pointerleave", function () {
        skillSection.style.removeProperty("--mx");
        skillSection.style.removeProperty("--my");
      });
    }
  }

  /* rotating role line */
  var roleEl = document.getElementById("role");
  var roles = [
    "a Full Stack Web Developer & Programming Instructor",
    "a React & Node.js Developer",
    "a CS-Cart Developer",
    "a WordPress Developer",
    "a Programming Instructor"
  ];
  if (roleEl && !reduceMotion && roles.length > 1) {
    var i = 0;
    window.setInterval(function () {
      if (document.hidden) return;
      i = (i + 1) % roles.length;
      roleEl.classList.add("out");
      window.setTimeout(function () {
        roleEl.textContent = roles[i];
        roleEl.classList.remove("out");
      }, 300);
    }, 2800);
  }
})();
/* ---------- motion layer (v3) ---------- */
(function () {
  "use strict";

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* let :active fire on touch for elements that are not links or buttons */
  document.addEventListener("touchstart", function () {}, { passive: true });

  /* grouped items arrive in sequence rather than all at once */
  var groups = document.querySelectorAll(".gh-grid, .co-list, .timeline, .education");
  Array.prototype.forEach.call(groups, function (group) {
    Array.prototype.forEach.call(group.children, function (child, index) {
      if (child.classList && child.classList.contains("reveal")) {
        child.style.setProperty("--i", String(Math.min(index, 3)));
      }
    });
  });

  /* the nav marks the section you are reading */
  var navLinks = Array.prototype.slice.call(document.querySelectorAll(".nav a[href^='#']"));
  if (navLinks.length && "IntersectionObserver" in window) {
    var linkFor = {};
    var sections = [];
    navLinks.forEach(function (link) {
      var id = link.getAttribute("href").slice(1);
      var section = id ? document.getElementById(id) : null;
      if (!section) return;
      linkFor[id] = link;
      sections.push(section);
    });
    if (sections.length) {
      var current = null;
      var navObserver = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            var link = linkFor[entry.target.id];
            if (!link || link === current) return;
            if (current) current.classList.remove("is-current");
            link.classList.add("is-current");
            current = link;
          });
        },
        { rootMargin: "-45% 0px -50% 0px", threshold: 0 }
      );
      sections.forEach(function (section) { navObserver.observe(section); });
    }
  }

  /* a soft light follows the pointer across a card */
  if (finePointer && !reduce) {
    Array.prototype.forEach.call(document.querySelectorAll(".gh-card"), function (card) {
      var frame = 0;
      var x = 0;
      var y = 0;
      card.addEventListener(
        "pointermove",
        function (event) {
          var box = card.getBoundingClientRect();
          x = event.clientX - box.left;
          y = event.clientY - box.top;
          if (frame) return;
          frame = window.requestAnimationFrame(function () {
            frame = 0;
            card.style.setProperty("--mx", x + "px");
            card.style.setProperty("--my", y + "px");
          });
        },
        { passive: true }
      );
    });
  }

  /* on a phone: tap the skills grid and a light blooms under the finger */
  var skills = document.getElementById("skills");
  if (skills && !reduce && !finePointer) {
    var hideTimer = 0;
    var startX = 0;
    var startY = 0;
    var spot = function (event) {
      var box = skills.getBoundingClientRect();
      skills.style.setProperty("--mx", event.clientX - box.left + "px");
      skills.style.setProperty("--my", event.clientY - box.top + "px");
    };
    var dim = function (delay) {
      window.clearTimeout(hideTimer);
      hideTimer = window.setTimeout(function () {
        skills.classList.remove("touch-glow");
      }, delay);
    };
    skills.addEventListener(
      "pointerdown",
      function (event) {
        if (event.pointerType === "mouse") return;
        startX = event.clientX;
        startY = event.clientY;
        spot(event);
        window.clearTimeout(hideTimer);
        skills.classList.add("touch-glow");
      },
      { passive: true }
    );
    skills.addEventListener(
      "pointermove",
      function (event) {
        if (!skills.classList.contains("touch-glow")) return;
        if (Math.abs(event.clientX - startX) > 14 || Math.abs(event.clientY - startY) > 14) {
          dim(0); /* that was a scroll, not a tap */
          return;
        }
        spot(event);
      },
      { passive: true }
    );
    skills.addEventListener("pointerup", function () { dim(700); }, { passive: true });
    skills.addEventListener("pointercancel", function () { dim(0); }, { passive: true });
  }
})();
