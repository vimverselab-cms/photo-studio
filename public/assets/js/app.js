/* ==========================================================================
   IVORY & GRAIN — APP
   Shared chrome (header, mobile menu, booking drawer, WhatsApp bubble, toasts,
   lightbox, film modal), home page sections and subtle 3D motion.
   ========================================================================== */

(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var FOCUSABLE = "a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])";
  var WA_GLYPH = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.347-.347.52-.52.174-.174.232-.298.347-.497.116-.198.058-.372-.028-.52-.086-.148-.669-1.611-.916-2.206-.242-.579-.487-.5-.669-.51l-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>';

  var $ = function (selector, root) { return (root || document).querySelector(selector); };
  var $$ = function (selector, root) { return Array.prototype.slice.call((root || document).querySelectorAll(selector)); };

  function icons() {
    if (window.lucide && typeof window.lucide.createIcons === "function") {
      window.lucide.createIcons();
    }
  }

  function pad(n) { return n < 10 ? "0" + n : String(n); }

  function isVisible(el) {
    return !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length);
  }

  /* ---------------- dialogs, focus trap, scroll lock ---------------- */

  var dialogStack = [];
  var scrollLocks = 0;

  function lockScroll() {
    scrollLocks += 1;
    if (scrollLocks === 1) {
      document.body.classList.add("no-scroll");
      document.body.style.overflow = "hidden";
    }
  }

  function unlockScroll() {
    scrollLocks = Math.max(0, scrollLocks - 1);
    if (scrollLocks === 0) {
      document.body.classList.remove("no-scroll");
      document.body.style.overflow = "";
    }
  }

  function trapFocus(container) {
    function onKey(event) {
      if (event.key !== "Tab") return;
      var items = $$(FOCUSABLE, container).filter(isVisible);
      if (!items.length) return;
      var first = items[0];
      var last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    container.addEventListener("keydown", onKey);
    return function () { container.removeEventListener("keydown", onKey); };
  }

  document.addEventListener("keydown", function (event) {
    var top = dialogStack[dialogStack.length - 1];
    if (!top) return;
    if (event.key === "Escape") {
      event.preventDefault();
      top.close();
      return;
    }
    if (top.onKey) top.onKey(event, top.close);
  });

  function openDialog(element, options) {
    var opts = options || {};
    var previous = document.activeElement;
    var releaseTrap = trapFocus(element);
    var closed = false;

    element.classList.add("is-open");
    element.setAttribute("aria-hidden", "false");
    lockScroll();

    var entry = {
      el: element,
      onKey: opts.onKey,
      close: function () {
        if (closed) return;
        closed = true;
        element.classList.remove("is-open");
        element.setAttribute("aria-hidden", "true");
        releaseTrap();
        unlockScroll();
        var at = dialogStack.indexOf(entry);
        if (at > -1) dialogStack.splice(at, 1);
        if (typeof opts.onClose === "function") opts.onClose();
        if (previous && typeof previous.focus === "function") previous.focus();
      }
    };
    dialogStack.push(entry);

    var target = opts.initialFocus || element.querySelector("[data-autofocus]") || $$(FOCUSABLE, element).filter(isVisible)[0];
    if (target) window.setTimeout(function () { target.focus(); }, 40);

    return entry.close;
  }

  /* ---------------- toasts ---------------- */

  var toastStack;

  function toast(title, message, iconName) {
    if (!toastStack) {
      toastStack = document.createElement("div");
      toastStack.className = "toast-stack";
      toastStack.setAttribute("aria-live", "polite");
      toastStack.setAttribute("aria-atomic", "false");
      document.body.appendChild(toastStack);
    }
    if (toastStack.children.length > 2) toastStack.removeChild(toastStack.firstElementChild);

    var el = document.createElement("div");
    el.className = "toast";
    el.innerHTML = '<i data-lucide="' + (iconName || "check") + '"></i><div><strong></strong><span></span></div>';
    el.querySelector("strong").textContent = title;
    el.querySelector("span").textContent = message || "";
    if (!message) el.querySelector("span").remove();
    toastStack.appendChild(el);
    icons();
    window.requestAnimationFrame(function () { el.classList.add("is-in"); });
    window.setTimeout(function () {
      el.classList.remove("is-in");
      el.classList.add("is-out");
      window.setTimeout(function () { el.remove(); }, 420);
    }, 3400);
  }

  /* ---------------- config binding ---------------- */

  function applyConfig() {
    $$("[data-brand-name]").forEach(function (el) { el.textContent = CONFIG.brandName; });
    $$("[data-brand-initials]").forEach(function (el) { el.textContent = CONFIG.brandInitials; });
    $$("[data-brand-tagline]").forEach(function (el) { el.textContent = CONFIG.brandTagline; });
    $$("[data-brand-city]").forEach(function (el) { el.textContent = CONFIG.brandCity; });
    $$("[data-advance-percent]").forEach(function (el) { el.textContent = CONFIG.advancePercent + "%"; });
    $$("[data-currency]").forEach(function (el) { el.textContent = CONFIG.currency; });
    $$("[data-travel-note]").forEach(function (el) { el.textContent = CONFIG.travelNote; });
    $$("[data-response-note]").forEach(function (el) { el.textContent = CONFIG.responseNote; });

    $$("[data-contact]").forEach(function (el) {
      var kind = el.getAttribute("data-contact");
      if (kind === "phone") {
        el.textContent = CONFIG.phoneDisplay;
        el.setAttribute("href", "tel:+" + CONFIG.whatsappNumber);
      } else if (kind === "email") {
        el.textContent = CONFIG.email;
        el.setAttribute("href", "mailto:" + CONFIG.email);
      } else if (kind === "address") {
        el.textContent = CONFIG.address;
      } else if (kind === "hours") {
        el.textContent = CONFIG.openingHours;
      } else if (kind === "whatsapp") {
        el.textContent = CONFIG.phoneDisplay;
        el.setAttribute("href", checkDateLink());
        el.setAttribute("target", "_blank");
        el.setAttribute("rel", "noopener");
      }
    });

    $$("[data-social]").forEach(function (el) {
      var key = el.getAttribute("data-social");
      if (CONFIG.socials[key]) el.setAttribute("href", CONFIG.socials[key]);
      el.setAttribute("target", "_blank");
      el.setAttribute("rel", "noopener");
    });

    $$("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });

    $$("[data-wa]").forEach(function (el) {
      var kind = el.getAttribute("data-wa");
      var message = "Hi " + CONFIG.brandName + ", I want to check a date for my event.";
      if (kind === "offers") message = "Hi " + CONFIG.brandName + ", please send me your latest wedding offers and availability.";
      if (kind === "packages") message = "Hi " + CONFIG.brandName + ", I would like to know more about your photography and film packages.";
      if (kind === "story" && el.getAttribute("data-story-name")) {
        message = "Hi " + CONFIG.brandName + ", I loved the " + el.getAttribute("data-story-name") + " story on your site. Can you share a similar package?";
      }
      el.setAttribute("href", waLink(message));
      el.setAttribute("target", "_blank");
      el.setAttribute("rel", "noopener");
    });
  }

  /* ---------------- header ---------------- */

  function initHeader() {
    var header = $("#siteHeader");
    if (!header) return;
    function onScroll() {
      header.classList.toggle("is-scrolled", window.scrollY > 32);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  /* ---------------- mobile menu ---------------- */

  var mobileMenu = null;
  var closeMobileMenu = null;
  var menuButton = null;

  function buildMobileMenu() {
    var home = document.body.classList.contains("page-home");
    var prefix = home ? "" : "/";
    var links = [
      ["Portfolio", prefix + "#portfolio"],
      ["Films", prefix + "#films"],
      ["Packages", prefix + "#packages"],
      ["Add-ons", prefix + "#addons"],
      ["The studio", prefix + "#studio"],
      ["Reviews", prefix + "#reviews"],
      ["Booking & policies", "/policy"]
    ];
    var el = document.createElement("div");
    el.className = "mobile-menu";
    el.id = "mobileMenu";
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    el.setAttribute("aria-label", "Site menu");
    el.setAttribute("aria-hidden", "true");
    el.innerHTML =
      '<div class="mobile-menu-top">' +
        '<a href="/" class="brand" aria-label="' + escapeHTML(CONFIG.brandName) + ' home">' +
          '<span class="brand-mark" data-brand-initials>' + escapeHTML(CONFIG.brandInitials) + '</span>' +
          '<span class="brand-word"><span class="brand-name" data-brand-name>' + escapeHTML(CONFIG.brandName) + '</span><span class="brand-sub" data-brand-tagline>' + escapeHTML(CONFIG.brandTagline) + '</span></span>' +
        '</a>' +
        '<button type="button" class="icon-btn" id="mobileMenuClose" aria-label="Close menu" data-autofocus><i data-lucide="x"></i></button>' +
      '</div>' +
      '<nav aria-label="Mobile navigation">' +
        links.map(function (item, index) {
          return '<a class="mobile-link" href="' + item[1] + '" style="--i:' + index + '">' + item[0] + '<span>' + pad(index + 1) + '</span></a>';
        }).join("") +
      '</nav>' +
      '<div class="mobile-menu-foot">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:16px;border-top:1px solid rgba(250,246,240,.14);padding-top:16px">' +
          '<span style="font-size:9px;letter-spacing:.24em;text-transform:uppercase;color:rgba(250,246,240,.5)">Light or dark</span>' +
          '<button type="button" class="theme-toggle" data-theme-toggle aria-label="Switch theme" aria-pressed="false">' +
            '<span class="theme-icon theme-sun"><i data-lucide="sun"></i></span>' +
            '<span class="theme-icon theme-moon"><i data-lucide="moon"></i></span>' +
          '</button>' +
        '</div>' +
        '<a class="btn btn-champagne" data-wa="check-date">Check a date on WhatsApp <i data-lucide="arrow-up-right"></i></a>' +
        '<p style="font-size:10px;letter-spacing:.2em;text-transform:uppercase;color:rgba(250,246,240,.45)">' + escapeHTML(CONFIG.address) + '</p>' +
      '</div>';
    document.body.appendChild(el);
    return el;
  }

  function initMobileMenu() {
    menuButton = $("#menuBtn");
    mobileMenu = buildMobileMenu();
    var closeBtn = $("#mobileMenuClose");
    if (window.Theme && typeof window.Theme.sync === "function") window.Theme.sync();

    function openMenu() {
      closeMobileMenu = openDialog(mobileMenu, {
        initialFocus: closeBtn,
        onClose: function () {
          closeMobileMenu = null;
          if (menuButton) menuButton.setAttribute("aria-expanded", "false");
        }
      });
      if (menuButton) menuButton.setAttribute("aria-expanded", "true");
    }

    if (menuButton) {
      menuButton.setAttribute("aria-controls", "mobileMenu");
      menuButton.addEventListener("click", function () {
        if (closeMobileMenu) closeMobileMenu();
        else openMenu();
      });
    }
    closeBtn.addEventListener("click", function () { if (closeMobileMenu) closeMobileMenu(); });
    $$(".mobile-link", mobileMenu).forEach(function (link) {
      link.addEventListener("click", function () { if (closeMobileMenu) closeMobileMenu(); });
    });
    $$(".mobile-menu-foot a", mobileMenu).forEach(function (link) {
      link.addEventListener("click", function () { if (closeMobileMenu) closeMobileMenu(); });
    });
  }

  /* ---------------- bag drawer ---------------- */

  var drawer, drawerOverlay, drawerClose = null;

  function buildDrawer() {
    drawerOverlay = document.createElement("div");
    drawerOverlay.className = "overlay";
    drawerOverlay.setAttribute("aria-hidden", "true");

    drawer = document.createElement("aside");
    drawer.className = "drawer";
    drawer.id = "bagDrawer";
    drawer.setAttribute("role", "dialog");
    drawer.setAttribute("aria-modal", "true");
    drawer.setAttribute("aria-labelledby", "bagDrawerTitle");
    drawer.setAttribute("aria-hidden", "true");
    drawer.innerHTML =
      '<div class="drawer-head">' +
        '<div><h2 class="drawer-title" id="bagDrawerTitle">Booking bag</h2>' +
        '<p class="drawer-sub">One package · add-ons welcome</p></div>' +
        '<button type="button" class="icon-btn" id="bagClose" aria-label="Close booking bag" data-autofocus><i data-lucide="x"></i></button>' +
      '</div>' +
      '<div class="drawer-body" id="bagBody"></div>' +
      '<div class="drawer-foot" id="bagFoot" hidden></div>';

    document.body.appendChild(drawerOverlay);
    document.body.appendChild(drawer);

    drawerOverlay.addEventListener("click", closeDrawer);
    $("#bagClose").addEventListener("click", closeDrawer);
    drawer.addEventListener("click", function (event) {
      if (event.target.closest("[data-close-drawer]")) closeDrawer();
    });
    drawer.addEventListener("click", function (event) {
      var removeAddon = event.target.closest("[data-remove-addon]");
      var removePackage = event.target.closest("[data-remove-package]");
      if (removePackage) {
        BookingBag.removePackage();
        toast("Package removed", "Your add-ons are still saved.", "trash-2");
      } else if (removeAddon) {
        BookingBag.removeAddon(removeAddon.getAttribute("data-remove-addon"));
        toast("Add-on removed", "You can add it back at any time.", "trash-2");
      }
    });
  }

  function openDrawer() {
    if (!drawer || drawerClose) return;
    drawerOverlay.classList.add("is-open");
    drawerClose = openDialog(drawer, {
      initialFocus: $("#bagClose"),
      onClose: function () {
        drawerClose = null;
        drawerOverlay.classList.remove("is-open");
      }
    });
  }

  function closeDrawer() {
    if (drawerClose) drawerClose();
  }

  function renderBag(data) {
    if (!drawer) return;
    var body = $("#bagBody");
    var foot = $("#bagFoot");
    if (!body || !foot) return;

    if (!data.package && !data.addons.length) {
      body.innerHTML =
        '<div class="bag-empty">' +
          '<div class="bag-empty-icon"><i data-lucide="camera"></i></div>' +
          '<h3>Your bag is empty</h3>' +
          '<p>Choose a package and any add-ons. Send the whole request on WhatsApp when you are ready.</p>' +
          '<a class="btn btn-ink" href="/#packages" data-close-drawer>Browse packages <i data-lucide="arrow-right"></i></a>' +
        '</div>';
      foot.hidden = true;
      foot.innerHTML = "";
      icons();
      return;
    }

    var rows = "";
    if (data.package) {
      rows +=
        '<div class="bag-line">' +
          '<div class="bag-thumb icon" aria-hidden="true"><i data-lucide="camera"></i></div>' +
          '<div class="bag-info">' +
            '<p class="bag-kind">Package</p>' +
            '<p class="bag-name">' + escapeHTML(data.package.name) + '</p>' +
            '<p class="bag-meta">' + escapeHTML(data.package.type) + ' · ' + escapeHTML(data.package.hours) + ' · ' + escapeHTML(data.package.team) + '</p>' +
            '<p class="bag-price">' + formatPrice(data.package.price) + '</p>' +
          '</div>' +
          '<button type="button" class="bag-remove" data-remove-package aria-label="Remove ' + escapeHTML(data.package.name) + ' from bag"><i data-lucide="x"></i></button>' +
        '</div>';
    }

    data.addons.forEach(function (addon) {
      rows +=
        '<div class="bag-line">' +
          '<div class="bag-thumb icon" aria-hidden="true"><i data-lucide="' + escapeHTML(addon.icon) + '"></i></div>' +
          '<div class="bag-info">' +
            '<p class="bag-kind">Add-on</p>' +
            '<p class="bag-name">' + escapeHTML(addon.name) + '</p>' +
            '<p class="bag-price">' + formatPrice(addon.price) + '</p>' +
          '</div>' +
          '<button type="button" class="bag-remove" data-remove-addon="' + escapeHTML(addon.id) + '" aria-label="Remove ' + escapeHTML(addon.name) + ' from bag"><i data-lucide="x"></i></button>' +
        '</div>';
    });

    body.innerHTML = rows;

    foot.hidden = false;
    foot.innerHTML =
      '<div class="totals">' +
        '<div class="totals-row"><span>Subtotal</span><strong>' + formatPrice(data.subtotal) + '</strong></div>' +
        '<div class="totals-row grand"><span>Advance (' + CONFIG.advancePercent + '%)</span><span>' + formatPrice(data.advance) + '</span></div>' +
      '</div>' +
      '<p class="drawer-note"><i data-lucide="info"></i><span data-travel-note>' + escapeHTML(CONFIG.travelNote) + '</span></p>' +
      '<a class="btn btn-ink" href="/booking">Send booking request <i data-lucide="arrow-right"></i></a>';

    icons();
  }

  var lastBagCount = -1;

  function syncBag(data) {
    var badge = $("#bagCount");
    var bagBtn = $("#bagBtn");
    if (badge) {
      badge.textContent = String(data.count);
      badge.classList.toggle("is-empty", data.count === 0);
      if (lastBagCount >= 0 && data.count > lastBagCount) {
        badge.classList.remove("is-bumped");
        void badge.offsetWidth;
        badge.classList.add("is-bumped");
      }
    }
    if (bagBtn) {
      bagBtn.setAttribute("aria-label", "Open booking bag, " + data.count + (data.count === 1 ? " item" : " items"));
    }

    $$("[data-add-package]").forEach(function (button) {
      var active = data.packageId === button.getAttribute("data-add-package");
      button.classList.toggle("is-added", active);
      button.setAttribute("aria-pressed", active ? "true" : "false");
      button.innerHTML = active
        ? '<i data-lucide="check"></i> In your bag'
        : '<i data-lucide="plus"></i> Add to booking';
    });

    $$("[data-add-addon]").forEach(function (button) {
      var id = button.getAttribute("data-add-addon");
      var active = data.addonIds.indexOf(id) !== -1;
      button.classList.toggle("is-added", active);
      button.setAttribute("aria-pressed", active ? "true" : "false");
      button.setAttribute("aria-label", (active ? "Remove " : "Add ") + button.getAttribute("data-addon-name") + (active ? " from" : " to") + " your booking bag");
      button.innerHTML = active
        ? '<i data-lucide="check"></i><span data-addon-label>Added</span>'
        : '<i data-lucide="plus"></i><span data-addon-label>Add</span>';
    });

    lastBagCount = data.count;
    icons();
  }

  function flyToBag(source) {
    if (reduceMotion || !source) return;
    var bagBtn = $("#bagBtn");
    if (!bagBtn) return;
    var start = source.getBoundingClientRect();
    var end = bagBtn.getBoundingClientRect();
    if (!start.width || !end.width) return;

    var ghost = document.createElement("div");
    ghost.setAttribute("aria-hidden", "true");
    ghost.style.cssText = "position:fixed;left:0;top:0;width:58px;height:58px;border-radius:50%;overflow:hidden;z-index:150;pointer-events:none;background:var(--champagne);box-shadow:0 14px 34px rgba(20,17,14,.28);";
    var img = source.closest(".package-card, .addon-card") && source.closest(".package-card, .addon-card").querySelector("img");
    if (img) {
      var copy = document.createElement("img");
      copy.src = img.currentSrc || img.src;
      copy.alt = "";
      copy.style.cssText = "width:100%;height:100%;object-fit:cover;";
      ghost.appendChild(copy);
    } else {
      ghost.innerHTML = '<i data-lucide="camera" style="position:absolute;inset:0;margin:auto;width:22px;height:22px;color:#1C1A17"></i>';
    }
    document.body.appendChild(ghost);
    var fromX = start.left + start.width / 2 - 29;
    var fromY = start.top + start.height / 2 - 29;
    var toX = end.left + end.width / 2 - 29;
    var toY = end.top + end.height / 2 - 29;

    if (ghost.querySelector("[data-lucide]")) icons();

    ghost.animate([
      { transform: "translate(" + fromX + "px," + fromY + "px) scale(1)", opacity: 1 },
      { transform: "translate(" + (fromX + (toX - fromX) * 0.55) + "px," + (fromY + (toY - fromY) * 0.15 - 70) + "px) scale(.85)", opacity: 0.95, offset: 0.55 },
      { transform: "translate(" + toX + "px," + toY + "px) scale(.18)", opacity: 0 }
    ], { duration: 720, easing: "cubic-bezier(.22,1,.36,1)" }).onfinish = function () { ghost.remove(); };
  }

  function initBagActions() {
    document.addEventListener("click", function (event) {
      var packageButton = event.target.closest("[data-add-package]");
      if (packageButton) {
        var id = packageButton.getAttribute("data-add-package");
        var selectedPackage = packages.find(function (item) { return item.id === id; });
        var current = BookingBag.get();
        if (!selectedPackage) return;

        if (current.packageId === id) {
          openDrawer();
          return;
        }

        if (current.package) {
          openConfirm({
            title: "Replace your package?",
            body: "Your bag holds " + current.package.name + ". A booking can only hold one package — replace it with " + selectedPackage.name + "? Add-ons stay in the bag.",
            confirmLabel: "Replace package",
            onConfirm: function () {
              BookingBag.replacePackage(id);
              toast("Package replaced", selectedPackage.name + " is now in your bag.", "camera");
              flyToBag(packageButton);
            }
          });
          return;
        }

        BookingBag.setPackage(id);
        toast(selectedPackage.name + " added", "Add any extras, then send the request on WhatsApp.", "camera");
        flyToBag(packageButton);
        return;
      }

      var addonButton = event.target.closest("[data-add-addon]");
      if (addonButton) {
        var addonId = addonButton.getAttribute("data-add-addon");
        var addon = addons.find(function (item) { return item.id === addonId; });
        if (!addon) return;
        var added = BookingBag.toggleAddon(addonId);
        if (added) {
          toast(addon.name + " added", "It is included in your subtotal.", addon.icon);
          flyToBag(addonButton);
        } else {
          toast(addon.name + " removed", "Your subtotal has been updated.", "trash-2");
        }
      }
    });
  }

  /* ---------------- confirm modal ---------------- */

  var confirmClose = null;

  function buildConfirm() {
    var modal = document.createElement("div");
    modal.className = "modal";
    modal.id = "confirmModal";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-labelledby", "confirmTitle");
    modal.setAttribute("aria-hidden", "true");
    modal.innerHTML =
      '<div class="modal-backdrop" data-confirm-cancel></div>' +
      '<div class="modal-panel">' +
        '<h3 class="modal-title" id="confirmTitle"></h3>' +
        '<p class="modal-body" id="confirmBody"></p>' +
        '<div class="modal-actions">' +
          '<button type="button" class="btn btn-outline" data-confirm-cancel>Cancel</button>' +
          '<button type="button" class="btn btn-ink" id="confirmOk" data-autofocus>Replace package</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(modal);
    return modal;
  }

  function openConfirm(options) {
    var modal = $("#confirmModal") || buildConfirm();
    $("#confirmTitle").textContent = options.title || "Are you sure?";
    $("#confirmBody").textContent = options.body || "";
    var ok = $("#confirmOk");
    ok.textContent = options.confirmLabel || "Confirm";
    ok.onclick = function () {
      if (confirmClose) confirmClose();
      if (typeof options.onConfirm === "function") options.onConfirm();
    };
    $$("[data-confirm-cancel]", modal).forEach(function (el) {
      el.onclick = function () { if (confirmClose) confirmClose(); };
    });
    confirmClose = openDialog(modal, {
      initialFocus: ok,
      onClose: function () { confirmClose = null; }
    });
  }

  /* ---------------- film modal ---------------- */

  function buildFilmModal() {
    var modal = document.createElement("div");
    modal.className = "modal";
    modal.id = "filmModal";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-labelledby", "filmModalTitle");
    modal.setAttribute("aria-hidden", "true");
    modal.innerHTML =
      '<div class="modal-backdrop" data-film-close></div>' +
      '<div class="modal-panel film-modal">' +
        '<video id="filmPlayer" controls playsinline preload="none"></video>' +
        '<div class="film-modal-bar">' +
          '<div><p class="film-modal-title" id="filmModalTitle"></p><p class="film-modal-meta" id="filmModalMeta"></p></div>' +
          '<button type="button" class="film-close" data-film-close aria-label="Close film"><i data-lucide="x"></i></button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(modal);
    return modal;
  }

  var filmClose = null;

  function openFilmById(id) {
    var film = (typeof films !== "undefined" ? films : []).find(function (item) { return item.id === id; });
    if (!film) return;
    var modal = $("#filmModal") || buildFilmModal();
    var player = $("#filmPlayer");
    player.poster = film.poster;
    player.src = film.src;
    $("#filmModalTitle").textContent = film.title;
    $("#filmModalMeta").textContent = film.kind + " · " + film.location + " · " + film.duration;

    $$("[data-film-close]", modal).forEach(function (el) {
      el.onclick = function () { if (filmClose) filmClose(); };
    });

    filmClose = openDialog(modal, {
      initialFocus: $("#filmModalTitle") ? $(".film-close", modal) : null,
      onClose: function () {
        filmClose = null;
        player.pause();
        player.removeAttribute("src");
        player.load();
      }
    });
    var attempt = player.play();
    if (attempt && typeof attempt.catch === "function") attempt.catch(function () { /* autoplay blocked, controls remain */ });
  }

  /* ---------------- lightbox ---------------- */

  var lbItems = [];
  var lbIndex = 0;
  var lbTitle = "";
  var lbClose = null;
  var lbTouchStart = null;

  function buildLightbox() {
    var lb = document.createElement("div");
    lb.className = "lightbox";
    lb.id = "lightbox";
    lb.setAttribute("role", "dialog");
    lb.setAttribute("aria-modal", "true");
    lb.setAttribute("aria-label", "Photograph viewer");
    lb.setAttribute("aria-hidden", "true");
    lb.innerHTML =
      '<div class="lb-top">' +
        '<div><p class="lb-count" id="lbCount"></p><p class="lb-title" id="lbTitle"></p></div>' +
        '<button type="button" class="lb-close" id="lbClose" aria-label="Close gallery" data-autofocus><i data-lucide="x"></i></button>' +
      '</div>' +
      '<div class="lb-stage" id="lbStage">' +
        '<button type="button" class="lb-nav lb-prev" id="lbPrev" aria-label="Previous photograph"><i data-lucide="arrow-left"></i></button>' +
        '<img id="lbImage" alt="">' +
        '<button type="button" class="lb-nav lb-next" id="lbNext" aria-label="Next photograph"><i data-lucide="arrow-right"></i></button>' +
      '</div>' +
      '<p class="lb-caption" id="lbCaption"></p>' +
      '<div class="lb-strip" id="lbStrip" aria-label="Photograph thumbnails"></div>';
    document.body.appendChild(lb);

    $("#lbClose").addEventListener("click", function () { if (lbClose) lbClose(); });
    $("#lbPrev").addEventListener("click", function () { showLightbox(lbIndex - 1); });
    $("#lbNext").addEventListener("click", function () { showLightbox(lbIndex + 1); });
    $("#lbStrip").addEventListener("click", function (event) {
      var thumb = event.target.closest("[data-lb-index]");
      if (thumb) showLightbox(Number(thumb.getAttribute("data-lb-index")));
    });

    $("#lbImage").addEventListener("error", function () {
      this.onerror = null;
      this.src = "/assets/img/fallback-landscape.svg";
    });

    var stage = $("#lbStage");
    stage.addEventListener("touchstart", function (event) {
      if (!event.touches.length) return;
      lbTouchStart = { x: event.touches[0].clientX, y: event.touches[0].clientY };
    }, { passive: true });
    stage.addEventListener("touchend", function (event) {
      if (!lbTouchStart || !event.changedTouches.length) return;
      var dx = event.changedTouches[0].clientX - lbTouchStart.x;
      var dy = event.changedTouches[0].clientY - lbTouchStart.y;
      lbTouchStart = null;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        showLightbox(lbIndex + (dx < 0 ? 1 : -1));
      }
    }, { passive: true });

    return lb;
  }

  function showLightbox(index) {
    if (!lbItems.length) return;
    lbIndex = (index + lbItems.length) % lbItems.length;
    var item = lbItems[lbIndex];
    var image = $("#lbImage");
    image.src = item.src;
    image.alt = item.alt || "";
    $("#lbCaption").textContent = item.alt || "";
    $("#lbCount").textContent = pad(lbIndex + 1) + " / " + pad(lbItems.length);
    $$("#lbStrip [data-lb-index]").forEach(function (thumb) {
      var active = Number(thumb.getAttribute("data-lb-index")) === lbIndex;
      thumb.setAttribute("aria-current", active ? "true" : "false");
      if (active && thumb.scrollIntoView) thumb.scrollIntoView({ block: "nearest", inline: "center", behavior: reduceMotion ? "auto" : "smooth" });
    });
  }

  function openLightbox(items, index, title) {
    if (!items || !items.length) return;
    var lb = $("#lightbox") || buildLightbox();
    lbItems = items;
    lbTitle = title || "";
    $("#lbTitle").textContent = lbTitle;
    $("#lbStrip").innerHTML = items.map(function (item, i) {
      return '<button type="button" class="lb-thumb" data-lb-index="' + i + '" aria-label="Photograph ' + (i + 1) + '"><img src="' + escapeHTML(item.src) + '" alt="" loading="lazy" width="136" height="96"></button>';
    }).join("");
    icons();
    showLightbox(index || 0);

    lbClose = openDialog(lb, {
      initialFocus: $("#lbClose"),
      onClose: function () {
        lbClose = null;
        lbItems = [];
        $("#lbImage").removeAttribute("src");
      },
      onKey: function (event) {
        if (event.key === "ArrowLeft") { event.preventDefault(); showLightbox(lbIndex - 1); }
        if (event.key === "ArrowRight") { event.preventDefault(); showLightbox(lbIndex + 1); }
      }
    });
  }

  /* ---------------- home: portfolio ---------------- */

  function initPortfolio() {
    var grid = $("#portfolioGrid");
    if (!grid) return;

    var ratios = [
      { h: 820, w: 1200 },
      { h: 1500, w: 1200 },
      { h: 1600, w: 1200 },
      { h: 1200, w: 1200 },
      { h: 1400, w: 1200 }
    ];

    grid.innerHTML = stories.map(function (story, index) {
      var ratio = ratios[index % ratios.length];
      var cover = story.cover + "&h=" + ratio.h + "&fit=crop";
      return '<article class="masonry-item" data-type="' + escapeHTML(story.type) + '" data-reveal style="--d:' + Math.min(index * 45, 270) + 'ms">' +
        '<div class="work-card">' +
          '<button type="button" class="work-open" data-open-story="' + escapeHTML(story.id) + '" aria-label="Open photographs of ' + escapeHTML(story.couple) + '">' +
            '<img src="' + escapeHTML(cover) + '" alt="' + escapeHTML(story.couple + ", " + story.type + " in " + story.location) + '" width="' + ratio.w + '" height="' + ratio.h + '" loading="lazy" onerror="this.onerror=null;this.src=\'/assets/img/fallback-portrait.svg\'">' +
            '<span class="work-overlay"></span>' +
            '<span class="work-caption">' +
              '<span class="work-type">' + escapeHTML(story.type) + '</span>' +
              '<span class="work-couple">' + escapeHTML(story.couple) + '</span>' +
              '<span class="work-place">' + escapeHTML(story.location) + '</span>' +
              '<span class="work-view">View gallery <i data-lucide="maximize-2"></i></span>' +
            '</span>' +
          '</button>' +
        '</div>' +
        '<a class="work-foot" href="/story?id=' + encodeURIComponent(story.id) + '">' +
          '<span>' + escapeHTML(story.type) + ' · ' + escapeHTML(story.location) + '</span>' +
          '<span class="work-foot-link">View story <i data-lucide="arrow-up-right"></i></span>' +
        '</a>' +
      '</article>';
    }).join("");

    grid.addEventListener("click", function (event) {
      var trigger = event.target.closest("[data-open-story]");
      if (!trigger) return;
      var story = stories.find(function (item) { return item.id === trigger.getAttribute("data-open-story"); });
      if (!story) return;
      openLightbox(
        story.images.map(function (src, i) { return { src: src, alt: story.captions[i] || story.couple }; }),
        0,
        story.couple + " — " + story.type
      );
    });

    var filters = $$("[data-filter]");
    var empty = $("#portfolioEmpty");
    var status = $("#portfolioStatus");

    filters.forEach(function (button) {
      button.addEventListener("click", function () {
        var type = button.getAttribute("data-filter");
        filters.forEach(function (item) { item.setAttribute("aria-pressed", item === button ? "true" : "false"); });
        var shown = 0;
        $$(".masonry-item", grid).forEach(function (item) {
          var match = type === "All" || item.getAttribute("data-type") === type;
          item.hidden = !match;
          if (match) shown += 1;
        });
        if (empty) empty.hidden = shown > 0;
        if (status) status.textContent = shown + (shown === 1 ? " story" : " stories") + " shown" + (type === "All" ? "" : " in " + type);
        if (!reduceMotion) {
          $$(".masonry-item:not([hidden])", grid).slice(0, 6).forEach(function (item, i) {
            item.animate(
              [{ opacity: 0, transform: "translateY(14px)" }, { opacity: 1, transform: "none" }],
              { duration: 500, delay: i * 40, easing: "cubic-bezier(.22,1,.36,1)", fill: "backwards" }
            );
          });
        }
      });
    });
  }

  /* ---------------- home: films ---------------- */

  function initFilms() {
    var grid = $("#filmsGrid");
    if (!grid) return;
    grid.innerHTML = films.map(function (film, index) {
      return '<button type="button" class="film-card" data-film="' + escapeHTML(film.id) + '" data-reveal style="--d:' + (index * 90) + 'ms" aria-label="Play ' + escapeHTML(film.title) + ', ' + escapeHTML(film.kind) + '">' +
        '<span class="film-poster">' +
          '<img src="' + escapeHTML(film.poster) + '" alt="' + escapeHTML(film.title + ", " + film.kind + " in " + film.location) + '" width="1280" height="800" loading="lazy" onerror="this.onerror=null;this.src=\'/assets/img/fallback-film.svg\'">' +
          '<span class="play-btn"><i data-lucide="play"></i></span>' +
          '<span class="film-duration">' + escapeHTML(film.duration) + '</span>' +
        '</span>' +
        '<span class="film-title">' + escapeHTML(film.title) + '</span>' +
        '<span class="film-meta">' + escapeHTML(film.kind) + ' · ' + escapeHTML(film.location) + '</span>' +
      '</button>';
    }).join("");
  }

  /* ---------------- home: packages + add-ons + team ---------------- */

  function packageCard(item) {
    return '<article class="package-card tilt' + (item.popular ? " is-popular" : "") + '" data-type="' + escapeHTML(item.type) + '" data-reveal>' +
      (item.popular ? '<span class="package-badge">Most booked</span>' : '') +
      '<p class="package-type">' + escapeHTML(item.type) + ' package</p>' +
      '<h3 class="package-name">' + escapeHTML(item.name) + '</h3>' +
      '<p class="package-price">' + formatPrice(item.price) + '<small>starting · ' + escapeHTML(item.hours) + '</small></p>' +
      '<div class="package-divider"></div>' +
      '<div class="package-meta">' +
        '<span><i data-lucide="clock"></i>' + escapeHTML(item.hours) + '</span>' +
        '<span><i data-lucide="users"></i>' + escapeHTML(item.team) + '</span>' +
      '</div>' +
      '<p class="package-deliverables">' + item.deliverables.map(escapeHTML).join(" · ") + '</p>' +
      '<ul class="feature-list">' +
        item.features.map(function (feature) {
          return '<li class="feature"><i data-lucide="check"></i><span>' + escapeHTML(feature) + '</span></li>';
        }).join("") +
      '</ul>' +
      '<button type="button" class="btn ' + (item.popular ? "btn-ink" : "btn-outline") + '" data-add-package="' + escapeHTML(item.id) + '" aria-pressed="false">' +
        '<i data-lucide="plus"></i>Add to booking' +
      '</button>' +
    '</article>';
  }

  var activePackageType = "Combo";

  function renderPackages(type) {
    var grid = $("#packagesGrid");
    if (!grid) return;
    activePackageType = type;
    var items = packages.filter(function (item) { return item.type === type; });
    grid.innerHTML = items.map(packageCard).join("");
    icons();
    initTilt($("#packagesGrid"));
    syncBag(BookingBag.get());
  }

  function initPackages() {
    var tabs = $$("[data-package-tab]");
    var grid = $("#packagesGrid");
    if (!grid) return;

    tabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        tabs.forEach(function (item) {
          item.setAttribute("aria-selected", item === tab ? "true" : "false");
          item.setAttribute("tabindex", item === tab ? "0" : "-1");
        });
        grid.setAttribute("aria-labelledby", tab.id);
        renderPackages(tab.getAttribute("data-package-tab"));
      });
      tab.addEventListener("keydown", function (event) {
        if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
        event.preventDefault();
        var at = tabs.indexOf(tab);
        var next = tabs[(at + (event.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
        next.focus();
        next.click();
      });
    });

    var initial = tabs.find(function (tab) { return tab.getAttribute("aria-selected") === "true"; }) || tabs[0];
    renderPackages(initial ? initial.getAttribute("data-package-tab") : activePackageType);
  }

  function initAddons() {
    var grid = $("#addonsGrid");
    if (!grid) return;
    grid.innerHTML = addons.map(function (addon, index) {
      return '<article class="addon-card" data-addon-card="' + escapeHTML(addon.id) + '" data-reveal style="--d:' + (index * 50) + 'ms">' +
        '<div class="addon-icon"><i data-lucide="' + escapeHTML(addon.icon) + '"></i></div>' +
        '<div><h3 class="addon-name">' + escapeHTML(addon.name) + '</h3>' +
        '<p class="addon-desc mt-2">' + escapeHTML(addon.description) + '</p></div>' +
        '<div class="addon-foot">' +
          '<span class="addon-price">+' + formatPrice(addon.price) + '</span>' +
          '<button type="button" class="addon-toggle" data-add-addon="' + escapeHTML(addon.id) + '" data-addon-name="' + escapeHTML(addon.name) + '" aria-pressed="false" aria-label="Add ' + escapeHTML(addon.name) + ' to your booking bag"><i data-lucide="plus"></i><span data-addon-label>Add</span></button>' +
        '</div>' +
      '</article>';
    }).join("");
    icons();
  }

  function initTeam() {
    var grid = $("#teamGrid");
    if (!grid) return;
    grid.innerHTML = team.map(function (member, index) {
      return '<article class="team-card" data-reveal style="--d:' + (index * 70) + 'ms">' +
        '<img src="' + escapeHTML(member.photo) + '" alt="' + escapeHTML(member.name + ", " + member.role) + '" width="700" height="875" loading="lazy" onerror="this.onerror=null;this.src=\'/assets/img/fallback-avatar.svg\'">' +
        '<h3 class="team-name">' + escapeHTML(member.name) + '</h3>' +
        '<p class="team-role">' + escapeHTML(member.role) + '</p>' +
      '</article>';
    }).join("");
  }

  /* ---------------- home: compare + 3D ---------------- */

  function initCompare() {
    var compare = $("#compare");
    var range = $("#compareRange");
    if (!compare || !range) return;
    function apply() {
      compare.style.setProperty("--pos", range.value + "%");
      range.setAttribute("aria-valuetext", range.value + "% raw, " + (100 - range.value) + "% graded");
    }
    range.addEventListener("input", apply);
    apply();
  }

  function initTilt(root) {
    if (!finePointer || reduceMotion) return;
    $$(".tilt", root || document).forEach(function (card) {
      if (card.dataset.tiltReady) return;
      card.dataset.tiltReady = "true";
      var frame = null;
      card.addEventListener("pointermove", function (event) {
        if (frame) return;
        frame = window.requestAnimationFrame(function () {
          frame = null;
          var rect = card.getBoundingClientRect();
          var px = (event.clientX - rect.left) / rect.width - 0.5;
          var py = (event.clientY - rect.top) / rect.height - 0.5;
          card.style.setProperty("--ry", (px * 4.5).toFixed(2) + "deg");
          card.style.setProperty("--rx", (-py * 4.5).toFixed(2) + "deg");
          card.style.setProperty("--gx", ((px + 0.5) * 100).toFixed(1) + "%");
          card.style.setProperty("--gy", ((py + 0.5) * 100).toFixed(1) + "%");
        });
      });
      card.addEventListener("pointerleave", function () {
        card.style.setProperty("--rx", "0deg");
        card.style.setProperty("--ry", "0deg");
      });
    });
  }

  function initPrintStack() {
    var stack = $("#printStack");
    if (!stack) return;
    var hero = stack.closest(".hero");
    if (!finePointer || reduceMotion || !hero) return;

    var frame = null;
    var mx = 0;
    var my = 0;

    function apply() {
      frame = null;
      stack.style.setProperty("--mx", Math.max(-1, Math.min(1, mx * 2)).toFixed(3));
      stack.style.setProperty("--my", Math.max(-1, Math.min(1, my * 2)).toFixed(3));
    }

    hero.addEventListener("pointermove", function (event) {
      var rect = stack.getBoundingClientRect();
      mx = (event.clientX - (rect.left + rect.width / 2)) / rect.width;
      my = (event.clientY - (rect.top + rect.height / 2)) / rect.height;
      stack.classList.add("is-spread");
      if (!frame) frame = window.requestAnimationFrame(apply);
    });

    hero.addEventListener("pointerleave", function () {
      stack.classList.remove("is-spread");
      stack.style.setProperty("--mx", "0");
      stack.style.setProperty("--my", "0");
    });
  }

  /* ---------------- global chrome ---------------- */

  function buildWhatsApp() {
    var link = document.createElement("a");
    link.className = "wa-float";
    link.id = "waBubble";
    link.href = checkDateLink();
    link.target = "_blank";
    link.rel = "noopener";
    link.setAttribute("aria-label", "Chat with " + CONFIG.brandName + " on WhatsApp");
    link.innerHTML = WA_GLYPH + '<span class="wa-tip">Check your date</span>';
    document.body.appendChild(link);

    try {
      if (!localStorage.getItem(CONFIG.storageKeys.waSeen)) {
        window.setTimeout(function () {
          link.classList.add("is-nudged");
          window.setTimeout(function () { link.classList.remove("is-nudged"); }, 6000);
          try { localStorage.setItem(CONFIG.storageKeys.waSeen, "1"); } catch (error) { /* private mode */ }
        }, 4000);
      }
    } catch (error) { /* storage blocked */ }
  }

  function buildBackTop() {
    var button = document.createElement("button");
    button.type = "button";
    button.className = "back-top";
    button.id = "backTop";
    button.setAttribute("aria-label", "Back to top");
    button.innerHTML = '<i data-lucide="arrow-up"></i>';
    button.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    });
    document.body.appendChild(button);

    function onScroll() { button.classList.toggle("is-visible", window.scrollY > 700); }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  function initReveal() {
    var items = $$("[data-reveal]");
    if (!items.length) return;
    if (!("IntersectionObserver" in window) || reduceMotion) {
      items.forEach(function (item) { item.classList.add("is-in"); });
      return;
    }
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-in");
        observer.unobserve(entry.target);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.06 });
    items.forEach(function (item) { observer.observe(item); });
  }

  function initVideo() {
    var video = $("#heroVideo");
    if (!video) return;
    if (reduceMotion) {
      video.pause();
      video.removeAttribute("autoplay");
    }
    video.addEventListener("error", function () {
      var poster = video.getAttribute("poster");
      if (poster) video.style.background = "url('" + poster + "') center/cover no-repeat";
    });
  }

  function initImageFade() {
    if (reduceMotion) return;
    var seen = new WeakSet();

    function prepare(img) {
      if (!img || seen.has(img)) return;
      seen.add(img);
      if (img.complete) {
        img.classList.add("is-loaded");
        return;
      }
      img.classList.add("img-fade");
      img.addEventListener("load", function () { img.classList.add("is-loaded"); }, { once: true });
      img.addEventListener("error", function () { img.classList.add("is-loaded"); }, { once: true });
      if (img.complete) img.classList.add("is-loaded");
    }

    $$("img").forEach(prepare);

    if (!("MutationObserver" in window)) return;
    new MutationObserver(function (mutations) {
      mutations.forEach(function (mutation) {
        Array.prototype.forEach.call(mutation.addedNodes, function (node) {
          if (node.nodeType !== 1) return;
          if (node.tagName === "IMG") prepare(node);
          else $$("img", node).forEach(prepare);
        });
      });
    }).observe(document.body, { childList: true, subtree: true });
  }

  /* ---------------- init ---------------- */

  function init() {
    initHeader();
    initMobileMenu();
    buildDrawer();
    buildConfirm();
    buildFilmModal();
    buildLightbox();
    buildWhatsApp();
    buildBackTop();
    applyConfig();

    var bagBtn = $("#bagBtn");
    if (bagBtn) bagBtn.addEventListener("click", openDrawer);

    document.addEventListener("click", function (event) {
      var filmTrigger = event.target.closest("[data-film]");
      if (filmTrigger) openFilmById(filmTrigger.getAttribute("data-film"));
    });

    initBagActions();

    document.addEventListener("bag:change", function (event) {
      renderBag(event.detail);
      syncBag(event.detail);
    });

    var initial = BookingBag.get();
    renderBag(initial);
    syncBag(initial);

    initPortfolio();
    initFilms();
    initPackages();
    initAddons();
    initTeam();
    initCompare();
    initPrintStack();
    initVideo();
    initImageFade();
    initReveal();

    icons();

    window.UI = {
      toast: toast,
      openConfirm: openConfirm,
      openLightbox: openLightbox,
      openDrawer: openDrawer,
      closeDrawer: closeDrawer,
      icons: icons
    };
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
