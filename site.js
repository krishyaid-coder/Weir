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
