/* ==========================================================================
   IVORY & GRAIN — BOOKING BAG
   One package per event, plus any number of add-ons. Persisted in localStorage
   under CONFIG.storageKeys.booking. Emits a "bag:change" event on every change.
   ========================================================================== */

const BookingBag = (function () {
  const KEY = CONFIG.storageKeys.booking;
  const listeners = [];

  function blank() {
    return { packageId: null, addonIds: [] };
  }

  function clean(raw) {
    const next = blank();
    if (!raw || typeof raw !== "object") return next;

    if (typeof raw.packageId === "string" && typeof packages !== "undefined") {
      next.packageId = packages.some(function (item) { return item.id === raw.packageId; })
        ? raw.packageId
        : null;
    }

    if (Array.isArray(raw.addonIds) && typeof addons !== "undefined") {
      next.addonIds = raw.addonIds.filter(function (id, index, all) {
        return typeof id === "string" && all.indexOf(id) === index && addons.some(function (a) { return a.id === id; });
      });
    }
    return next;
  }

  function read() {
    try {
      return clean(JSON.parse(localStorage.getItem(KEY)));
    } catch (error) {
      return blank();
    }
  }

  let state = read();

  function notify() {
    const detail = snapshot();
    document.dispatchEvent(new CustomEvent("bag:change", { detail: detail }));
    listeners.forEach(function (fn) { try { fn(detail); } catch (error) { /* listener error */ } });
  }

  function persist() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch (error) {
      /* storage unavailable — keep working in memory */
    }
    notify();
  }

  function getPackage() {
    if (!state.packageId || typeof packages === "undefined") return null;
    return packages.find(function (item) { return item.id === state.packageId; }) || null;
  }

  function getAddons() {
    if (typeof addons === "undefined") return [];
    return state.addonIds
      .map(function (id) { return addons.find(function (item) { return item.id === id; }); })
      .filter(Boolean);
  }

  function snapshot() {
    const selectedPackage = getPackage();
    const selectedAddons = getAddons();
    const subtotal = (selectedPackage ? selectedPackage.price : 0) +
      selectedAddons.reduce(function (sum, item) { return sum + item.price; }, 0);

    return {
      packageId: state.packageId,
      package: selectedPackage,
      addons: selectedAddons,
      addonIds: state.addonIds.slice(),
      count: (selectedPackage ? 1 : 0) + selectedAddons.length,
      subtotal: subtotal,
      advance: Math.round(subtotal * CONFIG.advancePercent / 100)
    };
  }

  function setPackage(id) {
    const exists = typeof packages !== "undefined" && packages.some(function (item) { return item.id === id; });
    if (!exists) return snapshot();
    const previous = state.packageId;
    state.packageId = previous === id ? null : id;
    persist();
    return { replacedFrom: previous !== id ? previous : null, current: snapshot() };
  }

  function replacePackage(id) {
    const exists = typeof packages !== "undefined" && packages.some(function (item) { return item.id === id; });
    if (!exists) return snapshot();
    state.packageId = id;
    persist();
    return snapshot();
  }

  function removePackage() {
    state.packageId = null;
    persist();
  }

  function hasAddon(id) {
    return state.addonIds.indexOf(id) !== -1;
  }

  function addAddon(id) {
    const exists = typeof addons !== "undefined" && addons.some(function (item) { return item.id === id; });
    if (!exists || hasAddon(id)) return false;
    state.addonIds.push(id);
    persist();
    return true;
  }

  function removeAddon(id) {
    const before = state.addonIds.length;
    state.addonIds = state.addonIds.filter(function (item) { return item !== id; });
    if (state.addonIds.length !== before) persist();
  }

  function toggleAddon(id) {
    if (hasAddon(id)) {
      removeAddon(id);
      return false;
    }
    return addAddon(id);
  }

  function removeItem(kind, id) {
    if (kind === "package") removePackage();
    else removeAddon(id);
  }

  function clear() {
    state = blank();
    persist();
  }

  function subscribe(fn) {
    listeners.push(fn);
    return function () {
      const at = listeners.indexOf(fn);
      if (at > -1) listeners.splice(at, 1);
    };
  }

  window.addEventListener("storage", function (event) {
    if (event.key !== KEY) return;
    state = read();
    notify();
  });

  return {
    get: snapshot,
    setPackage: setPackage,
    replacePackage: replacePackage,
    removePackage: removePackage,
    addAddon: addAddon,
    removeAddon: removeAddon,
    toggleAddon: toggleAddon,
    hasAddon: hasAddon,
    removeItem: removeItem,
    clear: clear,
    subscribe: subscribe
  };
})();
