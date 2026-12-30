/**
 * Shared journey buddy picker + optional display name.
 * Choice and name stay in localStorage only (hs.buddy.<appId>).
 * Mascot PNGs stay still — this module never animates character images.
 */
(function (global) {
  "use strict";

  var MAX_NAME = 24;
  /* Letters (any script), marks, numbers, spaces, hyphen, apostrophe, period. */
  var NAME_STRIP = /[^\p{L}\p{M}\p{N}\s\-'.]/gu;
  var OFFER_KEY_PREFIX = "hs.buddy.offer.";
  var ROOT_ID = "hs-buddy-root";
  var STYLE_ID = "hs-buddy-picker-css";

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function storageKey(appId) {
    return "hs.buddy." + String(appId || "").trim();
  }

  function offerKey(appId) {
    return OFFER_KEY_PREFIX + String(appId || "").trim();
  }

  function sanitizeName(raw) {
    var s = String(raw == null ? "" : raw);
    try {
      s = s.replace(NAME_STRIP, "");
    } catch (e) {
      s = s.replace(/[^\w\s\-'.]/g, "");
    }
    s = s.replace(/\s+/g, " ").trim();
    if (s.length > MAX_NAME) s = s.slice(0, MAX_NAME).trim();
    return s;
  }

  function load(appId) {
    try {
      var raw = localStorage.getItem(storageKey(appId));
      if (!raw) return { characterId: null, name: "" };
      var data = JSON.parse(raw);
      var id = data && data.characterId != null ? String(data.characterId).trim() : "";
      return {
        characterId: id || null,
        name: sanitizeName(data && data.name)
      };
    } catch (e) {
      return { characterId: null, name: "" };
    }
  }

  function save(appId, characterId, name) {
    var payload = {
      characterId: String(characterId || "").trim(),
      name: sanitizeName(name)
    };
    try {
      localStorage.setItem(storageKey(appId), JSON.stringify(payload));
    } catch (e) {}
    try {
      global.dispatchEvent(
        new CustomEvent("hs-buddy-change", {
          detail: { appId: appId, characterId: payload.characterId, name: payload.name }
        })
      );
    } catch (e2) {}
    return payload;
  }

  function findInRoster(roster, id) {
    var i;
    var list = roster || [];
    for (i = 0; i < list.length; i++) {
      if (list[i] && list[i].id === id) return list[i];
    }
    return null;
  }

  function defaultNameFor(entry) {
    if (!entry) return "Buddy";
    if (entry.defaultName) return String(entry.defaultName);
    if (entry.shortName) return String(entry.shortName);
    if (entry.label) {
      return String(entry.label)
        .replace(/\s+(voyage|garden|hillside|expedition|archive|parade|drum|loft|field|studio|choir)?\s*(buddy|companion|guide|first mate)?$/i, "")
        .trim() || String(entry.label);
    }
    return String(entry.id || "Buddy");
  }

  /**
   * Resolve the saved buddy against a roster.
   * Returns { characterId, name, customName, entry, isLead }.
   */
  function resolve(appId, roster, leadId) {
    var saved = load(appId);
    var lead = leadId || (roster && roster[0] && roster[0].id) || "";
    var id = saved.characterId || lead;
    var entry = findInRoster(roster, id) || findInRoster(roster, lead) || (roster && roster[0]) || null;
    if (entry) id = entry.id;
    var custom = saved.name || "";
    return {
      characterId: id,
      name: custom || defaultNameFor(entry),
      customName: custom,
      entry: entry,
      isLead: !!(entry && lead && entry.id === lead)
    };
  }

  /**
   * Build a roster from lead + guests.
   * lead: { id, label, defaultName?, sitSrc }
   * guests: [{ id, label, defaultName?, sitSrc }]
   */
  function makeRoster(lead, guests) {
    var out = [];
    var i;
    if (lead && lead.id) {
      out.push({
        id: String(lead.id),
        label: lead.label || lead.defaultName || lead.id,
        defaultName: lead.defaultName || defaultNameFor(lead),
        shortName: lead.shortName || lead.defaultName || null,
        sitSrc: lead.sitSrc || "",
        isLead: true
      });
    }
    guests = guests || [];
    for (i = 0; i < guests.length; i++) {
      if (!guests[i] || !guests[i].id) continue;
      out.push({
        id: String(guests[i].id),
        label: guests[i].label || guests[i].defaultName || guests[i].id,
        defaultName: guests[i].defaultName || defaultNameFor(guests[i]),
        shortName: guests[i].shortName || guests[i].defaultName || null,
        sitSrc: guests[i].sitSrc || "",
        isLead: false
      });
    }
    return out;
  }

  function ensureCss(cssHref) {
    if (document.getElementById(STYLE_ID)) return;
    if (cssHref) {
      var link = document.createElement("link");
      link.id = STYLE_ID;
      link.rel = "stylesheet";
      link.href = cssHref;
      document.head.appendChild(link);
      return;
    }
  }

  function closeSheet() {
    var root = document.getElementById(ROOT_ID);
    if (root && root.parentNode) root.parentNode.removeChild(root);
    try {
      document.documentElement.classList.remove("hs-buddy-open");
    } catch (e) {}
  }

  function menuButtonHTML(id, label) {
    return (
      '<button type="button" class="hs-buddy-menu-btn" id="' +
      esc(id || "hs-buddy-open") +
      '">' +
      esc(label || "Pick your character") +
      "</button>"
    );
  }

  /**
   * Journey companion badge / callout. Still PNG only — no animation classes.
   */
  function badgeHTML(opts) {
    var o = opts || {};
    var name = o.name || "Buddy";
    var src = o.src || "";
    var alt = o.alt || name;
    var cls = o.className ? " " + o.className : "";
    return (
      '<div class="hs-buddy-badge' +
      cls +
      '" data-hs-buddy-badge="1">' +
      (src
        ? '<img class="hs-buddy-badge-img" src="' +
          esc(src) +
          '" width="72" height="72" alt="' +
          esc(alt) +
          '" decoding="async">'
        : "") +
      '<div class="hs-buddy-badge-copy">' +
      '<p class="hs-buddy-badge-kicker">' +
      esc(o.kicker || "Journey buddy") +
      "</p>" +
      '<p class="hs-buddy-badge-name">' +
      esc(name) +
      "</p>" +
      "</div></div>"
    );
  }

  function greetingCTAHTML(id) {
    return (
      '<button type="button" class="hs-buddy-greet-cta" id="' +
      esc(id || "hs-buddy-greet-cta") +
      '">Pick your character</button>'
    );
  }

  function markOfferSeen(appId) {
    try {
      localStorage.setItem(offerKey(appId), "1");
    } catch (e) {}
  }

  function offerSeen(appId) {
    try {
      return localStorage.getItem(offerKey(appId)) === "1";
    } catch (e) {
      return false;
    }
  }

  /**
   * Open the picker sheet.
   * options: {
   *   appId, roster, leadId,
   *   title, subtitle,
   *   cssHref,
   *   onSave(selection), onClose(),
   *   initialCharacterId, initialName
   * }
   */
  function openSheet(options) {
    var opts = options || {};
    var appId = opts.appId;
    var roster = opts.roster || [];
    var leadId = opts.leadId || (roster[0] && roster[0].id) || "";
    var saved = load(appId);
    var selected =
      opts.initialCharacterId ||
      saved.characterId ||
      leadId ||
      (roster[0] && roster[0].id) ||
      "";
    var nameVal =
      opts.initialName != null ? sanitizeName(opts.initialName) : saved.name || "";
    var title = opts.title || "Pick your character";
    var subtitle =
      opts.subtitle || "Choose a journey buddy. You can give them a name.";
    var i;
    var cards = "";
    var entry;
    var root;
    var prevFocus;

    ensureCss(opts.cssHref);
    closeSheet();
    prevFocus = document.activeElement;

    for (i = 0; i < roster.length; i++) {
      entry = roster[i];
      if (!entry || !entry.id) continue;
      cards +=
        '<button type="button" class="hs-buddy-card' +
        (entry.id === selected ? " is-selected" : "") +
        '" role="radio" aria-checked="' +
        (entry.id === selected ? "true" : "false") +
        '" data-character-id="' +
        esc(entry.id) +
        '">' +
        (entry.sitSrc
          ? '<img class="hs-buddy-card-img" src="' +
            esc(entry.sitSrc) +
            '" width="96" height="96" alt="" decoding="async">'
          : '<span class="hs-buddy-card-img hs-buddy-card-img--empty" aria-hidden="true"></span>') +
        '<span class="hs-buddy-card-label">' +
        esc(entry.defaultName || entry.shortName || entry.label || entry.id) +
        "</span>" +
        (entry.isLead ? '<span class="hs-buddy-card-tag">Lead</span>' : "") +
        "</button>";
    }

    root = document.createElement("div");
    root.id = ROOT_ID;
    root.className = "hs-buddy-root";
    root.innerHTML =
      '<div class="hs-buddy-backdrop" data-hs-buddy-close="1" tabindex="-1"></div>' +
      '<div class="hs-buddy-sheet" role="dialog" aria-modal="true" aria-labelledby="hs-buddy-title">' +
      '<div class="hs-buddy-sheet-head">' +
      '<h2 id="hs-buddy-title">' +
      esc(title) +
      "</h2>" +
      '<button type="button" class="hs-buddy-close" data-hs-buddy-close="1" aria-label="Close">Close</button>' +
      "</div>" +
      '<p class="hs-buddy-sub">' +
      esc(subtitle) +
      "</p>" +
      '<div class="hs-buddy-grid" role="radiogroup" aria-label="Characters">' +
      cards +
      "</div>" +
      '<label class="hs-buddy-name-label" for="hs-buddy-name-input">Name your character <span>(optional)</span></label>' +
      '<input id="hs-buddy-name-input" class="hs-buddy-name-input" type="text" maxlength="' +
      MAX_NAME +
      '" autocomplete="off" spellcheck="false" inputmode="text" placeholder="Type a name" value="' +
      esc(nameVal) +
      '">' +
      '<p class="hs-buddy-hint">Saved on this device only. Max ' +
      MAX_NAME +
      " characters.</p>" +
      '<div class="hs-buddy-actions">' +
      '<button type="button" class="hs-buddy-save" id="hs-buddy-save">Save</button>' +
      '<button type="button" class="hs-buddy-later" data-hs-buddy-close="1">Maybe later</button>' +
      "</div></div>";

    document.body.appendChild(root);
    try {
      document.documentElement.classList.add("hs-buddy-open");
    } catch (e) {}

    function selectCard(id) {
      selected = id;
      Array.prototype.forEach.call(root.querySelectorAll(".hs-buddy-card"), function (btn) {
        var on = btn.getAttribute("data-character-id") === id;
        btn.classList.toggle("is-selected", on);
        btn.setAttribute("aria-checked", on ? "true" : "false");
      });
    }

    root.addEventListener("click", function (ev) {
      var t = ev.target;
      var card;
      var closeEl;
      if (!t) return;
      closeEl = t.closest ? t.closest("[data-hs-buddy-close]") : null;
      if (closeEl) {
        closeSheet();
        if (typeof opts.onClose === "function") opts.onClose();
        if (prevFocus && prevFocus.focus) {
          try {
            prevFocus.focus();
          } catch (e) {}
        }
        return;
      }
      card = t.closest ? t.closest(".hs-buddy-card") : null;
      if (card) {
        selectCard(card.getAttribute("data-character-id"));
      }
    });

    var saveBtn = root.querySelector("#hs-buddy-save");
    if (saveBtn) {
      saveBtn.onclick = function () {
        var input = root.querySelector("#hs-buddy-name-input");
        var name = sanitizeName(input && input.value);
        var payload = save(appId, selected, name);
        var resolved = resolve(appId, roster, leadId);
        markOfferSeen(appId);
        closeSheet();
        if (typeof opts.onSave === "function") {
          opts.onSave({
            characterId: payload.characterId,
            name: resolved.name,
            customName: payload.name,
            entry: resolved.entry,
            isLead: resolved.isLead
          });
        }
        if (prevFocus && prevFocus.focus) {
          try {
            prevFocus.focus();
          } catch (e) {}
        }
      };
    }

    var nameInput = root.querySelector("#hs-buddy-name-input");
    if (nameInput) {
      nameInput.addEventListener("input", function () {
        var cleaned = sanitizeName(nameInput.value);
        if (cleaned !== nameInput.value) {
          var pos = nameInput.selectionStart;
          nameInput.value = cleaned;
          try {
            nameInput.setSelectionRange(pos, pos);
          } catch (e) {}
        }
      });
      try {
        nameInput.focus();
      } catch (e) {}
    } else {
      var first = root.querySelector(".hs-buddy-card.is-selected") || root.querySelector(".hs-buddy-card");
      if (first) {
        try {
          first.focus();
        } catch (e2) {}
      }
    }
  }

  /**
   * Soft first-open offer. Skips when a buddy is already saved or offer was dismissed.
   * Does not block onboard / Playwright flows when force is false.
   */
  function maybeOffer(options) {
    var opts = options || {};
    var appId = opts.appId;
    var saved = load(appId);
    if (!opts.force) {
      if (saved.characterId) return false;
      if (offerSeen(appId)) return false;
    }
    markOfferSeen(appId);
    openSheet(opts);
    return true;
  }

  global.HSBuddy = {
    MAX_NAME: MAX_NAME,
    storageKey: storageKey,
    sanitizeName: sanitizeName,
    load: load,
    save: save,
    resolve: resolve,
    makeRoster: makeRoster,
    menuButtonHTML: menuButtonHTML,
    badgeHTML: badgeHTML,
    greetingCTAHTML: greetingCTAHTML,
    openSheet: openSheet,
    closeSheet: closeSheet,
    maybeOffer: maybeOffer,
    offerSeen: offerSeen,
    markOfferSeen: markOfferSeen,
    defaultNameFor: defaultNameFor
  };
})(typeof window !== "undefined" ? window : this);
