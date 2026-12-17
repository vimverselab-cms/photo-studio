/* ==========================================================================
   IVORY & GRAIN — THEME
   Light / dark toggle shared by every page.
   The saved choice wins; otherwise the system preference decides. The initial
   class is applied by a tiny inline script in each <head> so nothing flashes.
   ========================================================================== */

(function () {
  "use strict";

  var KEY = (typeof CONFIG !== "undefined" && CONFIG.storageKeys && CONFIG.storageKeys.theme) || "ps.theme.v1";
  var COLORS = { light: "#FAF6F0", dark: "#121110" };
  var root = document.documentElement;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var system = window.matchMedia("(prefers-color-scheme: dark)");

  function saved() {
    try {
      var value = localStorage.getItem(KEY);
      return value === "dark" || value === "light" ? value : null;
    } catch (error) {
      return null;
    }
  }

  function save(value) {
    try { localStorage.setItem(KEY, value); } catch (error) { /* storage blocked */ }
  }

  function current() {
    return root.classList.contains("dark") ? "dark" : "light";
  }

  function meta() {
    return document.getElementById("metaThemeColor") || document.querySelector('meta[name="theme-color"]');
  }

  function syncUI() {
    var mode = current();
    var metaTag = meta();
    if (metaTag) metaTag.setAttribute("content", COLORS[mode]);

    document.querySelectorAll("[data-theme-toggle]").forEach(function (button) {
      button.setAttribute("aria-label", mode === "dark" ? "Switch to the light theme" : "Switch to the dark theme");
      button.setAttribute("aria-pressed", mode === "dark" ? "true" : "false");
      button.setAttribute("title", mode === "dark" ? "Light theme" : "Dark theme");
    });
  }

  function apply(mode, options) {
    var opts = options || {};
    var next = mode === "dark" ? "dark" : "light";

    if (!reduceMotion && opts.animate !== false) {
      root.classList.add("theme-anim");
      window.clearTimeout(apply._timer);
      apply._timer = window.setTimeout(function () {
        root.classList.remove("theme-anim");
      }, 340);
    }

    root.classList.toggle("dark", next === "dark");
    if (opts.persist !== false) save(next);
    syncUI();
  }

  function toggle() {
    apply(current() === "dark" ? "light" : "dark");
  }

  document.addEventListener("click", function (event) {
    var button = event.target.closest("[data-theme-toggle]");
    if (!button) return;
    event.preventDefault();
    toggle();
  });

  /* A page loaded in a second tab picks up the change without a reload. */
  window.addEventListener("storage", function (event) {
    if (event.key !== KEY || !event.newValue) return;
    apply(event.newValue, { persist: false });
  });

  /* Follow the OS only while the visitor has not made a choice. */
  var onSystemChange = function (event) {
    if (saved()) return;
    apply(event.matches ? "dark" : "light", { persist: false });
  };
  if (typeof system.addEventListener === "function") system.addEventListener("change", onSystemChange);
  else if (typeof system.addListener === "function") system.addListener(onSystemChange);

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", syncUI);
  } else {
    syncUI();
  }

  window.Theme = {
    get: current,
    set: function (mode) { apply(mode); },
    toggle: toggle,
    sync: syncUI,
    clear: function () {
      try { localStorage.removeItem(KEY); } catch (error) { /* storage blocked */ }
      apply(system.matches ? "dark" : "light", { persist: false });
    }
  };
})();
