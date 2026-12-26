(function (global) {
  "use strict";

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function mascotWrap(pose, extra, guestId) {
    if (global.ArtMascot && global.ArtMascot.guestOrLead) {
      return global.ArtMascot.guestOrLead(pose, extra, guestId);
    }
    if (global.ArtMascot && global.ArtMascot.wrap) return global.ArtMascot.wrap(pose, extra, guestId);
    return "";
  }

  var ART_APP = "art";

  function artLeadId() {
    if (global.ArtMascot && global.ArtMascot.LEAD && global.ArtMascot.LEAD.id) {
      return global.ArtMascot.LEAD.id;
    }
    return "chameleon";
  }

  function buddyRoster() {
    if (!global.HSBuddy || !global.ArtMascot) return [];
    var M = global.ArtMascot;
    var names = {
      chameleon: "Chameleon",
      kingfisher: "Kingfisher",
      bowerbird: "Bowerbird",
      peacock: "Peacock"
    };
    var leadId = artLeadId();
    var guests = Object.keys(M.GUESTS || {}).map(function (id) {
      return {
        id: id,
        label: names[id] || id,
        defaultName: names[id] || id,
        sitSrc: M.poseSrc("sit", id)
      };
    });
    return global.HSBuddy.makeRoster(
      {
        id: leadId,
        label: names[leadId] || "Chameleon",
        defaultName: names[leadId] || "Chameleon",
        sitSrc: M.poseSrc("sit")
      },
      guests
    );
  }

  function journeyPick() {
    var leadId = artLeadId();
    if (!global.HSBuddy || !global.ArtMascot) {
      return { characterId: leadId, name: "Chameleon", isLead: true };
    }
    return global.HSBuddy.resolve(ART_APP, buddyRoster(), leadId);
  }

  /* Chosen journey buddy for greetings, map lead, and celebrations (not live play). */
  function journeyBuddy(pose, extra) {
    var pick = journeyPick();
    if (pick.isLead) return mascotWrap(pose, extra);
    var usePose = pose;
    var M = global.ArtMascot;
    if (M && M.guestMeta && M.guestHasPose) {
      var meta = M.guestMeta(pick.characterId);
      if (meta && !M.guestHasPose(meta, pose)) usePose = "sit";
    }
    return mascotWrap(usePose, extra, pick.characterId);
  }

  function companionBadge() {
    if (!global.HSBuddy || !global.ArtMascot) return "";
    var pick = journeyPick();
    return global.HSBuddy.badgeHTML({
      src: global.ArtMascot.poseSrc("sit", pick.isLead ? undefined : pick.characterId),
      name: pick.name,
      alt: pick.name,
      kicker: "Studio buddy"
    });
  }

  var buddyRedraw = null;
  function openBuddyPicker() {
    if (!global.HSBuddy || !global.ArtMascot) return;
    global.HSBuddy.openSheet({
      appId: ART_APP,
      roster: buddyRoster(),
      leadId: artLeadId(),
      cssHref: new URL("../kit/buddy-picker.css", location.href).href,
      onSave: function () {
        if (typeof buddyRedraw === "function") buddyRedraw();
      }
    });
  }

  function setBuddyRedraw(fn) {
    buddyRedraw = fn;
  }

  function unitGuest(unit) {
    return unit && unit.guest ? unit.guest : "";
  }

  function assetBase() {
    var marked = document.documentElement.dataset.appBase;
    if (marked) return marked;
    return new URL("./", global.location.href).href;
  }

  function lessonIconSrc(id) {
    return new URL("assets/lessons/" + encodeURIComponent(String(id || "")) + ".png", assetBase()).href;
  }

  function lessonIcon(id) {
    return '<img class="node-ico node-ico-png" src="' + lessonIconSrc(id) +
      '" width="60" height="60" alt="" decoding="async">';
  }

  function lessonChip(id) {
    return '<img class="lesson-chip" src="' + lessonIconSrc(id) +
      '" width="48" height="48" alt="" decoding="async">';
  }

  function uiSrc(name) {
    return new URL("assets/ui/" + encodeURIComponent(String(name || "")) + ".png", assetBase()).href;
  }

  function uiIcon(name, cls, size) {
    var dim = size || 36;
    return '<img class="' + (cls || "node-ico") + ' ui-ico" src="' + uiSrc(name) +
      '" width="' + dim + '" height="' + dim + '" alt="" decoding="async">';
  }

  function lockIcon() {
    return uiIcon("ui-lock", "node-state-mark ui-ico", 16);
  }

  function checkMark() {
    return uiIcon("ui-check-badge", "node-state-mark is-check ui-ico", 28);
  }

  function checkIcon() {
    return uiIcon("ui-check-badge", "node-ico ui-ico", 36);
  }

  function skillNewMark() {
    return '<svg class="node-ico" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="11" fill="none" stroke="#c48a28" stroke-width="2.2"/><path d="M16 10 v12 M10 16 h12" fill="none" stroke="#c48a28" stroke-width="2.2" stroke-linecap="round"/></svg>';
  }

  function historyMark() {
    return '<svg class="node-ico" viewBox="0 0 32 32" aria-hidden="true"><path d="M8 10 h16 M8 16 h16 M8 22 h10" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
  }

  function nodeBadge(id, state) {
    var html = '<span class="node-badge">' + lessonIcon(id);
    if (state === "locked") html += lockIcon();
    else if (state === "completed") html += checkMark();
    html += "</span>";
    return html;
  }

  function landmarkSvg(kind, x, y) {
    var g = '<g class="map-landmark is-' + esc(kind) + '" transform="translate(' + x + " " + y + ')">';
    if (kind === "buoy") {
      g += '<rect x="-4" y="-18" width="8" height="22" rx="2" fill="#c45a3a"/><rect x="-6" y="-4" width="12" height="4" fill="#f6efe2"/><circle cx="0" cy="-22" r="4" fill="#c48a28"/>';
    } else if (kind === "blocks") {
      g += '<rect x="-14" y="-8" width="12" height="12" fill="#2f5f8a"/><rect x="-2" y="-14" width="12" height="12" fill="#c45a3a"/><rect x="4" y="-4" width="10" height="10" fill="#c48a28"/>';
    } else if (kind === "palette") {
      g += '<ellipse cx="0" cy="0" rx="16" ry="11" fill="#e8d9c0" stroke="#3c342c" stroke-width="1.5"/><circle cx="-6" cy="-2" r="3" fill="#c45a3a"/><circle cx="2" cy="-4" r="3" fill="#c48a28"/><circle cx="6" cy="2" r="3" fill="#2f5f8a"/>';
    } else if (kind === "easel") {
      g += '<path d="M-10 12 L0 -14 L10 12" fill="none" stroke="#6a4a2a" stroke-width="3"/><rect x="-8" y="-12" width="16" height="14" fill="#f6efe2" stroke="#3c342c"/>';
    } else if (kind === "frame") {
      g += '<rect x="-14" y="-12" width="28" height="22" fill="#3c342c"/><rect x="-10" y="-8" width="20" height="14" fill="#7aa3c8"/>';
    } else if (kind === "pier") {
      g += '<rect x="-18" y="4" width="36" height="4" fill="#6a4a2a"/><rect x="-14" y="-8" width="4" height="12" fill="#6a4a2a"/><rect x="10" y="-8" width="4" height="12" fill="#6a4a2a"/>';
    } else if (kind === "sail") {
      g += '<path d="M0 12 V-14 L14 8 Z" fill="#f6efe2" stroke="#2f5f8a" stroke-width="1.5"/><line x1="0" y1="-14" x2="0" y2="14" stroke="#3c342c" stroke-width="2"/>';
    } else {
      g += '<rect x="-12" y="-10" width="24" height="18" rx="2" fill="#e8d9c0" stroke="#3c342c"/><path d="M-8 -4 h16 M-8 2 h10" stroke="#c45a3a" stroke-width="2"/>';
    }
    g += "</g>";
    return g;
  }

  function signpost(x, y, label) {
    return '<g class="map-signpost" transform="translate(' + x + " " + y + ')">' +
      '<rect x="-2" y="-4" width="4" height="28" fill="#6a4a2a"/>' +
      '<rect x="0" y="-2" width="36" height="14" rx="2" fill="#c45a3a"/>' +
      '<text x="6" y="8" fill="#f6efe2" font-size="8" font-family="Georgia, serif">' + esc(label) + "</text></g>";
  }

  function flag(x, y) {
    return '<g class="map-flag" transform="translate(' + x + " " + y + ')">' +
      '<line x1="0" y1="0" x2="0" y2="28" stroke="#3c342c" stroke-width="2"/>' +
      '<path d="M0 2 L18 8 L0 14 Z" fill="#c48a28"/></g>';
  }

  function windSvg(count, landmarks) {
    var n = Math.max(1, Number(count) || 1);
    var h = 36 + n * 112;
    var pts = [];
    var i;
    var side;
    var x;
    var y;
    var d;
    var prev;
    var cur;
    var cy;
    var decor = "";
    for (i = 0; i < n; i++) {
      side = i % 4;
      x = side === 0 ? 78 : (side === 2 ? 222 : 150);
      y = 52 + i * 112;
      pts.push([x, y]);
    }
    d = "M " + pts[0][0] + " " + pts[0][1];
    for (i = 1; i < pts.length; i++) {
      prev = pts[i - 1];
      cur = pts[i];
      cy = (prev[1] + cur[1]) / 2;
      d += " C " + prev[0] + " " + cy + ", " + cur[0] + " " + cy + ", " + cur[0] + " " + cur[1];
    }
    /* Trail wash + edge for a map feel */
    decor += '<path class="trail-wash" d="' + d + '"/>';
    decor += '<path class="trail-line" d="' + d + '"/>';
    if (landmarks && landmarks.length) {
      landmarks.forEach(function (lm, idx) {
        var p = pts[Math.min(idx, pts.length - 1)];
        var ox = p[0] + (idx % 2 ? 48 : -48);
        var oy = p[1] - 18;
        decor += landmarkSvg(lm, ox, oy);
      });
    }
    if (pts.length) {
      decor += signpost(pts[0][0] + 54, pts[0][1] - 8, "Start");
      decor += flag(pts[pts.length - 1][0] - 40, pts[pts.length - 1][1] - 30);
    }
    return '<svg class="unit-wind" viewBox="0 0 300 ' + h + '" preserveAspectRatio="none" aria-hidden="true">' +
      decor + "</svg>";
  }

  function mapHud(journey, pathProg) {
    var pct = pathProg.pct || 0;
    var label = (pathProg.done || 0) + " / " + (pathProg.total || 0);
    return '<div class="map-hud" role="group" aria-label="Studio map">' +
      '<span class="streak-flame" aria-label="Day streak ' + esc(journey.streak || 0) + '">' +
      '<span aria-hidden="true">◆</span> ' + esc(journey.streak || 0) + "</span>" +
      '<span class="xp-chip" aria-label="XP ' + esc(journey.xp || 0) + '">XP ' + esc(journey.xp || 0) + "</span>" +
      '<div class="path-meter top-meter" role="progressbar" aria-valuemin="0" aria-valuemax="' +
      esc(pathProg.total || 0) + '" aria-valuenow="' + esc(pathProg.done || 0) +
      '" aria-label="Journey progress">' +
      '<span class="path-meter-fill" style="--fill-scale:' + esc(pct / 100) + '"></span>' +
      '<span class="path-meter-label">' + esc(label) + "</span></div>" +
      '<button type="button" class="hud-history" id="journey-history" data-act="history" aria-label="Past results">' +
      historyMark() + "</button></div>";
  }

  function onboardHTML(step) {
    var html = '<div class="stage onboard-stage"><div class="sheet" id="onboard">';
    html += '<button type="button" class="onboard-skip btn-action btn-ghost" id="onboard-skip" data-act="onboard-skip">Skip</button>';
    if (step <= 0) {
      html += journeyBuddy("wave", "mascot-hero");
      html += '<p class="onboard-kicker">Welcome to Harbor Studio</p>';
      html += '<p class="lede center">Look, mix, then draw it on paper. ' +
        esc(journeyPick().name) +
        " guides the map; a peacock, kingfisher, or bowerbird may visit fitting stops.</p>";
      if (global.HSBuddy) html += global.HSBuddy.greetingCTAHTML("art-buddy-greet");
      html += '<button type="button" class="btn-action btn-primary" id="onboard-next" data-act="onboard-next">Continue</button>';
    } else if (step === 1) {
      html += journeyBuddy("sit");
      html += '<p class="onboard-kicker">Daily goal</p>';
      html += '<div class="goal-row" role="group" aria-label="Daily goal">';
      [3, 5, 10].forEach(function (mins) {
        html += '<button type="button" class="goal-card btn-action" data-act="onboard-goal" data-goal="' + mins + '">' +
          "<strong>" + mins + "</strong><small>min</small></button>";
      });
      html += "</div>";
    } else {
      html += journeyBuddy("wave");
      html += '<p class="onboard-kicker">Have you drawn before?</p>';
      html += '<div class="skill-row" role="group" aria-label="Skill">';
      html += '<button type="button" class="skill-card btn-action" data-act="onboard-skill" data-skill="new">' +
        skillNewMark() + "<strong>Brand new</strong></button>";
      html += '<button type="button" class="skill-card btn-action" data-act="onboard-skill" data-skill="played">' +
        checkIcon() + "<strong>I've drawn before</strong></button>";
      html += "</div>";
    }
    html += "</div></div>";
    return html;
  }

  function journeyHTML(ctx) {
    var prog = ctx.prog;
    var band = ctx.band;
    var journey = global.ArtJourney.read(prog);
    var pathProg = global.ArtJourney.pathProgress(prog, band);
    var units = global.ArtJourney.unitsForBand(band);
    var rec = global.ArtJourney.nextRecommended(prog, band);
    var activeId = rec && rec.exercise ? rec.exercise.id : "";
    var gate = ctx.gate || null;
    var html = '<div class="stage journey-stage"><div class="sheet" id="journey">';
    html += mapHud(journey, pathProg);
    html += '<div class="journey-path-wrap scenic-map">';
    html += '<div class="journey-lead">';
    html += '<div class="journey-mascot-perch" aria-hidden="true">' +
      journeyBuddy(journey.introSeen ? "sit" : "wave", "map-perch") + "</div>";
    html += companionBadge();
    html += "</div>";
    if (gate) {
      html += '<div class="gate-pop" id="gate-pop" role="dialog" aria-label="Locked">';
      html += mascotWrap("encourage");
      html += '<p class="gate-hint" role="status">' + esc(gate.msg) + "</p>";
      if (gate.unit != null) {
        html += '<button type="button" class="btn-action btn-secondary testout-btn" data-act="unit-testout" data-unit="' +
          esc(gate.unit) + '">Test out</button>';
      }
      html += "</div>";
    }
    html += '<div class="journey-path" id="journey-path">';
    units.forEach(function (unit) {
      var unlocked = global.ArtJourney.unitUnlocked(prog, unit.id, band);
      var tally = global.ArtJourney.unitTally(prog, unit.id, band);
      var items = global.ArtJourney.itemsForUnit(unit.id, band);
      var guest = unitGuest(unit);
      html += '<section class="journey-unit map-zone' + (unlocked ? "" : " is-locked") +
        (guest ? " has-guest" : "") + '" data-unit="' + unit.id +
        (guest ? '" data-guest="' + esc(guest) : "") + '">';
      html += '<header class="unit-banner unit-tone-' + (unit.tone % 4) + '">';
      html += '<span class="unit-num">' + unit.id + "</span>";
      html += "<div><strong>" + esc(unit.title) + "</strong>";
      html += '<span class="unit-blurb">' + esc(unit.blurb) + "</span></div>";
      html += '<span class="unit-tally">' + tally.done + "/" + tally.total + "</span>";
      html += "</header>";
      html += windSvg(items.length, [unit.landmark]);
      html += '<ol class="unit-nodes">';
      items.forEach(function (ex, idx) {
        var done = global.ArtJourney.isNodeDone(prog, ex.id);
        var locked = !unlocked;
        var state = locked ? "locked" : (done ? "completed" : (ex.id === activeId ? "active" : "open"));
        var side = ["is-left", "is-mid", "is-right", "is-mid"][idx % 4];
        var cls = "journey-node " + side + " is-" + state;
        var act = locked ? "lesson-gate" : "pick-node";
        html += '<li class="' + cls + '" data-state="' + state + '" data-id="' + esc(ex.id) +
          '" data-unit="' + unit.id + '">';
        html += '<button type="button" class="node-btn" data-act="' + act + '" data-id="' + esc(ex.id) +
          '" data-unit="' + unit.id + '" aria-label="' + esc(ex.title) +
          (locked ? ". Locked" : "") + '">';
        if (state === "active") html += '<span class="start-pill">START</span>';
        html += nodeBadge(ex.id, state);
        html += '<span class="node-title">' + esc(ex.title) + "</span>";
        html += "</button></li>";
        /* Guest companions on fitting mid-trail bends; chameleon elsewhere */
        if (!locked && (idx === 1 || (guest && items.length === 1 && unlocked))) {
          if (guest && (idx === 1 || items.length === 1)) {
            html += '<li class="journey-perch is-guest" aria-hidden="true">' +
              mascotWrap("sit", "bend-perch", guest) + "</li>";
          } else if (idx === 1 && items.length > 2) {
            html += '<li class="journey-perch" aria-hidden="true">' +
              mascotWrap("sit", "bend-perch") + "</li>";
          }
        }
      });
      html += "</ol></section>";
    });
    html += "</div></div>";
    html += extrasNotes(ctx.parentNote);
    html += "</div></div>";
    return html;
  }

  function extrasNotes(note) {
    if (!note) return "";
    return '<details class="fold extras-fold"><summary>Studio notes</summary><p class="lede">' +
      esc(note) + "</p></details>";
  }

  function historyHTML(journey) {
    var html = '<div class="stage history-stage"><div class="sheet" id="history">';
    html += '<div class="history-mascot">' +
      journeyBuddy(journey.history && journey.history.length ? "sit" : "encourage", "mascot-hero") +
      companionBadge() +
      "</div>";
    html += "<h1>Past results</h1>";
    html += '<p class="lede">Postcards, stamps, and clears stay on this phone.</p>';
    if (!journey.history || !journey.history.length) {
      html += '<p class="hist-empty">Play a studio stop to start your history.</p>';
    } else {
      html += '<ol class="hist-list">';
      journey.history.forEach(function (run) {
        html += '<li class="hist-row"><button type="button" class="hist-btn btn-action" data-act="pick-node" data-id="' +
          esc(run.id) + '"><strong>' + esc(run.title) + "</strong>" +
          '<span class="hist-meta">' + esc(run.day) + (run.stars ? " · +" + esc(run.stars) + "★" : "") +
          "</span></button></li>";
      });
      html += "</ol>";
    }
    html += '<button type="button" class="btn-action btn-primary" data-act="back-journey">Back to map</button>';
    html += "</div></div>";
    return html;
  }

  function celebrateHTML(opts) {
    opts = opts || {};
    var pose = opts.pose || (opts.unitComplete ? "celebrate" : "cheer");
    var html = '<div class="stage celebrate-stage"><div class="sheet celebrate' +
      (opts.unitComplete ? " celebrate-unit" : "") + '" id="celebrate">';
    html += journeyBuddy(pose, "mascot-hero");
    html += companionBadge();
    if (opts.id) html += '<div class="lesson-head">' + lessonChip(opts.id) + "</div>";
    html += '<p class="celebrate-kicker">' + esc(opts.kicker || (opts.unitComplete ? "Unit complete" : "Lesson clear")) + "</p>";
    html += '<h1 class="celebrate-title">' + esc(opts.title || "Beautiful work") + "</h1>";
    if (opts.lede) html += '<p class="celebrate-lede">' + esc(opts.lede) + "</p>";
    html += '<button type="button" class="btn-action btn-primary" data-act="back-journey">Continue</button>';
    if (opts.showHistory) {
      html += '<button type="button" class="btn-action btn-secondary" data-act="history">Past results</button>';
    }
    html += "</div></div>";
    return html;
  }

  function retryHTML(opts) {
    opts = opts || {};
    var html = '<div class="stage celebrate-stage"><div class="sheet" id="retry">';
    html += journeyBuddy("encourage", "mascot-hero");
    html += companionBadge();
    html += '<p class="celebrate-kicker">Try again</p>';
    html += '<h1 class="celebrate-title">' + esc(opts.title || "Keep the brush moving") + "</h1>";
    html += '<p class="celebrate-lede">' + esc(opts.lede || "Another pass will lock it in.") + "</p>";
    html += '<button type="button" class="btn-action btn-primary" data-act="retry-node" data-id="' +
      esc(opts.id || "") + '">Try again</button>';
    html += '<button type="button" class="btn-action btn-secondary" data-act="back-journey">Back to map</button>';
    html += "</div></div>";
    return html;
  }

  function testOutHTML(unit) {
    var guest = unitGuest(unit);
    var html = '<div class="stage celebrate-stage"><div class="sheet" id="testout">';
    html += mascotWrap(guest ? "encourage" : "wave", "mascot-hero", guest);
    html += '<p class="celebrate-kicker">Test out</p>';
    html += '<h1 class="celebrate-title">' + esc(unit && unit.title ? unit.title : "This zone") + "</h1>";
    html += '<p class="celebrate-lede">Skip ahead if this harbor stop is already familiar. You can still revisit any open node.</p>';
    html += '<button type="button" class="btn-action btn-primary" data-act="confirm-testout" data-unit="' +
      esc(unit && unit.id) + '">Test out of this unit</button>';
    html += '<button type="button" class="btn-action btn-secondary" data-act="back-journey">Stay on the map</button>';
    html += "</div></div>";
    return html;
  }

  global.ArtJourneyUI = {
    esc: esc,
    mascotWrap: mascotWrap,
    journeyBuddy: journeyBuddy,
    companionBadge: companionBadge,
    openBuddyPicker: openBuddyPicker,
    setBuddyRedraw: setBuddyRedraw,
    lessonChip: lessonChip,
    lessonIcon: lessonIcon,
    lessonIconSrc: lessonIconSrc,
    onboardHTML: onboardHTML,
    journeyHTML: journeyHTML,
    historyHTML: historyHTML,
    celebrateHTML: celebrateHTML,
    retryHTML: retryHTML,
    testOutHTML: testOutHTML,
    mapHud: mapHud
  };
})(window);
