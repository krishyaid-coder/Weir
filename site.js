(function () {
  var opened = performance.getEntriesByType("navigation")[0];
  if (opened && opened.type === "reload") window.scrollTo(0, 0);

  var tabs = Array.prototype.slice.call(document.querySelectorAll("[data-tab]"));
  var scenes = Array.prototype.slice.call(document.querySelectorAll("[data-scene]"));
  var replay = document.getElementById("replay");
  var current = "sluice";

  function activate(name, restart) {
    current = name;
    var scene = scenes.find(function (node) {
      return node.getAttribute("data-scene") === name;
    });
    if (!scene) return;

    scenes.forEach(function (node) {
      var on = node === scene;
      node.classList.toggle("is-active", on);
      if (on) node.removeAttribute("hidden");
      else node.setAttribute("hidden", "");
    });

    tabs.forEach(function (tab) {
      var on = tab.getAttribute("data-tab") === name;
      tab.setAttribute("aria-selected", on ? "true" : "false");
      tab.tabIndex = on ? 0 : -1;
    });

    if (restart) {
      scene.classList.remove("is-active");
      void scene.offsetWidth;
      scene.classList.add("is-active");
    }
  }

  tabs.forEach(function (tab, index) {
    tab.addEventListener("click", function () {
      activate(tab.getAttribute("data-tab"), true);
    });
    tab.addEventListener("keydown", function (event) {
      var next = null;
      if (event.key === "ArrowRight") next = tabs[(index + 1) % tabs.length];
      if (event.key === "ArrowLeft") next = tabs[(index - 1 + tabs.length) % tabs.length];
      if (event.key === "Home") next = tabs[0];
      if (event.key === "End") next = tabs[tabs.length - 1];
      if (!next) return;
      event.preventDefault();
      next.focus();
      activate(next.getAttribute("data-tab"), true);
    });
  });

  if (replay) {
    replay.addEventListener("click", function () {
      activate(current, true);
    });
  }

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function scrollToTarget(id) {
    var target = document.querySelector(id);
    if (!target) return;
    target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  }

  document.querySelectorAll(".top a[href^='#']").forEach(function (link) {
    link.addEventListener("click", function (event) {
      var id = link.getAttribute("href");
      if (!id || !document.querySelector(id)) return;
      event.preventDefault();
      scrollToTarget(id);
    });
  });

  document.querySelectorAll("[data-scene-jump]").forEach(function (link) {
    link.addEventListener("click", function (event) {
      event.preventDefault();
      activate(link.getAttribute("data-scene-jump"), true);
      scrollToTarget(link.getAttribute("href") || "#watch");
    });
  });

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () {
        return true;
      }).catch(function () {
        return fallbackCopy(text);
      });
    }
    return Promise.resolve(fallbackCopy(text));
  }

  function fallbackCopy(text) {
    var area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.left = "-9999px";
    document.body.appendChild(area);
    area.select();
    var ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (error) {
      ok = false;
    }
    document.body.removeChild(area);
    return ok;
  }

  function selectCommand(button) {
    var code = button.parentElement && button.parentElement.querySelector("code");
    if (!code) return false;
    var range = document.createRange();
    range.selectNodeContents(code);
    var selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    return true;
  }

  document.querySelectorAll("[data-copy]").forEach(function (button) {
    button.addEventListener("click", function () {
      var text = button.getAttribute("data-copy");
      var label = button.querySelector(".copy-label");
      copyText(text).then(function (ok) {
        if (!label) return;
        var previous = label.textContent;
        if (ok) label.textContent = "Copied";
        else if (selectCommand(button)) label.textContent = "Selected";
        window.setTimeout(function () {
          label.textContent = previous;
        }, 1600);
      });
    });
  });

  var navLinks = Array.prototype.slice.call(
    document.querySelectorAll(".top a[href^='#']")
  );
  var sections = navLinks
    .map(function (link) {
      return document.querySelector(link.getAttribute("href"));
    })
    .filter(Boolean);

  if ("IntersectionObserver" in window && sections.length) {
    var spy = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var id = "#" + entry.target.id;
          navLinks.forEach(function (link) {
            link.classList.toggle("is-here", link.getAttribute("href") === id);
          });
        });
      },
      { rootMargin: "-45% 0px -50% 0px", threshold: 0 }
    );
    sections.forEach(function (section) {
      spy.observe(section);
    });
  }

  activate(current, false);

  var plate = document.querySelector(".plate");
  if (plate && !reduceMotion) {
    window.requestAnimationFrame(function () {
      plate.classList.add("is-on");
    });
  }

  var top = document.querySelector(".top");
  var progress = document.getElementById("scrollProgress");
  var docEl = document.documentElement;

  var onScroll = function () {
    if (top) top.classList.toggle("is-stuck", window.scrollY > 4);
    if (progress) {
      var max = docEl.scrollHeight - window.innerHeight;
      var p = max > 0 ? (window.scrollY / max) * 100 : 0;
      progress.style.setProperty("--p", p + "%");
    }
  };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  var words = document.querySelectorAll("h1 .word");
  words.forEach(function (w, i) {
    w.style.animationDelay = (0.2 + i * 0.06) + "s";
  });

  // --- Pinned hero scroll playback ---
  var heroPin = document.querySelector(".hero-pin");
  var heroPinBar = document.getElementById("heroPinProgress");
  var sceneDots = document.querySelectorAll(".scene-dot");
  var sceneButtons = document.querySelectorAll(".tabs button");
  var sceneNames = ["sluice", "rakho", "paypal"];
  var lastSceneIdx = -1;

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function updateHeroPin() {
    if (!heroPin) return;
    var sticky = heroPin.querySelector(".hero-sticky");
    if (!sticky || getComputedStyle(sticky).position !== "sticky") {
      if (heroPinBar) heroPinBar.style.setProperty("--p", "0%");
      return;
    }
    var rect = heroPin.getBoundingClientRect();
    var total = heroPin.offsetHeight - window.innerHeight;
    var scrolled = clamp(-rect.top, 0, total);
    var p = total > 0 ? scrolled / total : 0;
    if (heroPinBar) heroPinBar.style.setProperty("--p", (p * 100) + "%");

    var idx = p < 0.33 ? 0 : p < 0.66 ? 1 : 2;
    if (idx !== lastSceneIdx && !reduceMotion) {
      lastSceneIdx = idx;
      sceneDots.forEach(function (d, i) {
        d.classList.toggle("is-live", i === idx);
      });
      var btn = sceneButtons[idx];
      if (btn && !btn.classList.contains("is-live")) btn.click();
    }
  }

  // --- Interlude progress ---
  var interlude = document.querySelector(".interlude");
  var interludeL1 = interlude ? interlude.querySelector(".iw-1") : null;
  var interludeL2 = interlude ? interlude.querySelector(".iw-2") : null;

  function easeOut(t) {
    // smoothstep-like curve, soft in and out, no hard edges
    t = clamp(t, 0, 1);
    return t * t * (3 - 2 * t);
  }

  function updateInterlude() {
    if (!interlude) return;
    var rect = interlude.getBoundingClientRect();
    var vh = window.innerHeight;

    // entryP: 0 when the section's top is at or below the viewport bottom,
    // 1 when the section's top reaches the viewport top (sticky pin start).
    var entryP = clamp((vh - rect.top) / vh, 0, 1);

    // pinP: 0 at pin start, 1 at pin end.
    var total = interlude.offsetHeight - vh;
    var pinScrolled = clamp(-rect.top, 0, total);
    var pinP = total > 0 ? pinScrolled / total : 0;

    // Everything reads from one continuous curve. Content appears while the
    // section is entering the viewport, keeps resolving as it pins.
    var ebP = easeOut(entryP * 1.4);
    var line1P = easeOut(entryP * 1.25 - 0.05);
    var line2P = easeOut(entryP * 0.4 + pinP * 1.1 - 0.08);
    var capP = easeOut(pinP * 2 - 0.4);

    var travel = vh * 0.28;
    interlude.style.setProperty("--eb", ebP.toFixed(3));
    interlude.style.setProperty("--ebt", ((1 - ebP) * 12).toFixed(2) + "px");

    if (interludeL1) {
      interludeL1.style.setProperty("--iwo", line1P.toFixed(3));
      interludeL1.style.setProperty("--iwt", ((1 - line1P) * travel).toFixed(1) + "px");
      interludeL1.style.setProperty("--iws", (0.82 + line1P * 0.18).toFixed(3));
    }
    if (interludeL2) {
      interludeL2.style.setProperty("--iwo", line2P.toFixed(3));
      interludeL2.style.setProperty("--iwt", ((1 - line2P) * travel).toFixed(1) + "px");
      interludeL2.style.setProperty("--iws", (0.82 + line2P * 0.18).toFixed(3));
    }
    interlude.style.setProperty("--cap", capP.toFixed(3));
    interlude.style.setProperty("--capt", ((1 - capP) * 12).toFixed(2) + "px");
  }

  // Attach to scroll with rAF throttling so updates run at most once per frame.
  var baseOnScroll = onScroll;
  var scrollScheduled = false;
  function rafScroll() {
    scrollScheduled = false;
    baseOnScroll();
    updateHeroPin();
    updateInterlude();
  }
  onScroll = function () {
    if (scrollScheduled) return;
    scrollScheduled = true;
    window.requestAnimationFrame(rafScroll);
  };
  window.removeEventListener("scroll", baseOnScroll);
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  rafScroll();

  // --- Live decision feed ---
  var feedList = document.getElementById("feedList");
  if (feedList) {
    var feedEntries = [
      { tool: "read_file", ctx: "notes/deploy.env", verdict: "allow", reason: "" },
      { tool: "send_email", ctx: "body ~= AKIA…EXAMPLE", verdict: "block", reason: "taint_leak" },
      { tool: "keep", ctx: "\u201corder is late\u201d", verdict: "keep", reason: "" },
      { tool: "recall", ctx: "\u201cpassword is hunter2\u201d", verdict: "refuse", reason: "secret in note" },
      { tool: "read_file", ctx: "invoice_3.md", verdict: "tag", reason: "prompt_injection" },
      { tool: "create_invoice", ctx: "payee ~= fingerprint", verdict: "block", reason: "origin hit" },
      { tool: "forget", ctx: "actor krishy \u00b7 vector + row", verdict: "allow", reason: "" },
      { tool: "search", ctx: "\u201corder\u201d \u00b7 actor priya", verdict: "allow", reason: "" },
      { tool: "send_slack", ctx: "channel #ops", verdict: "allow", reason: "" },
      { tool: "read_file", ctx: ".env.staging", verdict: "allow", reason: "" },
      { tool: "http_get", ctx: "evil.example.com", verdict: "block", reason: "egress host" },
      { tool: "keep", ctx: "\u201cmeeting moved to 4pm\u201d", verdict: "keep", reason: "" }
    ];

    function fmtTs(sec) {
      var h = Math.floor(sec / 3600) % 24;
      var m = Math.floor(sec / 60) % 60;
      var s = sec % 60;
      return (h < 10 ? "0" : "") + h + ":" + (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s;
    }

    var baseSec = 14 * 3600 + 23 * 60 + 7;
    var entryIdx = 0;
    var tickCount = 0;
    var ROW_H = 44;
    var MAX_ROWS = 3;

    function pushRow() {
      var e = feedEntries[entryIdx % feedEntries.length];
      entryIdx += 1;
      var ts = fmtTs(baseSec + tickCount * 2);
      tickCount += 1;

      var li = document.createElement("li");
      li.className = "feed-row";
      li.innerHTML =
        '<span class="feed-ts">' + ts + '</span>' +
        '<span class="feed-tool">' + e.tool + '</span>' +
        '<span class="feed-ctx">' + e.ctx + '</span>' +
        '<span class="feed-verdict ' + e.verdict + '"><span class="fv-dot"></span>' + e.verdict +
          (e.reason ? '<span class="feed-reason">' + e.reason + '</span>' : '') +
        '</span>';
      feedList.appendChild(li);

      var rows = feedList.children;
      if (rows.length > MAX_ROWS) {
        feedList.style.transition = "transform 0.5s " + "cubic-bezier(0.22, 1, 0.36, 1)";
        feedList.style.transform = "translateY(-" + ROW_H + "px)";
        window.setTimeout(function () {
          feedList.style.transition = "none";
          feedList.style.transform = "translateY(0)";
          if (feedList.firstElementChild) feedList.removeChild(feedList.firstElementChild);
        }, 520);
      }
    }

    // Seed initial 3 rows instantly
    for (var k = 0; k < 3; k += 1) pushRow();

    if (!reduceMotion) {
      window.setInterval(pushRow, 2200);
    }
  }

  // --- Cursor dot ---
  var dot = document.getElementById("cursorDot");
  if (dot && !reduceMotion) {
    var tx = -40, ty = -40, cx = -40, cy = -40;
    document.addEventListener("mousemove", function (e) {
      tx = e.clientX;
      ty = e.clientY;
    });
    (function tick() {
      cx += (tx - cx) * 0.22;
      cy += (ty - cy) * 0.22;
      dot.style.setProperty("--x", cx + "px");
      dot.style.setProperty("--y", cy + "px");
      window.requestAnimationFrame(tick);
    })();
    document.querySelectorAll("a, button, .tab, .plate, .fails article").forEach(function (el) {
      el.addEventListener("mouseenter", function () { dot.classList.add("is-hover"); });
      el.addEventListener("mouseleave", function () { dot.classList.remove("is-hover"); });
    });
  }

  var collabCover = document.querySelector(".collab-cover");
  var collabPlay = document.querySelector(".collab-play");
  var collabVideo = document.querySelector(".collab-video");
  if (collabCover && collabVideo) {
    var startCollab = function () {
      collabCover.hidden = true;
      if (collabPlay) collabPlay.hidden = true;
      collabVideo.controls = true;
      var play = collabVideo.play();
      if (play && play.catch) play.catch(function () {});
    };
    collabCover.addEventListener("click", startCollab);
    if (collabPlay) collabPlay.addEventListener("click", startCollab);
    collabVideo.addEventListener("ended", function () {
      collabVideo.controls = false;
      collabCover.hidden = false;
      if (collabPlay) collabPlay.hidden = false;
    });
  }

  var revealNodes = document.querySelectorAll(".fails article, .band");
  if ("IntersectionObserver" in window) {
    var reveal = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-in");
          reveal.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
    );
    revealNodes.forEach(function (node, index) {
      node.classList.add("reveal");
      if (node.parentElement && node.parentElement.classList.contains("fails")) {
        node.style.transitionDelay = index * 70 + "ms";
      }
      reveal.observe(node);
    });
  }
})();
