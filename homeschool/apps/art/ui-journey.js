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

  /* Painted unit trail lives in assets/img/bg-unit-N.webp — no SVG road or landmarks.
     --unit-art is set on the unit section so desktop gutter ::before/::after can reuse it. */
  function unitBgSrc(unitId) {
    return new URL("assets/img/bg-unit-" + encodeURIComponent(String(unitId)) + ".webp", assetBase()).href;
  }

  function unitArtVar(unitId) {
    return "--unit-art:url('" + esc(unitBgSrc(unitId)) + "')";
  }

  function unitBg(unitId) {
    return '<div class="unit-bg" aria-hidden="true" style="background-image:var(--unit-art,url(\'' +
      esc(unitBgSrc(unitId)) + "'))\"></div>";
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
        (guest ? '" data-guest="' + esc(guest) : "") +
        '" style="' + unitArtVar(unit.id) + '">';
      html += unitBg(unit.id);
      html += '<header class="unit-banner unit-tone-' + (unit.tone % 4) + '">';
      html += '<span class="unit-num">' + unit.id + "</span>";
      html += "<div><strong>" + esc(unit.title) + "</strong>";
      html += '<span class="unit-blurb">' + esc(unit.blurb) + "</span></div>";
      html += '<span class="unit-tally">' + tally.done + "/" + tally.total + "</span>";
      html += "</header>";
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
