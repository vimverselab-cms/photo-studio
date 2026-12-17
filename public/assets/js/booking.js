/* ==========================================================================
   IVORY & GRAIN — BOOKING
   Summary, multi-day event rows, validation, saved client details and the
   WhatsApp request. The bag is the source of truth for package and add-ons.
   ========================================================================== */

(function () {
  "use strict";

  var form, daysList, addDayButton, summaryItems, summaryTotals, summaryCount,
      advanceBox, advanceAmount, advanceNote, errorBox, sendButton, stickySend,
      stickyBar, stickyTotal, successPanel, savedBanner, savedText, clearSaved,
      clearSavedSuccess, reopenLink, successRef, successReceipt, successHistory;
  var daySequence = 0;
  var sending = false;
  var lastWaUrl = "";
  var lastMessage = "";
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function $(selector) { return document.querySelector(selector); }
  function $$(selector, root) { return Array.prototype.slice.call((root || document).querySelectorAll(selector)); }
  function icons() { if (window.lucide) window.lucide.createIcons(); }
  function pad(number) { return number < 10 ? "0" + number : String(number); }

  function todayISO() {
    var now = new Date();
    return now.getFullYear() + "-" + pad(now.getMonth() + 1) + "-" + pad(now.getDate());
  }

  function start() {
    form = $("#bookingForm");
    if (!form) return;

    daysList = $("#daysList");
    addDayButton = $("#addDay");
    summaryItems = $("#summaryItems");
    summaryTotals = $("#summaryTotals");
    summaryCount = $("#summaryCount");
    advanceBox = $("#advanceBox");
    advanceAmount = $("#advanceAmount");
    advanceNote = $("#advanceNote");
    errorBox = $("#formError");
    sendButton = $("#sendBtn");
    stickySend = $("#stickySend");
    stickyBar = $("#bookingSticky");
    stickyTotal = $("#stickyTotal");
    successPanel = $("#successPanel");
    savedBanner = $("#savedBanner");
    savedText = $("#savedText");
    clearSaved = $("#clearSaved");
    clearSavedSuccess = $("#clearSavedSuccess");
    reopenLink = $("#reopenWa");
    successRef = $("#successRef");
    successReceipt = $("#successReceipt");
    successHistory = $("#successHistory");

    addDayRow({ type: "Wedding" });
    bindDays();
    bindFields();
    bindSummary();
    restoreClient();

    var initial = BookingBag.get();
    renderSummary(initial);

    document.addEventListener("bag:change", function (event) {
      renderSummary(event.detail);
    });

    form.addEventListener("submit", onSubmit);
    if (clearSaved) clearSaved.addEventListener("click", clearClientAndFields);
    if (clearSavedSuccess) clearSavedSuccess.addEventListener("click", clearClientOnly);

    icons();
  }

  /* ---------------- days ---------------- */

  var DAY_TYPES = ["Holud", "Wedding", "Reception", "Nikah", "Engagement", "Birthday", "Corporate", "Other"];

  function addDayRow(data) {
    var options = data || {};
    daySequence += 1;
    var id = daySequence;
    var row = document.createElement("div");
    row.className = "day-row";
    row.innerHTML =
      '<div class="field">' +
        '<label class="day-label" for="dayType' + id + '">Event</label>' +
        '<select class="field-input day-type" id="dayType' + id + '">' +
          DAY_TYPES.map(function (type) {
            return '<option value="' + type + '"' + ((options.type || "Wedding") === type ? " selected" : "") + ">" + type + "</option>";
          }).join("") +
        "</select>" +
      "</div>" +
      '<div class="field">' +
        '<label class="day-label" for="dayDate' + id + '">Date</label>' +
        '<input class="field-input day-date" id="dayDate' + id + '" type="date" min="' + todayISO() + '" value="' + (options.date || "") + '">' +
      "</div>" +
      '<div class="field">' +
        '<label class="day-label" for="dayVenue' + id + '">Venue &amp; area</label>' +
        '<input class="field-input day-venue" id="dayVenue' + id + '" type="text" placeholder="e.g. Lakeshore, Gulshan" value="' + (options.venue || "") + '">' +
      "</div>" +
      '<button type="button" class="remove-day" aria-label="Remove this event day">' +
        '<i data-lucide="x"></i>' +
      "</button>";
    daysList.appendChild(row);
    updateRemoveButtons();
    icons();
  }

  function updateRemoveButtons() {
    var rows = $$(".day-row", daysList);
    $$(".remove-day", daysList).forEach(function (button) {
      button.disabled = rows.length === 1;
    });
  }

  function bindDays() {
    addDayButton.addEventListener("click", function () {
      addDayRow({ type: "Reception" });
      var rows = $$(".day-row", daysList);
      var last = rows[rows.length - 1];
      if (last) last.querySelector(".day-date").focus();
    });

    daysList.addEventListener("click", function (event) {
      var button = event.target.closest(".remove-day");
      if (!button) return;
      var rows = $$(".day-row", daysList);
      if (rows.length === 1) return;
      var row = button.closest(".day-row");
      row.remove();
      updateRemoveButtons();
      hideError($("#daysError"));
    });

    daysList.addEventListener("input", function (event) {
      if (event.target.matches(".day-date, .day-venue")) {
        event.target.removeAttribute("aria-invalid");
        hideError($("#daysError"));
      }
    });
  }

  /* ---------------- field errors ---------------- */

  function showError(input, errorEl, message) {
    if (input) input.setAttribute("aria-invalid", "true");
    if (errorEl) {
      if (message) errorEl.textContent = message;
      errorEl.classList.add("is-shown");
    }
  }

  function hideError(errorEl) {
    if (errorEl) errorEl.classList.remove("is-shown");
  }

  function clearError(input, errorEl) {
    if (input) input.removeAttribute("aria-invalid");
    hideError(errorEl);
  }

  function bindFields() {
    var pairs = [
      [ $("#clientName"), $("#nameError") ],
      [ $("#clientPhone"), $("#phoneError") ],
      [ $("#clientEmail"), $("#emailError") ],
      [ $("#clientCity"), $("#cityError") ],
      [ $("#agree"), $("#agreeError") ]
    ];
    pairs.forEach(function (pair) {
      if (!pair[0]) return;
      var eventName = pair[0].type === "checkbox" || pair[0].tagName === "SELECT" ? "change" : "input";
      pair[0].addEventListener(eventName, function () { clearError(pair[0], pair[1]); });
    });

    var guest = $("#guestCount");
    if (guest) guest.addEventListener("input", hideFormError);
  }

  function hideFormError() {
    if (errorBox) {
      errorBox.hidden = true;
      errorBox.textContent = "";
    }
  }

  function showFormError(message, focusTarget) {
    if (!errorBox) return;
    errorBox.textContent = message;
    errorBox.hidden = false;
    errorBox.focus({ preventScroll: true });
    errorBox.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
    if (focusTarget && typeof focusTarget.focus === "function") {
      window.setTimeout(function () { focusTarget.focus(); }, 60);
    }
  }

  /* ---------------- summary ---------------- */

  function renderSummary(data) {
    if (!summaryItems) return;

    var empty = !data.package && !data.addons.length;

    if (empty) {
      summaryItems.innerHTML =
        '<div class="summary-empty">' +
          '<p>Your bag is empty. Choose a package and any add-ons, then come back to this page.</p>' +
          '<a class="btn btn-outline" href="/#packages">Choose a package <i data-lucide="arrow-right"></i></a>' +
        "</div>";
      summaryTotals.innerHTML = "";
      summaryCount.textContent = "0 items";
      advanceBox.hidden = true;
      stickyTotal.textContent = "Choose a package";
      setSendingEnabled(false);
      icons();
      return;
    }

    advanceBox.hidden = false;

    var html = "";
    if (data.package) {
      html +=
        '<div class="summary-item">' +
          '<div class="summary-item-icon" aria-hidden="true"><i data-lucide="camera"></i></div>' +
          '<div class="summary-item-body">' +
            '<p class="summary-item-kind">Package</p>' +
            '<p class="summary-item-name">' + escapeHTML(data.package.name) + "</p>" +
            '<p class="summary-item-meta">' + escapeHTML(data.package.type) + " · " + escapeHTML(data.package.hours) + " · " + escapeHTML(data.package.team) + "</p>" +
            '<p class="summary-item-price">' + formatPrice(data.package.price) + "</p>" +
          "</div>" +
          '<button type="button" class="summary-remove" data-remove-kind="package" aria-label="Remove ' + escapeHTML(data.package.name) + '"><i data-lucide="x"></i></button>' +
        "</div>";
    }

    data.addons.forEach(function (addon) {
      html +=
        '<div class="summary-item">' +
          '<div class="summary-item-icon" aria-hidden="true"><i data-lucide="' + escapeHTML(addon.icon) + '"></i></div>' +
          '<div class="summary-item-body">' +
            '<p class="summary-item-kind">Add-on</p>' +
            '<p class="summary-item-name">' + escapeHTML(addon.name) + "</p>" +
            '<p class="summary-item-price">' + formatPrice(addon.price) + "</p>" +
          "</div>" +
          '<button type="button" class="summary-remove" data-remove-kind="addon" data-addon-id="' + escapeHTML(addon.id) + '" aria-label="Remove ' + escapeHTML(addon.name) + '"><i data-lucide="x"></i></button>' +
        "</div>";
    });

    summaryItems.innerHTML = html;
    summaryCount.textContent = data.count + (data.count === 1 ? " item" : " items");

    if (!data.package) {
      summaryItems.insertAdjacentHTML("beforeend", '<p class="send-note text-left">Add a package to complete this booking — add-ons alone cannot be sent.</p>');
    }

    summaryTotals.innerHTML =
      '<div class="summary-line"><span>Subtotal</span><strong>' + formatPrice(data.subtotal) + "</strong></div>" +
      '<div class="summary-line grand"><span>Total</span><span>' + formatPrice(data.subtotal) + "</span></div>";

    var balance = data.subtotal - data.advance;
    advanceAmount.textContent = formatPrice(data.advance);
    advanceNote.textContent = CONFIG.advancePercent + "% now (" + formatPrice(data.advance) + "), " + formatPrice(balance) + " on the shoot day.";

    stickyTotal.textContent = formatPrice(data.subtotal);
    setSendingEnabled(!!data.package);
    icons();
  }

  function setSendingEnabled(enabled) {
    var buttons = [sendButton, stickySend].filter(Boolean);
    buttons.forEach(function (button) {
      button.disabled = !enabled;
      button.setAttribute("aria-disabled", enabled ? "false" : "true");
      button.title = enabled ? "" : "Choose a package first";
    });
    if (stickyBar) stickyBar.classList.toggle("is-disabled", !enabled);
  }

  function bindSummary() {
    if (!summaryItems) return;
    summaryItems.addEventListener("click", function (event) {
      var button = event.target.closest("[data-remove-kind]");
      if (!button) return;
      var kind = button.getAttribute("data-remove-kind");
      if (kind === "package") {
        BookingBag.removePackage();
        if (window.UI) window.UI.toast("Package removed", "Add-ons for your event are still in the bag.", "trash-2");
      } else {
        BookingBag.removeAddon(button.getAttribute("data-addon-id"));
        if (window.UI) window.UI.toast("Add-on removed", "Your total has been updated.", "trash-2");
      }
    });
  }

  /* ---------------- saved client ---------------- */

  function readClient() {
    try {
      var raw = localStorage.getItem(CONFIG.storageKeys.client);
      return raw ? JSON.parse(raw) : null;
    } catch (error) {
      return null;
    }
  }

  function writeClient(client) {
    try {
      localStorage.setItem(CONFIG.storageKeys.client, JSON.stringify(client));
    } catch (error) { /* storage blocked */ }
  }

  function readHistory() {
    try {
      var raw = localStorage.getItem(CONFIG.storageKeys.history);
      var list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch (error) {
      return [];
    }
  }

  function saveHistory(record) {
    try {
      var list = readHistory();
      list.unshift(record);
      localStorage.setItem(CONFIG.storageKeys.history, JSON.stringify(list.slice(0, 20)));
    } catch (error) { /* storage blocked */ }
  }

  function renderHistory() {
    if (!successHistory) return;
    var list = readHistory().slice(0, 5);
    if (!list.length) {
      successHistory.innerHTML = '<p class="text-[11px] text-[var(--muted)]">No requests saved in this browser yet.</p>';
      return;
    }
    successHistory.innerHTML = list.map(function (item) {
      var when = "";
      if (item.at) {
        var date = new Date(item.at);
        if (!isNaN(date.getTime())) when = formatRequestTime(date);
      }
      return '<div class="history-item">' +
        '<span><strong>' + escapeHTML(item.ref || "") + "</strong> · " + escapeHTML(item.package || "Booking request") + "</span>" +
        "<span>" + escapeHTML(formatPrice(item.total || 0)) + (when ? " · " + escapeHTML(when) : "") + "</span>" +
      "</div>";
    }).join("");
  }

  function restoreClient() {
    var client = readClient();
    if (!client) return;
    if (client.name) $("#clientName").value = client.name;
    if (client.phone) $("#clientPhone").value = client.phone;
    if (client.email) $("#clientEmail").value = client.email;
    if (client.city) $("#clientCity").value = client.city;
    if (client.eventType) $("#eventType").value = client.eventType;
    if (client.heard) $("#heardFrom").value = client.heard;
    if (savedBanner && (client.name || client.phone)) {
      savedBanner.hidden = false;
      if (savedText) {
        var firstName = String(client.name || "").split(" ")[0];
        savedText.textContent = firstName
          ? "Welcome back, " + firstName + " — your details were filled from this device."
          : "Your details were filled from this device.";
      }
    }
  }

  function clearClientAndFields() {
    try { localStorage.removeItem(CONFIG.storageKeys.client); } catch (error) { /* storage blocked */ }
    ["clientName", "clientPhone", "clientEmail", "heardFrom"].forEach(function (id) {
      var input = document.getElementById(id);
      if (input) input.value = "";
    });
    var city = $("#clientCity");
    if (city) city.value = "Dhaka";
    var eventType = $("#eventType");
    if (eventType) eventType.value = "Wedding";
    if (savedBanner) savedBanner.hidden = true;
    if (window.UI) window.UI.toast("Saved details cleared", "Nothing about you is stored on this device now.", "check");
  }

  function clearClientOnly() {
    try { localStorage.removeItem(CONFIG.storageKeys.client); } catch (error) { /* storage blocked */ }
    if (window.UI) window.UI.toast("Saved details cleared", "Your request is still ready in WhatsApp.", "check");
  }

  /* ---------------- validation ---------------- */

  function collectDays() {
    return $$(".day-row", daysList).map(function (row) {
      return {
        type: row.querySelector(".day-type").value,
        date: row.querySelector(".day-date").value,
        venue: row.querySelector(".day-venue").value.trim(),
        dateInput: row.querySelector(".day-date"),
        venueInput: row.querySelector(".day-venue")
      };
    });
  }

  function validate() {
    hideFormError();
    var valid = true;
    var firstInvalid = null;
    var messages = [];

    var name = $("#clientName");
    var nameError = $("#nameError");
    if (!name.value.trim() || name.value.trim().length < 2) {
      showError(name, nameError, "Please enter your full name.");
      valid = false;
      firstInvalid = firstInvalid || name;
      messages.push("your name");
    } else {
      clearError(name, nameError);
    }

    var phone = $("#clientPhone");
    var phoneError = $("#phoneError");
    var digits = phone.value.replace(/\D/g, "");
    if (!/^01[3-9]\d{8}$/.test(digits)) {
      showError(phone, phoneError, "Enter a valid Bangladeshi mobile number, for example 01712 345678.");
      valid = false;
      firstInvalid = firstInvalid || phone;
      messages.push("a valid phone number");
    } else {
      clearError(phone, phoneError);
    }

    var email = $("#clientEmail");
    var emailError = $("#emailError");
    if (email.value.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value.trim())) {
      showError(email, emailError, "That email does not look right.");
      valid = false;
      firstInvalid = firstInvalid || email;
      messages.push("a valid email");
    } else {
      clearError(email, emailError);
    }

    var city = $("#clientCity");
    if (!city.value) {
      showError(city, $("#cityError"), "Choose the city where the event is happening.");
      valid = false;
      firstInvalid = firstInvalid || city;
      messages.push("a city");
    } else {
      clearError(city, $("#cityError"));
    }

    if (!$("#eventType").value) {
      valid = false;
      messages.push("the main event");
    }

    var guests = $("#guestCount");
    if (guests.value && (Number(guests.value) < 1 || Number(guests.value) > 5000)) {
      showError(guests, null, "");
      valid = false;
      firstInvalid = firstInvalid || guests;
      messages.push("a guest count under 5,000");
    } else {
      guests.removeAttribute("aria-invalid");
    }

    var days = collectDays();
    var daysOk = days.length > 0;
    var today = todayISO();
    days.forEach(function (day) {
      day.dateInput.removeAttribute("aria-invalid");
      day.venueInput.removeAttribute("aria-invalid");
      if (!day.date || !day.venue) {
        daysOk = false;
        if (!day.date) day.dateInput.setAttribute("aria-invalid", "true");
        if (!day.venue) day.venueInput.setAttribute("aria-invalid", "true");
        firstInvalid = firstInvalid || (day.date ? day.venueInput : day.dateInput);
      } else if (day.date < today) {
        daysOk = false;
        day.dateInput.setAttribute("aria-invalid", "true");
        firstInvalid = firstInvalid || day.dateInput;
      }
    });

    if (!daysOk) {
      showError(null, $("#daysError"), "Add a date and venue for every event day. Dates cannot be in the past.");
      valid = false;
      messages.push("at least one event date and venue");
    } else {
      hideError($("#daysError"));
    }

    var agree = $("#agree");
    var agreeError = $("#agreeError");
    if (!agree.checked) {
      showError(agree, agreeError, "Please confirm that you have read the booking policy.");
      valid = false;
      firstInvalid = firstInvalid || agree;
      messages.push("the policy confirmation");
    } else {
      clearError(agree, agreeError);
    }

    if (!valid) {
      var summaryText = "Please check " + messages.slice(0, 3).join(", ") + (messages.length > 3 ? " and the other marked fields." : ".");
      showFormError(summaryText, firstInvalid);
    }

    return valid;
  }

  /* ---------------- message + submit ---------------- */

  function buildRef() {
    var now = new Date();
    var prefix = CONFIG.refPrefix || "PS";
    var suffix = Math.random().toString(36).slice(2, 6).toUpperCase().replace(/[^A-Z0-9]/g, "");
    while (suffix.length < 4) suffix += "0123456789ABCDEFGHJKLMNPQRSTUVWXYZ".charAt(Math.floor(Math.random() * 34));
    return prefix + "-" + String(now.getFullYear()).slice(-2) + pad(now.getMonth() + 1) + pad(now.getDate()) + "-" + suffix.slice(0, 4);
  }

  function dayPlace(venue, city) {
    var place = String(venue || "").trim();
    var town = String(city || "").trim();
    if (!town) return place;
    return place.toLowerCase().indexOf(town.toLowerCase()) > -1 ? place : place + ", " + town;
  }

  function buildMessage(client, days, data, ref) {
    var lines = [];
    lines.push("📸 NEW BOOKING REQUEST");
    lines.push("");
    lines.push("🧾 Ref: " + ref);
    lines.push("");
    lines.push("👤 Name: " + client.name);
    lines.push("📞 Phone: " + client.phone);
    if (client.email) lines.push("✉️ Email: " + client.email);
    lines.push("💍 Event: " + client.eventType);
    lines.push("📅 Days:");
    days.forEach(function (day) {
      lines.push("   • " + day.type + " — " + formatDate(day.date) + " — " + dayPlace(day.venue, client.city));
    });
    if (client.guests) lines.push("👥 Guests: ~" + client.guests);
    lines.push("");
    lines.push("📦 Package: " + data.package.name + " [ID: " + data.package.id + "] = " + formatPrice(data.package.price));
    lines.push("➕ Add-ons: " + (data.addons.length
      ? data.addons.map(function (addon) { return addon.name + " (" + formatPrice(addon.price) + ")"; }).join(", ")
      : "None"));
    lines.push("");
    lines.push("Total: " + formatPrice(data.subtotal));
    lines.push("Advance (" + CONFIG.advancePercent + "%): " + formatPrice(data.advance));
    lines.push("");
    if (client.notes) {
      var notes = client.notes.length > 240 ? client.notes.slice(0, 237) + "…" : client.notes;
      lines.push("📝 Notes: " + notes);
    }
    lines.push("Request time: " + formatRequestTime(new Date()));

    var message = lines.join("\n");
    if (message.length > 1800) message = message.slice(0, 1795) + "\n…";
    return message;
  }

  function onSubmit(event) {
    event.preventDefault();
    if (sending) return;

    var data = BookingBag.get();
    if (!data.package) {
      showFormError("Choose a package before sending your request. Open the packages section and add one to your bag.");
      return;
    }

    if (!validate()) return;

    var days = collectDays();
    var client = {
      name: $("#clientName").value.trim(),
      phone: $("#clientPhone").value.trim(),
      email: $("#clientEmail").value.trim(),
      city: $("#clientCity").value,
      eventType: $("#eventType").value,
      heard: $("#heardFrom").value,
      guests: $("#guestCount").value.trim(),
      notes: $("#notes").value.trim()
    };

    var ref = buildRef();
    var message = buildMessage(client, days, data, ref);
    var url = waLink(message);

    lastMessage = message;
    lastWaUrl = url;

    writeClient({
      name: client.name,
      phone: client.phone,
      email: client.email,
      city: client.city,
      eventType: client.eventType,
      heard: client.heard
    });

    if (savedBanner && (client.name || client.phone)) {
      savedBanner.hidden = false;
      if (savedText) savedText.textContent = "Welcome back, " + client.name.split(" ")[0] + " — your details were filled from this device.";
    }

    saveHistory({
      ref: ref,
      at: new Date().toISOString(),
      name: client.name,
      event: client.eventType,
      city: client.city,
      dates: days.map(function (day) { return day.date; }),
      package: data.package ? data.package.name : "",
      total: data.subtotal,
      advance: data.advance
    });

    sending = true;
    var original = sendButton.innerHTML;
    sendButton.disabled = true;
    stickySend.disabled = true;
    sendButton.innerHTML = '<i data-lucide="loader-2"></i><span>Opening WhatsApp…</span>';
    icons();

    window.open(url, "_blank", "noopener");

    window.setTimeout(function () {
      showSuccess(ref, client, days, data);
      sendButton.innerHTML = original;
      sending = false;
      BookingBag.clear();
    }, 650);
  }

  function showSuccess(ref, client, days, data) {
    document.body.classList.remove("has-sticky-bar");
    var grid = $("#bookingGrid");
    if (grid) grid.hidden = true;
    if (stickyBar) stickyBar.hidden = true;
    if (successPanel) {
      successPanel.hidden = false;
      successPanel.focus({ preventScroll: true });
      successPanel.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    }

    if (successRef) successRef.textContent = ref;
    if (reopenLink) {
      reopenLink.href = lastWaUrl;
      reopenLink.setAttribute("target", "_blank");
      reopenLink.setAttribute("rel", "noopener");
    }

    if (successReceipt) {
      successReceipt.innerHTML =
        receiptRow("Name", client.name) +
        receiptRow("Event", client.eventType + " · " + client.city) +
        receiptRow("Dates", days.map(function (day) { return formatDate(day.date); }).join(", ")) +
        receiptRow("Package", data.package.name + " · " + formatPrice(data.package.price)) +
        receiptRow("Add-ons", data.addons.length ? String(data.addons.length) + " selected" : "None") +
        receiptRow("Total", formatPrice(data.subtotal)) +
        receiptRow("Advance", formatPrice(data.advance) + " (" + CONFIG.advancePercent + "%)");
    }

    renderHistory();
    icons();
  }

  function receiptRow(label, value) {
    return '<div class="receipt-row"><span>' + escapeHTML(label) + "</span><strong>" + escapeHTML(value) + "</strong></div>";
  }

  function init() {
    start();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
