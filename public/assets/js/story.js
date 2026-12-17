/* ==========================================================================
   IVORY & GRAIN — STORY PAGE
   Reads ?id=..., renders the cover, editorial album, films, next/previous
   stories and a designed not-found state.
   ========================================================================== */

(function () {
  "use strict";

  var params = new URLSearchParams(window.location.search);
  var requested = params.get("id");
  var story = null;

  if (typeof stories === "undefined" || !stories.length) {
    showMissing();
    return;
  }

  if (!requested) {
    story = stories[0];
  } else {
    story = stories.filter(function (item) { return item.id === requested; })[0] || null;
  }

  if (!story) {
    showMissing();
    return;
  }

  render(story);

  /* ---------------------------------------------------------------- helpers */

  function $(selector) { return document.querySelector(selector); }

  function sized(url, width, height) {
    var base = String(url || "").split("?")[0];
    if (!base) return "";
    return base + "?auto=compress&cs=tinysrgb&w=" + width + (height ? "&h=" + height + "&fit=crop" : "");
  }

  function icons() {
    if (window.lucide && typeof window.lucide.createIcons === "function") window.lucide.createIcons();
  }

  function names(couple) {
    var parts = String(couple).split(/\s*&\s*/);
    if (parts.length === 2) {
      return escapeHTML(parts[0]) + ' <em>&amp;</em> ' + escapeHTML(parts[1]);
    }
    return escapeHTML(couple);
  }

  function setMeta(selector, value, attribute) {
    var el = $(selector);
    if (!el) return;
    el.setAttribute(attribute || "content", value);
  }

  function updateHead() {
    document.title = story.couple + " — " + story.type + " | " + CONFIG.brandName;
    var description = story.description + " Photographed by " + CONFIG.brandName + " in " + story.location + ".";
    setMeta('meta[name="description"]', description);
    setMeta('meta[property="og:title"]', story.couple + " — " + story.type + " | " + CONFIG.brandName);
    setMeta('meta[property="og:description"]', description);
    setMeta('meta[property="og:image"]', sized(story.cover, 1200, 630));
    setMeta('meta[name="twitter:title"]', story.couple + " — " + story.type);
    setMeta('meta[name="twitter:image"]', sized(story.cover, 1200, 630));

    var schema = document.getElementById("storySchema");
    if (schema) schema.remove();
    var script = document.createElement("script");
    script.type = "application/ld+json";
    script.id = "storySchema";
    script.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "ImageGallery",
      "name": story.couple + " — " + story.type,
      "description": story.description,
      "datePublished": story.date,
      "locationCreated": { "@type": "Place", "name": story.location },
      "image": story.images.slice(0, 8).map(function (src) { return sized(src, 1200); }),
      "author": { "@type": "Organization", "name": CONFIG.brandName }
    });
    document.head.appendChild(script);
  }

  /* ---------------------------------------------------------------- render */

  function render(item) {
    updateHead();

    var cover = $("#storyCover");
    cover.src = sized(item.cover, 1800, 1100);
    cover.alt = item.couple + " — " + item.type + " in " + item.location;
    cover.onerror = function () {
      this.onerror = null;
      this.src = "/assets/img/fallback-landscape.svg";
    };

    var kicker = $("#storyKicker");
    kicker.innerHTML = [
      "<span>" + escapeHTML(item.type) + "</span>",
      "<span>" + escapeHTML(item.location) + "</span>",
      "<span>" + escapeHTML(formatDate(item.date)) + "</span>",
      "<span>" + item.images.length + " photographs</span>"
    ].join("");

    $("#storyTitle").innerHTML = names(item.couple);
    $("#storyLede").textContent = item.description;
    $("#storyIntro").textContent = "The album below is the edit we delivered to the family — " +
      item.images.length + " frames from " + item.location + ", sequenced the way the day unfolded. " +
      "Nothing is staged twice; if a moment is repeated here, it is because it genuinely happened twice.";

    renderMeta(item);
    renderEditorial(item);
    renderFilms(item);
    renderNavigation(item);
    renderRelated(item);

    var cta = $('[data-wa="story"]');
    if (cta) {
      cta.setAttribute("data-story-name", item.couple);
      cta.setAttribute(
        "href",
        waLink("Hi " + CONFIG.brandName + ", I loved the " + item.couple + " story on your site. Can you share a similar package?")
      );
      cta.setAttribute("target", "_blank");
      cta.setAttribute("rel", "noopener");
    }

    var stickyTitle = $("#stickyTitle");
    if (stickyTitle) stickyTitle.textContent = item.couple + " · " + item.type;
    var stickyLabel = $("#stickyLabel");
    if (stickyLabel) stickyLabel.textContent = item.location;

    var filmTitle = $("#storyFilmsTitle");
    if (filmTitle) filmTitle.textContent = "Motion";

    var hero = document.querySelector(".story-hero");
    if (hero) hero.hidden = false;
    var content = $("#storyContent");
    if (content) content.hidden = false;
    var meta = $("#storyMeta");
    if (meta) meta.hidden = false;
    var missing = $("#storyMissing");
    if (missing) missing.hidden = true;
    var sticky = $("#storySticky");
    if (sticky) sticky.setAttribute("aria-hidden", "false");

    icons();
  }

  function renderMeta(item) {
    var box = $("#storyMeta");
    if (!box) return;
    var cells = [
      ["Event", item.type],
      ["Location", item.location],
      ["Date", formatDate(item.date)],
      ["Coverage", item.images.length + " photographs" + (item.films && item.films.length ? " + film" : "")]
    ];
    box.innerHTML = cells.map(function (cell) {
      return '<div class="story-meta-cell">' +
        '<p class="story-meta-label">' + escapeHTML(cell[0]) + '</p>' +
        '<p class="story-meta-value">' + escapeHTML(cell[1]) + '</p>' +
      '</div>';
    }).join("");
  }

  function renderEditorial(item) {
    var grid = $("#storyEditorial");
    if (!grid) return;

    var captions = item.captions || [];
    var images = item.images || [];
    var rows = [];
    var at = 0;

    /* Full-width opening, then alternating two-up / three-up rows. */
    if (images.length) {
      rows.push({ style: "full", items: [0] });
      at = 1;
      var pattern = ["two", "three", "full", "two", "three"];
      var step = 0;
      while (at < images.length) {
        var remaining = images.length - at;
        var style = pattern[step % pattern.length];
        if (remaining < 3) style = remaining === 2 ? "two" : "full";
        var size = style === "three" ? 3 : (style === "two" ? 2 : 1);
        var group = [];
        for (var i = 0; i < size && at < images.length; i += 1) {
          group.push(at);
          at += 1;
        }
        rows.push({ style: style, items: group });
        step += 1;
      }
    }

    var dimensions = {
      full: [1600, 900],
      two: [1000, 1250],
      three: [1000, 1333]
    };

    grid.innerHTML = rows.map(function (row) {
      var dims = dimensions[row.style];
      var figures = row.items.map(function (index) {
        var caption = captions[index] || (item.couple + " · " + item.location);
        return '<figure class="story-figure">' +
          '<button type="button" class="story-open" data-story-index="' + index + '" aria-label="Open photograph ' + (index + 1) + ' of ' + images.length + ': ' + escapeHTML(caption) + '">' +
            '<img src="' + escapeHTML(sized(images[index], dims[0], dims[1])) + '" alt="' + escapeHTML(caption) + '" width="' + dims[0] + '" height="' + dims[1] + '" loading="lazy" onerror="this.onerror=null;this.src=\'/assets/img/fallback-portrait.svg\'">' +
          '</button>' +
          '<figcaption>' + escapeHTML(caption) + '</figcaption>' +
        '</figure>';
      }).join("");
      return '<div class="story-row-' + row.style + '">' + figures + '</div>';
    }).join("");

    var lightboxItems = images.map(function (src, index) {
      return { src: sized(src, 1800), alt: captions[index] || (item.couple + " · " + item.location) };
    });

    grid.addEventListener("click", function (event) {
      var trigger = event.target.closest("[data-story-index]");
      if (!trigger) return;
      event.preventDefault();
      if (window.UI && window.UI.openLightbox) {
        window.UI.openLightbox(lightboxItems, Number(trigger.getAttribute("data-story-index")), item.couple + " — " + item.type);
      }
    });
  }

  function renderFilms(item) {
    var wrap = $("#storyFilmsWrap");
    var grid = $("#storyFilms");
    if (!wrap || !grid) return;

    var list = item.films || [];
    if (!list.length) {
      wrap.hidden = true;
      return;
    }

    wrap.hidden = false;
    grid.classList.toggle("is-single", list.length === 1);
    grid.innerHTML = list.map(function (film) {
      return '<article class="story-video-card">' +
        '<button type="button" class="film-card" data-film="' + escapeHTML(film.id) + '" aria-label="Play ' + escapeHTML(film.title) + ', ' + escapeHTML(film.kind) + '">' +
          '<span class="film-poster">' +
            '<img src="' + escapeHTML(film.poster) + '" alt="' + escapeHTML(film.title + ", " + film.kind) + '" width="1280" height="720" loading="lazy" onerror="this.onerror=null;this.src=\'/assets/img/fallback-film.svg\'">' +
            '<span class="play-btn"><i data-lucide="play"></i></span>' +
            '<span class="film-duration">' + escapeHTML(film.duration) + '</span>' +
          '</span>' +
          '<span class="film-title">' + escapeHTML(film.title) + '</span>' +
          '<span class="film-meta">' + escapeHTML(film.kind) + ' · ' + escapeHTML(film.location) + '</span>' +
        '</button>' +
      '</article>';
    }).join("");
  }

  function renderNavigation(item) {
    var nav = $("#storyNav");
    if (!nav) return;

    var index = stories.indexOf(item);
    var previous = stories[(index - 1 + stories.length) % stories.length];
    var next = stories[(index + 1) % stories.length];

    nav.innerHTML =
      '<a href="/story?id=' + encodeURIComponent(previous.id) + '">' +
        '<span class="dir">Previous story</span>' +
        '<span class="name"><i data-lucide="arrow-left"></i>' + escapeHTML(previous.couple) + '</span>' +
      '</a>' +
      '<a href="/story?id=' + encodeURIComponent(next.id) + '">' +
        '<span class="dir">Next story</span>' +
        '<span class="name">' + escapeHTML(next.couple) + ' <i data-lucide="arrow-right"></i></span>' +
      '</a>';
  }

  function renderRelated(item) {
    var box = $("#storyRelated");
    if (!box) return;

    var others = stories.filter(function (entry) { return entry.id !== item.id; }).slice(0, 3);
    box.innerHTML = others.map(function (entry) {
      return '<a class="story-related-card" href="/story?id=' + encodeURIComponent(entry.id) + '">' +
        '<img src="' + escapeHTML(sized(entry.cover, 800, 1000)) + '" alt="' + escapeHTML(entry.couple + ", " + entry.type + " in " + entry.location) + '" width="800" height="1000" loading="lazy" onerror="this.onerror=null;this.src=\'/assets/img/fallback-portrait.svg\'">' +
        '<span>' + escapeHTML(entry.couple) + '<small>' + escapeHTML(entry.type + " · " + entry.location) + '</small></span>' +
      '</a>';
    }).join("");
  }

  /* ---------------------------------------------------------------- missing */

  function showMissing() {
    document.title = "Story not found — " + CONFIG.brandName;
    var missing = $("#storyMissing") || document.getElementById("storyMissing");
    var hero = document.querySelector(".story-hero");
    var content = document.getElementById("storyContent");
    var meta = document.getElementById("storyMeta");
    var sticky = document.getElementById("storySticky");

    if (hero) hero.hidden = true;
    if (content) content.hidden = true;
    if (meta) meta.hidden = true;
    if (sticky) {
      sticky.hidden = true;
      sticky.setAttribute("aria-hidden", "true");
    }
    if (missing) missing.hidden = false;
    document.body.classList.remove("has-sticky-bar");
    icons();
  }
})();
