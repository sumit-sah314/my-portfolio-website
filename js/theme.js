// Themes: "paper" (math), "neural" (machine learning), "terminal" (programming).
// Loaded in <head> (not deferred) so the page never flashes the wrong theme. With no saved choice,
// a light system setting gets paper and a dark one gets neural.
(function () {
  var KEY = "site-theme";
  var THEMES = [
    { id: "paper", glyph: "∑", label: "Paper", hint: "math" },
    { id: "neural", glyph: "◉", label: "Neural", hint: "machine learning" },
    { id: "terminal", glyph: ">_", label: "Terminal", hint: "programming" },
  ];
  var OLD = { light: "paper", dark: "neural", math: "neural" }; // choices saved by an earlier version
  var root = document.documentElement;
  var system = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;

  function isTheme(id) {
    return THEMES.some(function (t) { return t.id === id; });
  }

  function saved() {
    try {
      var t = localStorage.getItem(KEY);
      t = OLD[t] || t;
      return isTheme(t) ? t : null;
    } catch (e) {
      return null; // storage blocked
    }
  }

  function systemTheme() {
    return system && system.matches ? "neural" : "paper";
  }

  function apply(id) {
    root.dataset.theme = id;
    var buttons = document.querySelectorAll("#theme-switch button");
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].setAttribute("aria-pressed", String(buttons[i].dataset.theme === id));
    }
  }

  apply(saved() || systemTheme());

  if (system && system.addEventListener) {
    system.addEventListener("change", function () {
      if (!saved()) apply(systemTheme());
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    var host = document.getElementById("theme-switch");
    if (!host) return;
    THEMES.forEach(function (t) {
      var b = document.createElement("button");
      b.type = "button";
      b.dataset.theme = t.id;
      b.title = t.label + " theme (" + t.hint + ")";
      b.setAttribute("aria-label", t.label + " theme, " + t.hint);
      var glyph = document.createElement("span");
      glyph.className = "theme-glyph";
      glyph.setAttribute("aria-hidden", "true");
      glyph.textContent = t.glyph;
      var label = document.createElement("span");
      label.className = "theme-label";
      label.textContent = t.label;
      b.append(glyph, label);
      b.addEventListener("click", function () {
        apply(t.id);
        try {
          localStorage.setItem(KEY, t.id);
        } catch (e) {
          // Storage blocked: the theme still changes for this visit.
        }
      });
      host.append(b);
    });
    apply(root.dataset.theme);
  });
})();
