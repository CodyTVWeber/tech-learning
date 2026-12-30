(function (global) {
  "use strict";

  function esc(text) {
    return String(text == null ? "" : text).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  function audioLocked() {
    var st = global.DrumAudio && global.DrumAudio.status ? global.DrumAudio.status() : { unlocked: false, muted: false };
    return !st.unlocked;
  }

  function audioStatusButton(compact, id) {
    var st = global.DrumAudio && global.DrumAudio.status ? global.DrumAudio.status() : { label: "Tap to enable", muted: false, unlocked: false };
    var kind = st.muted ? "muted" : (st.unlocked ? "on" : "locked");
    var cls = "audio-status is-" + kind + (compact ? " is-pill" : "");
    var attr = id ? ' id="' + id + '"' : "";
    var label = compact
      ? (st.muted ? "Muted" : (st.unlocked ? "On" : "Tap"))
      : st.label;
    return '<button type="button"' + attr + ' class="' + cls +
      '" data-act="audio-status" aria-pressed="' + (st.muted ? "true" : "false") + '">' +
      esc(label) + "</button>";
  }

  function dualPads() {
    function pad(hand) {
      var side = hand === "L" ? "Left" : "Right";
      var keyTitle = hand === "L" ? "Left keys D and F" : "Right keys J and K";
      var label = side + " hand pad. Dynamics run ff at the top through pp at the bottom. Tap the top third for an accent (f to ff), the middle for a normal hit (mp to mf), and the bottom third for a soft ghost (pp to p). " + keyTitle + ".";
      return '<div id="pad-' + hand.toLowerCase() + '" class="pad-rect" data-hand="' + hand +
        '" role="button" tabindex="0" aria-label="' + esc(label) + '">' +
        '<span class="pad-zones" aria-hidden="true">' +
        '<span class="pad-zone pad-zone-accent" data-zone="accent" data-dyn="ff"></span>' +
        '<span class="pad-zone pad-zone-normal" data-zone="normal" data-dyn="mf"></span>' +
        '<span class="pad-zone pad-zone-soft" data-zone="soft" data-dyn="pp"></span>' +
        "</span>" +
        '<ol class="pad-rail" aria-hidden="true">' +
        '<li class="pad-mark" data-dyn="ff">ff</li>' +
        '<li class="pad-mark" data-dyn="f">f</li>' +
        '<li class="pad-mark" data-dyn="mf">mf</li>' +
        '<li class="pad-mark" data-dyn="mp">mp</li>' +
        '<li class="pad-mark" data-dyn="p">p</li>' +
        '<li class="pad-mark" data-dyn="pp">pp</li>' +
        "</ol>" +
        '<span class="pad-hand" aria-hidden="true">' + hand + "</span>" +
        '<span class="pad-hit" aria-hidden="true"></span>' +
        '<span class="ripple" hidden></span>' +
        "</div>";
    }
    return '<div class="pad-dock" id="pad" role="group" aria-label="Left and right snare pads">' +
      '<p id="dyn-tip" class="dyn-tip" role="status" hidden></p>' +
      pad("L") + pad("R") +
      "</div>";
  }

  function pulseVoiceLabel(mode) {
    return mode === "metro" ? "Metronome" : "Counting";
  }

  function metroBar(ctx) {
    var s = ctx.state;
    var bpm = s.bpm || (s.exercise && s.exercise.bpm) || 80;
    var pulseClass = "metro-pulse";
    if (s.pulseOn) pulseClass += " is-on";
    if (s.pulseAccent) pulseClass += " is-accent";
    var running = s.phase === "run";
    var downDis = running ? " disabled" : "";
    var upDis = running ? " disabled" : "";
    var voice = s.pulseVoice === "metro" ? "metro" : "count";
    return '<div class="metro-bar" role="group" aria-label="Metronome">' +
      '<span id="metro-pulse-live" class="' + pulseClass + '" aria-hidden="true"></span>' +
      '<button type="button" data-act="bpm-down" aria-label="Slower"' + downDis + ">−</button>" +
      '<span class="metro-bpm" id="metro-bpm">' + esc(bpm) + "</span>" +
      '<button type="button" data-act="bpm-up" aria-label="Faster"' + upDis + ">+</button>" +
      '<button type="button" id="pulse-voice" data-act="pulse-voice" aria-pressed="' +
      (voice === "count" ? "true" : "false") + '" aria-label="Pulse voice: ' +
      esc(pulseVoiceLabel(voice)) + '. Tap to switch.">' +
      esc(pulseVoiceLabel(voice)) + "</button>" +
      '<button type="button" id="metro" data-act="metro" aria-pressed="' +
      (s.metro ? "true" : "false") + '">' +
      (s.metro ? "Clicks on" : "Clicks off") + "</button>" +
      "</div>";
  }

  function speedLabel(speed) {
    return Math.round((Number(speed) || 1) * 100) + "%";
  }

  function loopLabel(mode) {
    if (mode === "bar") return "Loop bar";
    if (mode === "phrase") return "Loop 2 bars";
    if (mode === "piece") return "Loop piece";
    return "Loop off";
  }

  function lookAheadDisplayMs(state) {
    if (global.__drums && typeof global.__drums.lookAheadMs === "function") {
      return global.__drums.lookAheadMs();
    }
    var lat = state.lineupMs != null ? state.lineupMs : Math.round(state.latencyMs || 0);
    return isFinite(lat) ? lat : 0;
  }

  function practiceTray(ctx) {
    var s = ctx.state;
    var running = s.phase === "run";
    var spdDis = running ? " disabled" : "";
    var lat = lookAheadDisplayMs(s);
    var vol = Math.round((s.volume == null ? 1 : s.volume) * 100);
    return '<div class="practice-tray" id="practice-tray">' +
      '<button type="button" id="count-in" data-act="count-in" aria-pressed="' +
      (s.countIn ? "true" : "false") + '">' + (s.countIn ? "Count-in on" : "Count-in off") + "</button>" +
      '<button type="button" data-act="speed-down" aria-label="Slower practice"' + spdDis + ">−</button>" +
      '<span class="practice-speed" id="practice-speed">' + esc(speedLabel(s.speed)) + "</span>" +
      '<button type="button" data-act="speed-up" aria-label="Faster practice"' + spdDis + ">+</button>" +
      '<button type="button" id="loop-mode" data-act="loop-mode" aria-pressed="' +
      (s.loopMode === "off" ? "false" : "true") + '">' + esc(loopLabel(s.loopMode)) + "</button>" +
      '<button type="button" data-act="latency-down" aria-label="Less audio delay">−</button>' +
      '<span class="practice-ms" id="latency-ms" title="Total audio look-ahead">' + esc(lat) + " ms</span>" +
      '<button type="button" data-act="latency-up" aria-label="More audio delay">+</button>' +
      '<label class="vol-row">Volume <input id="volume" type="range" min="0" max="100" step="5" value="' +
      esc(vol) + '" data-act="volume"></label>' +
      "</div>";
  }

  function starRow(stars, id, opts) {
    var n = Math.max(0, Math.min(3, Number(stars) || 0));
    var reveal = !!(opts && opts.reveal);
    var i;
    var glyphs = "";
    for (i = 1; i <= 3; i++) {
      glyphs += '<span class="star' + (i <= n ? " is-on" : " is-off") +
        (reveal && i <= n ? " is-reveal" : "") +
        '" data-i="' + i + '" aria-hidden="true">' +
        (i <= n ? "★" : "☆") + "</span>";
    }
    return '<span class="star-row' + (reveal ? " is-reveal-row" : "") +
      '" id="' + (id || "score-stars") + '" data-stars="' + n +
      '" aria-label="' + n + " of 3 stars" + '">' + glyphs + "</span>";
  }

  function gradePill(grade, id) {
    var g = String(grade || "");
    if (!g) return "";
    return '<span class="grade-pill" id="' + (id || "score-grade") +
      '" data-grade="' + esc(g) + '" aria-label="Grade ' + esc(g) + '">' +
      esc(g) + "</span>";
  }

  function passLabel() {
    return "Passed";
  }

  function frac(hit, need) {
    if (!need) return "—";
    return (hit || 0) + "/" + need;
  }

  function catRow(id, ico, label, stars, hit, need, countId) {
    var scored = stars != null;
    var html = '<li class="cat-row" id="' + id + '" data-cat="' + esc(label.toLowerCase()) +
      '" data-stars="' + (scored ? stars : "") + '">';
    html += '<span class="cat-ico" aria-hidden="true">' + ico + "</span>";
    html += '<span class="cat-label">' + esc(label) + "</span>";
    html += scored ? starRow(stars, id + "-stars") : '<span class="star-row cat-na" aria-hidden="true">—</span>';
    html += '<span class="cat-count"' + (countId ? ' id="' + countId + '"' : "") + ">" +
      frac(hit, need) + "</span>";
    html += '<span class="sr-only">' + (scored ? stars + " of 3 stars" : "") + "</span>";
    return html + "</li>";
  }

  function reportBlock(s) {
    if (!s.report) return s.endText ? '<p class="end-line">' + esc(s.endText) + "</p>" : "";
    var r = s.report;
    var seq = r.sequence || s.sequence || {};
    var miss = (r.miss || 0) + (r.extra || 0);
    var unitDone = !!(r.unitFinished && !r.failed);
    var deferredPass = !!(!r.failed && r.deferred && r.passProgress);
    var starsN = Math.max(0, Math.min(3, Number(r.stars) || 0));
    var lessonPass = !!(!r.failed && starsN >= 1 && !unitDone && !deferredPass);
    var grade = r.grade || (global.DrumScore && global.DrumScore.letterGrade
      ? global.DrumScore.letterGrade(r.composite) : "");
    var html = '<div class="report" id="report" data-sequence="' + esc(seq.status || "") + '"' +
      ' data-stars="' + starsN + '"' +
      (grade ? ' data-grade="' + esc(grade) + '"' : "") +
      (r.unlockedUnit ? ' data-unlock="1"' : "") +
      (unitDone ? ' data-unit-complete="1"' : "") +
      (lessonPass ? ' data-lesson-pass="1"' : "") +
      (deferredPass ? ' data-pass-progress="1"' : "") +
      (starsN >= 1 ? ' data-star-reveal="1"' : "") + ">";
    if (r.pathLabel) {
      html += '<p class="path-crumb" id="path-crumb">' + esc(r.pathLabel) + "</p>";
    }
    if (deferredPass) {
      html += '<div class="pass-progress" id="pass-progress" role="status">';
      html += '<p class="celebrate-kicker">Almost locked in</p>';
      html += '<p class="pass-progress-label">' + esc(r.passProgress.label) + "</p>";
      html += "</div>";
    }
    if (unitDone) {
      html += '<div class="celebrate celebrate-unit" id="celebrate-unit" role="status">';
      html += '<span class="celebrate-burst" aria-hidden="true"></span>';
      html += '<span class="celebrate-ribbon" aria-hidden="true"></span>';
      html += journeyBuddy("celebrate", "");
      html += companionBadge();
      html += '<p class="celebrate-kicker">Unit complete</p>';
      html += "<h2 class=\"celebrate-title\">Unit " + esc(r.unitFinished.id) + " · " +
        esc(r.unitFinished.title) + "</h2>";
      html += '<p class="celebrate-lede">Savor it — then continue or pause.</p>';
      if (r.unitProgress) {
        html += '<div class="celebrate-meter" role="progressbar" aria-valuemin="0" aria-valuemax="' +
          esc(r.unitProgress.total) + '" aria-valuenow="' + esc(r.unitProgress.done) +
          '" aria-label="Unit progress">';
        html += '<span class="celebrate-meter-fill is-full" style="--fill-scale:1"></span>';
        html += "</div>";
        html += '<span class="celebrate-meter-label">' + esc(r.unitProgress.done) + " of " +
          esc(r.unitProgress.total) + " " + passLabel() + "</span>";
      }
      html += "</div>";
    } else if (lessonPass) {
      html += '<div class="celebrate celebrate-lesson" id="celebrate-lesson" role="status">';
      html += '<span class="celebrate-burst" aria-hidden="true"></span>';
      if (starsN >= 2) html += '<span class="celebrate-sparkle" aria-hidden="true"></span>';
      if (starsN >= 3) html += '<span class="celebrate-confetti" aria-hidden="true"></span>';
      html += journeyBuddy("cheer", "");
      html += companionBadge();
      html += '<p class="celebrate-kicker">' +
        (starsN >= 3 ? "Gold clear" : starsN >= 2 ? "Silver clear" : "Passed!") + "</p>";
      if (r.unitProgress) {
        html += '<div class="celebrate-meter" role="progressbar" aria-valuemin="0" aria-valuemax="' +
          esc(r.unitProgress.total) + '" aria-valuenow="' + esc(r.unitProgress.done) +
          '" aria-label="Unit progress">';
        html += '<span class="celebrate-meter-fill" style="--fill-scale:' +
          esc((Number(r.unitProgress.pct) || 0) / 100) + '"></span>';
        html += "</div>";
        html += '<span class="celebrate-meter-label">' + esc(r.unitProgress.done) + " of " +
          esc(r.unitProgress.total) + " " + passLabel() + "</span>";
      }
      html += "</div>";
    }
    html += '<div class="report-head">';
    html += starRow(r.stars, "score-stars", { reveal: starsN >= 1 });
    html += gradePill(grade, "score-grade");
    html += '<span class="score-line" id="score-composite">' + esc(r.composite) + "%</span>";
    html += '<span class="hit-miss" id="score-hits" aria-label="' +
      (r.landed || 0) + " hits, " + miss + ' misses">';
    html += '<span class="hit-ico" aria-hidden="true">✓</span><span id="score-hit-n">' + (r.landed || 0) + "</span>";
    html += '<span class="miss-ico" aria-hidden="true">✕</span><span id="score-miss-n">' + miss + "</span>";
    html += "</span></div>";
    if (r.tier || r.xpGain || r.unlockedUnit || r.unlockedReward) {
      html += '<div class="reward-strip" id="reward-strip" role="status">';
      if (r.tier) {
        html += '<span class="stamp stamp-' + esc(r.tier) + '" id="reward-tier">' +
          esc(r.tier) + "</span>";
      }
      if (r.xpGain) {
        html += '<span class="xp-gain" id="reward-xp">+' + esc(r.xpGain) + " XP</span>";
      }
      if (r.unlockedUnit) {
        html += '<span class="unlock-toast" id="reward-unlock">Unit ' +
          esc(r.unlockedUnit.id) + " open · " + esc(r.unlockedUnit.title) +
          (r.unlockedReward ? " · " + esc(r.unlockedReward) : "") + "</span>";
      }
      html += "</div>";
    }
    html += '<ul class="score-subs cat-board" id="score-subs">';
    html += catRow("score-timing", "♪", "Timing", r.timingStars, r.landed, r.need, "score-notes");
    html += catRow("stick-line", "⇄", "Sticking", r.stickStars, r.stickHit, r.stickNeed, "score-stick");
    html += catRow("dyn-line", "𝑓", "Dynamics", r.dynStars, r.dynHit, r.dynNeed, "score-dyn");
    html += "</ul>";
    if (r.failed || deferredPass) {
      html += mascotWrap("encourage", "mascot-retry");
      html += '<button type="button" id="again" class="btn-primary" data-act="start">' +
        (deferredPass ? "Again — lock it in" : "Again") + "</button>";
      if (seq.status === "next" && seq.nextTitle) {
        html += '<button type="button" id="next" class="btn-secondary" data-act="next">Next: ' +
          esc(seq.nextTitle) + "</button>";
      } else if (seq.status === "finale") {
        html += '<button type="button" id="next" class="btn-secondary" data-act="next">Unit complete · Journey</button>';
      } else if (seq.status === "complete") {
        html += '<button type="button" id="next" class="btn-secondary" data-act="patterns">Sequence complete</button>';
      }
    } else if (unitDone) {
      html += '<div class="unit-gate" id="unit-gate">';
      if (r.unlockedUnit || (seq.status === "next" && seq.nextId)) {
        var contLabel = r.unlockedUnit
          ? ("Continue to Unit " + r.unlockedUnit.id)
          : ("Continue to Unit " + (seq.nextUnit != null ? seq.nextUnit : "") );
        if (!r.unlockedUnit && seq.nextTitle) contLabel = "Continue: " + seq.nextTitle;
        html += '<button type="button" id="next" class="btn-primary is-unlock" data-act="next">' +
          esc(contLabel) + "</button>";
      }
      html += '<button type="button" id="pause-journey" class="btn-secondary" data-act="pause-journey">' +
        "Pause / Back to Journey</button>";
      html += "</div>";
    } else if (seq.status === "next") {
      var nextLabel = "Next: " + (seq.nextTitle || "next lesson");
      if (r.opensUnit != null && seq.nextUnit === r.opensUnit) {
        nextLabel = "Open Unit " + r.opensUnit + ": " + (seq.nextTitle || "");
      } else if (r.unlockedUnit && seq.nextUnit === r.unlockedUnit.id) {
        nextLabel = "Open Unit " + r.unlockedUnit.id + ": " + (seq.nextTitle || r.unlockedUnit.title);
      }
      html += '<button type="button" id="next" class="btn-primary' +
        (r.unlockedUnit && seq.nextUnit === r.unlockedUnit.id ? " is-unlock" : "") +
        '" data-act="next">' + esc(nextLabel) + "</button>";
    } else if (seq.status === "finale") {
      html += '<button type="button" id="next" class="btn-primary is-unlock" data-act="next">Unit complete · Journey</button>';
    } else if (seq.status === "complete") {
      html += '<button type="button" id="next" data-act="patterns">Sequence complete</button>';
    }
    html += '<button type="button" class="history-link" id="report-history" data-act="lesson-history">Previous results</button>';
    html += '<details class="report-details" id="report-details">';
    html += '<summary id="details-toggle">Details</summary>';
    html += '<div class="details-body" id="details-body">';
    if (r.tts) html += '<p class="tts-line" id="score-tts">' + esc(r.tts) + "</p>";
    if (r.landedLine) html += '<p class="detail-line" id="score-notes-words">' + esc(r.landedLine) + "</p>";
    if (r.stickLine) html += '<p class="detail-line">' + esc(r.stickLine) + "</p>";
    if (r.dynLine) html += '<p class="detail-line">' + esc(r.dynLine) + "</p>";
    if (r.tip) html += '<p class="tip">' + esc(r.tip) + "</p>";
    html += "</div></details>";
    html += "</div>";
    return html;
  }

  function barText(s) {
    var total = global.DrumStaff.measureCount(s.totalBeats);
    var bar = (s.page || 0) + 1;
    if (bar > total) bar = total;
    if (bar < 1) bar = 1;
    return "Bar " + bar + " / " + total;
  }

  function nativeFullscreenAvailable() {
    var el = global.document && document.documentElement;
    return !!(el && (el.requestFullscreen || el.webkitRequestFullscreen || el.webkitRequestFullScreen));
  }

  function isFullscreen() {
    try {
      if (document.fullscreenElement || document.webkitFullscreenElement) return true;
    } catch (e) {}
    return !!(document.documentElement && document.documentElement.classList.contains("is-fs-fallback"));
  }

  function refreshFsButton() {
    var on = isFullscreen();
    try {
      document.documentElement.setAttribute("data-fs", on ? "1" : "0");
      document.documentElement.classList.toggle("is-fullscreen", on);
    } catch (e) {}
    function paint(btn, fullLabel, shortLabel) {
      if (!btn) return;
      btn.setAttribute("aria-pressed", on ? "true" : "false");
      btn.textContent = on ? (fullLabel || "Exit") : (shortLabel || "Full");
      btn.setAttribute("aria-label", on ? "Exit fullscreen" : "Enter fullscreen");
    }
    paint(document.getElementById("fs-toggle"), "Exit", "Full");
    paint(document.getElementById("fs-toggle-menu"), "Exit full screen", "Full screen");
  }

  function unitPicker(ctx) {
    var journey = ctx.journey || { xp: 0, streak: 0, tiers: {} };
    var band = ctx.state.band;
    var units = (global.DrumJourney && global.DrumJourney.unitsForBand)
      ? global.DrumJourney.unitsForBand(band)
      : ((global.DrumJourney && global.DrumJourney.UNITS) || []);
    var html = '<div class="unit-picker" id="unit-picker">';
    html += '<p class="journey-stats">' + esc(global.DrumJourney ? global.DrumJourney.statsLine(journey) : "") + "</p>";
    units.forEach(function (unit) {
      var open = ctx.state.unitOpen === unit.id;
      var unlocked = !global.DrumJourney || global.DrumJourney.unitUnlocked(journey, unit.id, band);
      html += '<button type="button" class="unit-btn" data-act="' + (unlocked ? "unit" : "unit-gate") +
        '" data-unit="' + unit.id + '" aria-expanded="' + (open ? "true" : "false") + '">' +
        "<strong>Unit " + unit.id + " · " + esc(unit.title) + "</strong>" +
        "<small>" + (unlocked
          ? esc(unit.blurb)
          : esc(global.DrumJourney && global.DrumJourney.gateHint
            ? global.DrumJourney.gateHint(unit.id)
            : "Finish the unit before this")) + "</small></button>";
      if (open && unlocked) {
        var items = (global.DrumJourney && global.DrumJourney.itemsForUnit)
          ? global.DrumJourney.itemsForUnit(unit.id, band)
          : ((ctx.groups && ctx.groups.units && ctx.groups.units[unit.id]) || []);
        items.forEach(function (ex) {
          var tier = (journey.tiers && journey.tiers[ex.id]) || "";
          var stamp = tier
            ? '<span class="stamp stamp-' + esc(tier) + '">' +
              esc(tier) + "</span>"
            : "";
          html += '<button type="button" class="line-btn" data-act="pick-line" data-id="' + esc(ex.id) + '">' +
            lessonIcon(ex.id) +
            '<span class="line-btn-body"><strong>' + esc(ex.title) + "</strong>" + stamp +
            "<small>" + esc(ex.bpm) + " BPM · Gold at " + esc(ex.bpmTarget || ex.bpm) +
            "</small></span></button>";
        });
      }
    });
    html += "</div>";
    return html;
  }

  function menuDrawer(ctx) {
    var s = ctx.state;
    var pressed = ctx.muted ? "true" : "false";
    var mute = ctx.muted ? "Sound off" : "Sound on";
    var band = esc(ctx.bandLabels[s.band] || "Band");
    var open = s.menuOpen ? " is-open" : "";
    var fsOn = isFullscreen();
    var html = '<div class="menu-backdrop" data-act="menu-close"' + (s.menuOpen ? "" : " hidden") + "></div>";
    html += '<div id="menu-drawer" class="menu-drawer' + open + '" role="dialog" aria-label="Practice menu"' +
      (s.menuOpen ? "" : " hidden") + ">";
    html += '<div class="menu-head"><p>Menu</p><button type="button" data-act="menu-close">Close</button></div>';
    html += '<div data-hs-pwa-slot class="hs-pwa-slot"></div>';
    html += '<button type="button" id="journey-menu" class="journey-menu-btn" data-act="journey">Snare Journey</button>';
    html += '<button type="button" id="patterns" data-act="patterns">Patterns and units</button>';
    html += '<button type="button" data-act="lineup">Audio delay</button>';
    html += '<button type="button" id="fs-toggle-menu" class="fs-btn" data-act="fullscreen" aria-pressed="' +
      (fsOn ? "true" : "false") + '" aria-label="' + (fsOn ? "Exit fullscreen" : "Enter fullscreen") + '">' +
      (fsOn ? "Exit full screen" : "Full screen") + "</button>";
    html += '<details class="menu-fold" id="menu-settings"' + (s.practiceOpen ? " open" : "") + ">" +
      '<summary id="practice">Settings</summary>' +
      audioStatusButton(false, "audio-status") +
      '<button type="button" id="mute" data-act="mute" aria-pressed="' + pressed + '">' + mute + "</button>" +
      '<button type="button" id="band" data-act="band">' + band + "</button>" +
      buddyMenuButton() +
      metroBar(ctx) +
      practiceTray(ctx) +
      '<button type="button" id="motion" data-act="motion" aria-pressed="' +
      (s.motionBoost ? "true" : "false") + '">' +
      (s.motionBoost ? "Motion boost on" : "Motion boost off") + "</button>" +
      "</details>";
    html += '<details class="menu-fold" id="menu-units">' +
      "<summary>Units</summary>" + unitPicker(ctx) + "</details>";
    html += '<details class="menu-fold" id="menu-extras">' +
      "<summary>Extras</summary>" +
      '<div class="load-row">' +
      '<label class="file-btn">Load audio<input type="file" accept="audio/*" data-act="song-audio" class="sr-file"></label>' +
      '<label class="file-btn">Load chart<input type="file" accept="application/json,.json" data-act="song-chart" class="sr-file"></label>' +
      "</div>";
    if (s.importMsg) html += '<p class="lede" id="import-msg">' + esc(s.importMsg) + "</p>";
    html += "</details>";
    html += "</div>";
    return html;
  }

  function playChrome(ctx) {
    var s = ctx.state;
    var ex = s.exercise;
    var startLabel = (s.phase === "run" || s.phase === "demo")
      ? "Stop"
      : (s.phase === "done" ? "Again" : "Start");
    var pulseClass = "metro-pulse";
    if (s.pulseOn) pulseClass += " is-on";
    if (s.pulseAccent) pulseClass += " is-accent";
    var path = global.DrumJourney && global.DrumJourney.pathMeta
      ? global.DrumJourney.pathMeta(ex, s.band)
      : null;
    var passNote = ctx.passNote;
    var pill = "";
    var fsOn = isFullscreen();
    var tip = s.fsTip
      ? '<p id="fs-tip" class="fs-tip" role="status">' + esc(s.fsTip) + "</p>"
      : '<p id="fs-tip" class="fs-tip" role="status" hidden></p>';
    return '<div class="play-chrome">' +
      '<button type="button" id="menu" class="menu-btn" data-act="menu" aria-expanded="' +
      (s.menuOpen ? "true" : "false") + '" aria-controls="menu-drawer" aria-label="Open menu">' +
      '<span aria-hidden="true"></span><span aria-hidden="true"></span><span aria-hidden="true"></span>' +
      "</button>" +
      '<div class="chrome-title">' +
      (ex && ex.id ? lessonChip(ex.id) : "") +
      '<h1 class="chart-title"><span>' + esc(ex.title) + "</span><span>" + esc(s.bpm || ex.bpm) + " BPM</span></h1>" +
      (path && path.label
        ? '<p class="path-crumb chrome-path" id="chrome-path">' + esc(path.label) + "</p>"
        : "") +
      (ex.bpmTarget || ex.bpm
        ? '<p class="tempo-target" id="tempo-target">Gold at ' +
          esc(ex.bpmTarget || ex.bpm) + " BPM</p>"
        : "") +
      (passNote
        ? '<p class="pass-note" id="pass-note" role="status">' + esc(passNote.label) + "</p>"
        : "") +
      '<p id="bar-indicator" class="bar-indicator">' +
      '<span id="metro-pulse" class="' + pulseClass + '" aria-hidden="true"></span>' +
      '<span data-bar-text>' + esc(barText(s)) + "</span></p>" +
      "</div>" +
      '<button type="button" class="btn-primary" id="start" data-act="start">' + startLabel + "</button>" +
      (function () {
        var prog = global.DrumJourney && global.DrumJourney.pathProgress && ctx.journey
          ? global.DrumJourney.pathProgress(ctx.journey, s.band)
          : null;
        if (!prog || !prog.total) return "";
        return topMeter(prog.done, prog.total, prog.pct, "Lesson path");
      })() +
      '<div class="chrome-tools">' +
      '<button type="button" id="journey-open" class="journey-pill" data-act="journey" aria-label="Open Snare Journey">Journey</button>' +
      (audioLocked() ? audioStatusButton(true, "audio-status-chrome") : pill) +
      '<button type="button" id="fs-toggle" class="fs-btn" data-act="fullscreen" aria-pressed="' +
      (fsOn ? "true" : "false") + '" aria-label="' + (fsOn ? "Exit fullscreen" : "Enter fullscreen") + '">' +
      (fsOn ? "Exit" : "Full") + "</button>" +
      "</div></div>" + tip;
  }

  function lessonHistoryCount(ctx, lessonId) {
    if (!lessonId) return 0;
    var hist = ctx.historyAll || ctx.history || { recent: [] };
    if (global.DrumHistory && global.DrumHistory.countForLesson) {
      return global.DrumHistory.countForLesson(hist, lessonId);
    }
    return ((hist.recent || []).filter(function (r) { return r && r.id === lessonId; })).length;
  }

  function lessonHistoryLink(ctx) {
    var s = ctx.state;
    var ex = s.exercise;
    if (!ex || ex.id === "import") return "";
    if (s.phase === "run" || s.phase === "demo" || s.phase === "done") return "";
    if (lessonHistoryCount(ctx, ex.id) < 1) return "";
    return '<button type="button" class="history-link lesson-history" id="lesson-history" data-act="lesson-history">' +
      "Previous results</button>";
  }

  function playStage(ctx) {
    var s = ctx.state;
    var ex = s.exercise;
    var kind = ex.kind ? ' data-kind="' + esc(ex.kind) + '"' : "";
    var liveHidden = s.phase !== "run" || !(s.liveTiming || s.liveDyn);
    var tLabel = (global.DrumScore && global.DrumScore.timingLiveLabel)
      ? global.DrumScore.timingLiveLabel(s.liveTiming) : (s.liveTiming || "");
    var dLabel = (global.DrumScore && global.DrumScore.dynLiveLabel)
      ? global.DrumScore.dynLiveLabel(s.liveDyn) : "";
    var blurb = s.phase === "done" ? "" : '<p class="blurb">' + esc(ex.blurb) + "</p>";
    var hear = "";
    if (ex.id !== "import" && s.phase !== "run" && s.phase !== "done") {
      hear = '<button type="button" id="hear-example" class="hear-example-quiet" data-act="hear-example"' +
        ' aria-label="' + (s.phase === "demo"
          ? "Stop example"
          : "Hear example once. Hearing it means two Silver-plus passes to lock the lesson.") + '">' +
        (s.phase === "demo" ? "Stop example" : "Hear example") + "</button>";
    }
    var chart = blurb +
      '<div class="live-strip" id="live-strip">' +
      '<div id="live-hud" class="live-hud"' + (liveHidden ? " hidden" : "") + ' role="status">' +
      '<p id="live-timing" class="live-chip live-timing" data-state="' + esc((s.liveTiming || "").toLowerCase()) + '">' +
      esc(tLabel || "Note") + "</p>" +
      '<p id="live-dyn" class="live-chip live-dyn" data-state="' + esc(s.liveDyn || "") + '"' +
      ' data-want="' + esc(s.liveWant || "") + '" data-got="' + esc(s.liveGot || "") + '"' +
      (s.liveDyn || s.liveWant || s.liveGot ? "" : " hidden") + ">" +
      '<span class="dyn-pair">' +
      '<span class="dyn-want" id="live-dyn-want">' + esc((s.liveWant || "·").toLowerCase()) + "</span>" +
      '<span class="dyn-sep" aria-hidden="true">→</span>' +
      '<span class="dyn-got" id="live-dyn-got">' + esc((s.liveGot || "·").toLowerCase()) + "</span>" +
      "</span>" +
      '<span class="dyn-word" id="live-dyn-word">' + esc(dLabel || "Volume") + "</span>" +
      "</p>" +
      "</div></div>" +
      '<div class="staff-view">' +
      '<p id="streak" class="streak" hidden></p>' +
      '<p id="count" class="count" aria-hidden="true"></p>' +
      '<div class="staff-stack" id="staff-stack">' +
      '<div id="staff-host"></div>' +
      '<aside id="next-preview" class="staff-preview is-foot-only" aria-label="Page turn footer">' +
      '<div class="sheet-foot" id="sheet-foot">' +
      '<p class="preview-label" id="preview-label">Next page</p>' +
      hear +
      "</div>" +
      '<div id="preview-host" hidden></div></aside></div></div>';
    var pane = s.phase === "done" ? reportBlock(s) + chart : chart + reportBlock(s);
    var testBuddy = (s.testOutUnit != null && s.phase !== "run" && s.phase !== "demo" && s.phase !== "done")
      ? mascotWrap("wave", "mascot-testout")
      : "";
    return '<div class="stage play-stage"' + kind + ">" +
      playChrome(ctx) +
      menuDrawer(ctx) +
      testBuddy +
      '<section class="staff-pane" aria-label="Snare chart">' +
      lessonHistoryLink(ctx) +
      pane +
      "</section>" +
      dualPads() +
      "</div>";
  }

  function pickStage(ctx) {
    var buttons = ["baby", "toddler", "preschool", "early", "primary", "upper"].map(function (band) {
      var label = { baby: "Baby", toddler: "Toddler", preschool: "Preschool", early: "Early", primary: "Primary", upper: "Upper" }[band];
      return '<button type="button" class="band-btn" data-act="pick-band" data-band="' + band + '">' +
        esc(label) + "</button>";
    }).join("");
    return '<div class="stage"><div class="sheet" id="bands">' +
      audioStatusButton(false, "audio-status") +
      "<h1>Choose a band</h1>" +
      '<p class="lede">Pick who is playing. The drum line changes with the band.</p>' +
      buttons +
      "</div></div>";
  }

  function lineButtons(items, stamps, mastery, journey, band) {
    mastery = mastery || {};
    journey = journey || { tiers: {} };
    return items.map(function (ex) {
      var locked = global.DrumJourney && global.DrumJourney.isJourneyLocked
        ? global.DrumJourney.isJourneyLocked(ex, band, journey)
        : false;
      var stamp = stamps[ex.id] ? '<span class="stamp">Stamp</span>' : "";
      var mark = mastery[ex.id] && mastery[ex.id].mark
        ? '<span class="stamp stamp-mark">' + esc(mastery[ex.id].mark) + "</span>"
        : "";
      var tierName = journey.tiers && journey.tiers[ex.id];
      var tier = tierName
        ? '<span class="stamp stamp-' + esc(tierName) + '">' +
          esc(tierName) + "</span>"
        : "";
      var note = locked
        ? "Practice · journey gated"
        : (esc(ex.bpm) + " BPM · Gold at " + esc(ex.bpmTarget || ex.bpm));
      return '<button type="button" class="line-btn' + (locked ? " is-practice" : "") +
        '" data-act="pick-line" data-id="' + esc(ex.id) + '">' +
        lessonIcon(ex.id) +
        '<span class="line-btn-body"><strong>' + esc(ex.title) + "</strong>" +
        stamp + mark + tier +
        "<small>" + note + "</small></span></button>";
    }).join("");
  }

  function section(title, items, stamps, mastery, journey, band) {
    if (!items || !items.length) return "";
    return "<h2>" + esc(title) + "</h2>" + lineButtons(items, stamps, mastery, journey, band);
  }

  function patternStage(ctx) {
    var stamps = ctx.stamps || {};
    var mastery = ctx.mastery || {};
    var journey = ctx.journey || {};
    var band = ctx.state.band;
    var g = ctx.groups || { line: ctx.lines, rudiment: [], lesson: [], song: [], units: [] };
    var all = (global.DrumCatalog && global.DrumCatalog.forBand)
      ? global.DrumCatalog.forBand(band)
      : [];
    var timeLines = all.filter(function (ex) { return ex.track === "time"; });
    var sideLines = all.filter(function (ex) { return ex.optional || ex.track === "side" || ex.track === "demo"; });
    var songs = (g.lesson || []).filter(function (ex) {
      return ex.unit == null && ex.unitFinale == null && !ex.track && !ex.optional;
    });
    var load = '<div class="load-row">' +
      '<label class="file-btn">Load audio<input type="file" accept="audio/*" data-act="song-audio" class="sr-file"></label>' +
      '<label class="file-btn">Load chart<input type="file" accept="application/json,.json" data-act="song-chart" class="sr-file"></label>' +
      "</div>" +
      (ctx.state.importMsg ? '<p class="lede" id="import-msg">' + esc(ctx.state.importMsg) + "</p>" : "");
    var unitSections = "";
    var units = (global.DrumJourney && global.DrumJourney.unitsForBand)
      ? global.DrumJourney.unitsForBand(band)
      : ((global.DrumJourney && global.DrumJourney.UNITS) || []);
    units.forEach(function (unit) {
      var items = (global.DrumJourney && global.DrumJourney.itemsForUnit)
        ? global.DrumJourney.itemsForUnit(unit.id, band)
        : ((g.units && g.units[unit.id]) || []);
      unitSections += section("Unit " + unit.id + " · " + unit.title, items, stamps, mastery, journey, band);
    });
    return '<div class="stage"><div class="sheet">' +
      audioStatusButton(false, "audio-status") +
      '<button type="button" id="back" data-act="back">Back to the drum</button>' +
      '<button type="button" data-act="lineup">Audio delay</button>' +
      "<h1>Set list</h1>" +
      '<p class="journey-stats">' + esc(global.DrumJourney ? global.DrumJourney.statsLine(journey) : "") + "</p>" +
      '<p class="lede">Set list is free practice. Snare Journey gates the path.</p>' +
      section("Shed lines", g.line, stamps, mastery, journey, band) +
      unitSections +
      section("Table of Time", timeLines, stamps, mastery, journey, band) +
      section("Side lessons", sideLines, stamps, mastery, journey, band) +
      section("Song lessons", songs, stamps, mastery, journey, band) +
      section("Play-along", g.song, stamps, mastery, journey, band) +
      "<h2>Load a song</h2>" +
      '<p class="lede">Audio and a chart stay on this phone. Nothing is sent away.</p>' +
      load +
      "<blockquote><p>Make a joyful noise unto the LORD, all ye lands.</p><cite>Psalm 100:1, KJV</cite></blockquote>" +
      "</div></div>";
  }

  function latencyParts(state) {
    var reported = 0;
    var manual = Math.round(Number(state.latencyMs) || 0);
    var total = lookAheadDisplayMs(state);
    if (global.__drums && typeof global.__drums.reportedLatencyMs === "function") {
      reported = global.__drums.reportedLatencyMs();
    }
    if (global.__drums && typeof global.__drums.manualLatencyMs === "function") {
      manual = global.__drums.manualLatencyMs();
    }
    return { reported: reported, manual: manual, total: total };
  }

  function lineupStage(ctx) {
    var save = ctx.state.lineupMs == null ? "" :
      '<button type="button" class="btn-primary" data-act="save-lineup">Save audio delay</button>';
    var parts = latencyParts(ctx.state);
    var motion = ctx.state.motionBoost ? "true" : "false";
    return '<div class="stage lineup-stage">' +
      '<div class="sheet">' +
      audioStatusButton(false, "audio-status") +
      '<button type="button" id="back" data-act="back">Back to the drum</button>' +
      "<h1>Audio delay</h1>" +
      "<p class=\"lede\">Bluetooth and headphones often lag behind the screen. Tap along to eight clicks to measure a manual delay for this output.</p>" +
      '<p class="end-line" id="lineup-msg">' + esc(ctx.state.lineupMsg) + "</p>" +
      '<p class="lede" id="latency-readout">Device ' + esc(parts.reported) +
      " ms · Manual " + esc(parts.manual) + " ms · Total " + esc(parts.total) + " ms</p>" +
      '<button type="button" class="btn-primary" id="lineup-go" data-act="lineup-go">Hear the clicks</button>' +
      save +
      '<button type="button" data-act="reset-audio-delay">Reset manual delay</button>' +
      '<h2>Manual delay</h2>' +
      '<p class="lede">Total look-ahead = device latency + this manual delay. The playhead and tap windows use the total.</p>' +
      '<div class="latency-row">' +
      '<label for="latency-slider">Audio delay</label>' +
      '<input id="latency-slider" type="range" min="-250" max="250" step="5" value="' + esc(parts.manual) +
      '" data-act="latency-slider" aria-valuemin="-250" aria-valuemax="250" aria-valuenow="' + esc(parts.manual) + '">' +
      '<span id="latency-slider-ms">' + esc(parts.manual) + " ms</span>" +
      "</div>" +
      '<button type="button" id="motion" data-act="motion" aria-pressed="' + motion + '">' +
      (ctx.state.motionBoost ? "Motion boost on" : "Motion boost off") + "</button>" +
      '<p class="lede">Motion boost uses this phone’s shake, if allowed. The top of each pad is loud. The bottom is quiet.</p>' +
      "</div>" +
      dualPads() +
      "</div>";
  }

  function guestOpts(guest) {
    if (!guest) return undefined;
    return { guest: guest };
  }

  function guestForUnit(unitId) {
    if (global.DrumJourney && global.DrumJourney.guestForUnit) {
      return global.DrumJourney.guestForUnit(unitId) || "";
    }
    return "";
  }

  function poseForUnit(unitId) {
    if (global.DrumJourney && global.DrumJourney.poseForUnit) {
      return global.DrumJourney.poseForUnit(unitId) || "woodpecker-listening";
    }
    return "woodpecker-listening";
  }

  function guestForItem(item) {
    if (global.DrumJourney && global.DrumJourney.guestForItem) {
      return global.DrumJourney.guestForItem(item) || "";
    }
    return "";
  }

  function mascotWrap(pose, extra, guest) {
    if (global.DrumMascot && global.DrumMascot.wrap) {
      var opts = guest && typeof guest === "object" ? guest : guestOpts(guest);
      return global.DrumMascot.wrap(pose, extra, opts);
    }
    return "";
  }

  var BUDDY_APP = "drums";
  var BUDDY_LEAD = "woodpecker";
  var BUDDY_NAMES = {
    woodpecker: "Woodpecker",
    "palm-cockatoo": "Palm Cockatoo",
    "kangaroo-rat": "Kangaroo Rat"
  };

  function buddySitSrc(id) {
    if (!global.DrumMascot) return "";
    if (!id || id === BUDDY_LEAD) return global.DrumMascot.poseSrc("sit");
    return global.DrumMascot.guestSrc ? global.DrumMascot.guestSrc(id, "sit") : "";
  }

  function buddyRoster() {
    if (!global.HSBuddy || !global.DrumMascot) return [];
    var guests = Object.keys(global.DrumMascot.GUESTS || {}).map(function (id) {
      return {
        id: id,
        label: BUDDY_NAMES[id] || id,
        defaultName: BUDDY_NAMES[id] || id,
        sitSrc: buddySitSrc(id)
      };
    });
    return global.HSBuddy.makeRoster(
      {
        id: BUDDY_LEAD,
        label: BUDDY_NAMES[BUDDY_LEAD],
        defaultName: BUDDY_NAMES[BUDDY_LEAD],
        sitSrc: buddySitSrc(BUDDY_LEAD)
      },
      guests
    );
  }

  function journeyPick() {
    if (!global.HSBuddy || !global.DrumMascot) {
      return { characterId: BUDDY_LEAD, name: BUDDY_NAMES[BUDDY_LEAD], isLead: true };
    }
    return global.HSBuddy.resolve(BUDDY_APP, buddyRoster(), BUDDY_LEAD);
  }

  function journeyBuddy(pose, extra) {
    var pick = journeyPick();
    if (pick.isLead) return mascotWrap(pose, extra);
    return mascotWrap(pose, extra, { guest: pick.characterId });
  }

  function companionBadge() {
    if (!global.HSBuddy || !global.DrumMascot) return "";
    var pick = journeyPick();
    return global.HSBuddy.badgeHTML({
      src: buddySitSrc(pick.characterId),
      name: pick.name,
      alt: pick.name,
      kicker: "Journey buddy"
    });
  }

  var buddyRedraw = null;
  function setBuddyRedraw(fn) {
    buddyRedraw = fn;
  }

  function openBuddyPicker() {
    if (!global.HSBuddy || !global.DrumMascot) return;
    global.HSBuddy.openSheet({
      appId: BUDDY_APP,
      roster: buddyRoster(),
      leadId: BUDDY_LEAD,
      cssHref: new URL("../kit/buddy-picker.css", global.location.href).href,
      onSave: function () {
        if (typeof buddyRedraw === "function") buddyRedraw();
      }
    });
  }

  function buddyMenuButton() {
    if (!global.HSBuddy) return "";
    return global.HSBuddy.menuButtonHTML("drums-buddy-pick", "Pick your character");
  }

  function buddyGreetingCTA() {
    if (!global.HSBuddy) return "";
    return global.HSBuddy.greetingCTAHTML("drums-buddy-greet");
  }

  /* Journey HUD / node badges: transparent UI PNGs (no SVG/emoji icons on the map). */
  var SCREEN_POSES = {
    onboardHello: "woodpecker-bowing",
    onboardGoal: "woodpecker-stretching",
    onboardSkill: "woodpecker-nodding-beat",
    journeyIntro: "woodpecker-marching",
    gate: "woodpecker-tuning",
    grooveCheck: "woodpecker-reading-chart",
    history: "woodpecker-resting-perch"
  };

  /* Catalog + journey lesson ids with shipped assets/lessons/<id>.png stills (71). */
  var LESSON_ART = {
    "accent-grid": 1, "after-one": 1, "backbeat-door": 1, "bucks": 1, "buzz-eights": 1,
    "double-drag-paradiddle": 1, "double-drag-tap": 1, "double-paradiddle": 1,
    "double-ratamacue": 1, "double-stroke": 1, "drag": 1, "drag-paradiddle": 1,
    "eleven-stroke": 1, "fifteen-stroke": 1, "five-stroke": 1, "flam": 1,
    "flam-accent": 1, "flam-paradiddle": 1, "flam-paradiddle-diddle": 1, "flam-tap": 1,
    "flamacue": 1, "four-bar-house": 1, "four-steady": 1, "ghost-hall": 1,
    "grip-matched": 1, "grip-traditional": 1, "how-to-dynamics": 1, "how-to-hands": 1,
    "how-to-ready": 1, "inverted-paradiddle": 1, "lesson-25": 1, "little-pairs": 1,
    "long-short": 1, "nine-stroke": 1, "paradiddle": 1, "paradiddle-diddle": 1,
    "porch-light": 1, "quiet-middle": 1, "roll-groove-check": 1, "seven-stroke": 1,
    "seventeen-stroke": 1, "shed-line": 1, "single-drag-tap": 1, "single-ratamacue": 1,
    "single-stroke": 1, "single-stroke-four": 1, "single-stroke-seven": 1,
    "snare-zones": 1, "soft-then-loud": 1, "split-line": 1, "spool-press": 1,
    "stop-and-punch": 1, "stroke-down": 1, "stroke-full": 1, "stroke-tap": 1,
    "stroke-up": 1, "swiss-army": 1, "ten-stroke": 1, "thirteen-stroke": 1,
    "time-32nds": 1, "time-eighths": 1, "time-quarters": 1, "time-sextuplets": 1,
    "time-sixteenths": 1, "time-triplets": 1, "time-weak-lead": 1,
    "triple-paradiddle": 1, "triple-ratamacue": 1, "two-then-four": 1,
    "walk-wait": 1, "yard-gate": 1
  };

  function assetBase() {
    var marked = document.documentElement.dataset.appBase;
    if (marked) return marked;
    return new URL("./", global.location.href).href;
  }

  function hasLessonArt(id) {
    return !!(id && LESSON_ART[String(id)]);
  }

  function lessonIconSrc(id) {
    return new URL("assets/lessons/" + encodeURIComponent(String(id || "")) + ".png", assetBase()).href;
  }

  function lessonIcon(id) {
    if (!hasLessonArt(id)) return "";
    return '<img class="node-ico node-ico-png" src="' + lessonIconSrc(id) +
      '" width="60" height="60" alt="" decoding="async" loading="eager">';
  }

  function lessonChip(id) {
    if (!hasLessonArt(id)) return "";
    return '<img class="lesson-chip" src="' + lessonIconSrc(id) +
      '" width="40" height="40" alt="" decoding="async" loading="eager">';
  }

  function uiSrc(name) {
    return new URL("assets/ui/" + encodeURIComponent(String(name || "")) + ".png", assetBase()).href;
  }

  function unitBgSrc(unitId) {
    return new URL("assets/img/bg-unit-" + encodeURIComponent(String(unitId)) + ".webp", assetBase()).href;
  }

  function uiIcon(name, cls, size) {
    var dim = size || 36;
    return '<img class="' + (cls || "node-ico") + ' ui-ico" src="' + uiSrc(name) +
      '" width="' + dim + '" height="' + dim + '" alt="" decoding="async">';
  }

  function lockMark() {
    return uiIcon("ui-lock", "node-state-mark ui-ico", 16);
  }

  function lockIcon() {
    return uiIcon("ui-lock", "node-ico ui-ico", 36);
  }

  function checkMark() {
    return uiIcon("ui-check-badge", "node-state-mark is-check ui-ico", 28);
  }

  function historyMark() {
    return uiIcon("ui-list", "node-ico ui-ico", 18);
  }

  function skillNewMark() {
    return uiIcon("ui-plus", "node-ico ui-ico", 36);
  }

  function skillCheckMark() {
    return uiIcon("ui-check-badge", "node-ico ui-ico", 36);
  }

  function trophyMark() {
    return uiIcon("ui-trophy", "unit-trophy ui-ico", 22);
  }

  function flameMark() {
    return uiIcon("ui-flame", "streak-ico ui-ico", 18);
  }

  function nodeBadge(id, state) {
    var art = lessonIcon(id);
    var html = '<span class="node-badge">';
    if (art) {
      html += art;
      if (state === "locked") html += lockMark();
      else if (state === "completed" || state === "done") html += checkMark();
    } else if (state === "locked") {
      html += lockIcon();
    } else if (state === "completed" || state === "done") {
      html += skillCheckMark();
    } else {
      html += skillNewMark();
    }
    html += "</span>";
    return html;
  }

  function homeChrome(ctx, title) {
    var s = ctx.state;
    return '<div class="home-chrome">' +
      '<button type="button" id="menu" class="menu-btn" data-act="menu" aria-expanded="' +
      (s.menuOpen ? "true" : "false") + '" aria-controls="menu-drawer" aria-label="Open menu">' +
      '<span aria-hidden="true"></span><span aria-hidden="true"></span><span aria-hidden="true"></span>' +
      "</button>" +
      '<h1 class="home-title">' + esc(title) + "</h1>" +
      '<button type="button" id="back" class="home-back" data-act="back" aria-label="Back to the drum">Pad</button>' +
      "</div>" + menuDrawer(ctx);
  }

  function topMeter(done, total, pct, label) {
    var scale = (Number(pct) || 0) / 100;
    return '<div class="path-meter top-meter" id="path-meter" role="progressbar" aria-valuemin="0" aria-valuemax="' +
      esc(total) + '" aria-valuenow="' + esc(done) + '" aria-label="' + esc(label || "Journey progress") + '"' +
      ' data-fill="' + (scale <= 0 ? "0" : (scale >= 1 ? "1" : "partial")) + '">' +
      '<span class="path-meter-track">' +
      '<span class="path-meter-fill" style="--fill-scale:' + esc(scale) + '"></span>' +
      '<span class="path-meter-shine" aria-hidden="true"></span>' +
      "</span>" +
      '<span class="path-meter-label">' + esc(label || "") + "</span></div>";
  }

  function onboardStage(ctx) {
    var step = Number(ctx.state.onboardStep) || 0;
    var html = '<div class="stage onboard-stage"><div class="sheet" id="onboard">';
    html += homeChrome(ctx, "Drum Line Shed");
    html += '<button type="button" class="onboard-skip" id="onboard-skip" data-act="onboard-skip">Skip</button>';
    if (step <= 0) {
      var pick = journeyPick();
      html += journeyBuddy(SCREEN_POSES.onboardHello, "mascot-hero");
      html += '<p class="onboard-kicker">Hi</p>';
      html += '<p class="lede">' + esc(pick.name) + " is ready to practice with you.</p>";
      html += buddyGreetingCTA();
      html += '<button type="button" class="btn-primary" id="onboard-next" data-act="onboard-next">Continue</button>';
    } else if (step === 1) {
      html += journeyBuddy(SCREEN_POSES.onboardGoal);
      html += '<p class="onboard-kicker">Daily goal</p>';
      html += '<div class="goal-row" role="group" aria-label="Daily goal">';
      [3, 5, 10].forEach(function (mins) {
        html += '<button type="button" class="goal-card" data-act="onboard-goal" data-goal="' + mins + '">' +
          '<span class="goal-ico" aria-hidden="true">⏱</span><strong>' + mins + '</strong><small>min</small></button>';
      });
      html += "</div>";
    } else {
      html += mascotWrap(SCREEN_POSES.onboardSkill);
      html += '<p class="onboard-kicker">Skill</p>';
      html += '<div class="skill-row" role="group" aria-label="Skill">';
      html += '<button type="button" class="skill-card" id="skill-new" data-act="onboard-skill" data-skill="new">' +
        skillNewMark() + "<strong>Brand new</strong></button>";
      html += '<button type="button" class="skill-card" id="skill-played" data-act="onboard-skill" data-skill="played">' +
        skillCheckMark() + "<strong>I've drummed before</strong></button>";
      html += "</div>";
    }
    html += "</div></div>";
    return html;
  }

  function lessonNodeState(ex, journey, band, activeId) {
    var locked = global.DrumJourney && global.DrumJourney.isJourneyLocked
      ? global.DrumJourney.isJourneyLocked(ex, band, journey)
      : false;
    var tier = (journey.tiers && journey.tiers[ex.id]) || "";
    var done = global.DrumJourney && global.DrumJourney.PASS_RANK
      ? (({ "": 0, bronze: 1, silver: 2, gold: 3 }[tier] || 0) >= global.DrumJourney.PASS_RANK)
      : (tier === "silver" || tier === "gold");
    if (locked) return { state: "locked", tier: tier, done: false };
    if (done) return { state: "completed", tier: tier, done: true };
    if (ex.id === activeId) return { state: "active", tier: tier, done: false };
    return { state: "open", tier: tier, done: false };
  }

  /* Painted unit trail lives in assets/img/bg-unit-N.webp — no flat SVG road.
     --unit-art is set on the unit section so desktop gutter ::before/::after can reuse it. */
  function unitArtVar(unitId) {
    return "--unit-art:url('" + esc(unitBgSrc(unitId)) + "')";
  }

  function unitBg(unitId) {
    return '<div class="unit-bg" aria-hidden="true" style="background-image:var(--unit-art,url(\'' +
      esc(unitBgSrc(unitId)) + "'))\"></div>";
  }

  /* Trail lane for circular nodes: top/bottom ~50%, upper left ~40%, lower right ~60%. */
  function trailSide(idx, count) {
    var n = Math.max(1, Number(count) || 1);
    var i = Number(idx) || 0;
    if (n === 1) return "is-mid";
    if (n === 2) return i === 0 ? "is-left" : "is-right";
    if (n === 3) return ["is-left", "is-mid", "is-right"][i];
    /* n≥4: pin ends to center; interior swings left then right along the S. */
    if (i === 0 || i === n - 1) return "is-mid";
    var t = i / (n - 1);
    if (t < 0.5) return "is-left";
    if (t > 0.5) return "is-right";
    return "is-mid";
  }

  function mapScenery() {
    /* Soft hills only — roadside landmark PNGs were removed from the journey map. */
    return '<div class="map-scenery" aria-hidden="true">' +
      '<span class="map-hill"></span><span class="map-hill is-far"></span></div>';
  }

  function mapBuddy(pose, extra, guest) {
    return '<div class="map-buddy' + (extra ? " " + extra : "") +
      (guest ? " is-guest" : "") + '">' + mascotWrap(pose, "", guest) + "</div>";
  }

  function firstOpenLessonId(journey, band) {
    var units = (global.DrumJourney && global.DrumJourney.unitsForBand)
      ? global.DrumJourney.unitsForBand(band)
      : [];
    var u;
    var i;
    var items;
    var ex;
    var tier;
    var rank;
    for (u = 0; u < units.length; u++) {
      if (global.DrumJourney && !global.DrumJourney.unitUnlocked(journey, units[u].id, band)) continue;
      items = global.DrumJourney.itemsForUnit(units[u].id, band) || [];
      for (i = 0; i < items.length; i++) {
        ex = items[i];
        tier = (journey.tiers && journey.tiers[ex.id]) || "";
        rank = { "": 0, bronze: 1, silver: 2, gold: 3 }[tier] || 0;
        if (rank < (global.DrumJourney.PASS_RANK || 2)) return ex.id;
      }
    }
    return "";
  }

  function journeyStage(ctx) {
    var journey = ctx.journey || { xp: 0, streak: 0, tiers: {} };
    var band = ctx.state.band;
    var rec = global.DrumJourney && global.DrumJourney.nextRecommended
      ? global.DrumJourney.nextRecommended(journey, band)
      : null;
    var units = (global.DrumJourney && global.DrumJourney.unitsForBand)
      ? global.DrumJourney.unitsForBand(band)
      : ((global.DrumJourney && global.DrumJourney.UNITS) || []);
    var pathProg = global.DrumJourney && global.DrumJourney.pathProgress
      ? global.DrumJourney.pathProgress(journey, band)
      : { done: 0, total: 0, pct: 0 };
    var activeId = rec && rec.exercise ? rec.exercise.id : "";
    if (activeId) {
      var recTier = (journey.tiers && journey.tiers[activeId]) || "";
      var recRank = { "": 0, bronze: 1, silver: 2, gold: 3 }[recTier] || 0;
      if (recRank >= ((global.DrumJourney && global.DrumJourney.PASS_RANK) || 2)) {
        activeId = firstOpenLessonId(journey, band) || activeId;
      }
    }
    var activeUnit = rec && rec.unit && rec.unit.id != null ? rec.unit.id : 0;
    var html = '<div class="stage journey-stage"><div class="sheet" id="journey">';
    html += homeChrome(ctx, "Snare Journey");
    html += '<div class="journey-hud map-hud">';
    html += '<span class="streak-flame" id="streak-flame" aria-label="Day streak ' + esc(journey.streak || 0) + '">' +
      flameMark() + '<span class="streak-n">' + esc(journey.streak || 0) + "</span></span>";
    html += '<span class="xp-chip" id="xp-chip">XP ' + esc(journey.xp || 0) + "</span>";
    if (pathProg.total) {
      var meterLabel = pathProg.endowed
        ? ("Head start credited · " + pathProg.done + " of " + pathProg.total)
        : (pathProg.done + " of " + pathProg.total + " " + passLabel() + " · " + pathProg.pct + "%");
      var mapScale = (Number(pathProg.pct) || 0) / 100;
      html += '<div class="path-meter top-meter map-progress" id="path-meter" role="progressbar" aria-valuemin="0" aria-valuemax="' +
        esc(pathProg.total) + '" aria-valuenow="' + esc(pathProg.done) + '" aria-label="' + esc(meterLabel) + '"' +
        ' data-fill="' + (mapScale <= 0 ? "0" : (mapScale >= 1 ? "1" : "partial")) + '">' +
        '<span class="path-meter-track">' +
        '<span class="path-meter-fill" style="--fill-scale:' + esc(mapScale) + '"></span>' +
        '<span class="path-meter-shine" aria-hidden="true"></span>' +
        "</span>" +
        '<span class="path-meter-short" aria-hidden="true">' + esc(pathProg.done) + "/" + esc(pathProg.total) + "</span>" +
        '<span class="path-meter-label sr-only">' + esc(meterLabel) + "</span></div>";
    }
    html += '<button type="button" class="history-link map-history" id="journey-history" data-act="history" aria-label="Past results">' +
      historyMark() + '<span>History</span></button>';
    html += "</div>";
    html += '<p class="journey-stats sr-only" id="journey-stats">' +
      esc(global.DrumJourney ? global.DrumJourney.statsLine(journey) : "") + "</p>";
    if (!journey.introSeen) {
      html += '<div class="journey-intro" id="journey-intro">';
      html += mascotWrap(SCREEN_POSES.journeyIntro, "mascot-inline");
      html += '<button type="button" class="btn-primary" id="journey-howto" data-act="journey-howto">Try the pads</button>';
      html += "</div>";
    }
    html += '<div class="journey-path-wrap">';
    if (ctx.state.gateHint) {
      html += '<div class="gate-pop" id="gate-pop" role="dialog" aria-label="Locked">';
      html += mascotWrap(SCREEN_POSES.gate, "mascot-inline");
      html += '<p class="gate-hint" id="gate-hint" role="status">' + esc(ctx.state.gateHint) + "</p>";
      if (ctx.state.gateUnit != null) {
        html += '<button type="button" class="testout-btn" data-act="unit-testout" data-unit="' +
          esc(ctx.state.gateUnit) + '">Test out</button>';
      }
      html += "</div>";
    }
    if (rec && rec.review && rec.review.exercises && rec.review.exercises.length) {
      html += '<div class="groove-check" id="groove-check">';
      html += mascotWrap(SCREEN_POSES.grooveCheck, "mascot-inline");
      html += '<p class="unit-banner-kicker">Groove Check</p>';
      rec.review.exercises.forEach(function (ex, i) {
        html += '<button type="button" class="journey-node is-review node-btn" data-act="pick-line" data-id="' +
          esc(ex.id) + '" data-state="review" aria-label="Groove Check ' + esc(ex.title) + '">' +
          lessonIcon(ex.id) + '<span class="node-title">' + esc(ex.title) + "</span></button>";
      });
      html += "</div>";
    } else if (journey.introSeen && pathProg.done >= 2) {
      html += '<p class="review-teaser sr-only" id="review-teaser">Groove checks return past lessons after a day away (1 · 3 · 7).</p>';
    }
    html += '<div class="journey-path" id="journey-path">';
    units.forEach(function (unit, unitIdx) {
      var unlocked = !global.DrumJourney || global.DrumJourney.unitUnlocked(journey, unit.id, band);
      var tally = global.DrumJourney && global.DrumJourney.unitTally
        ? global.DrumJourney.unitTally(journey, unit.id, band)
        : { total: 0, done: 0 };
      var items = (global.DrumJourney && global.DrumJourney.itemsForUnit)
        ? global.DrumJourney.itemsForUnit(unit.id, band)
        : [];
      var perch = unit.id === activeUnit;
      var unitDone = !!(tally.total && tally.done === tally.total);
      var checkpoint = !perch && (unit.id % 2 === 1 || unitDone);
      var unitPose = poseForUnit(unit.id);
      html += '<section class="journey-unit map-zone unit-tone-' + (unit.id % 4) +
        (unlocked ? "" : " is-locked") + '" data-unit="' + unit.id + '"' +
        ' data-pose="' + esc(unitPose) + '" style="' + unitArtVar(unit.id) + '">';
      html += unitBg(unit.id);
      html += '<header class="unit-banner unit-tone-' + (unit.id % 4) + '">';
      html += '<span class="unit-post" aria-hidden="true"></span>';
      html += '<span class="unit-num">' + unit.id + "</span>";
      html += "<strong>Unit " + unit.id + " · " + esc(unit.title) + "</strong>";
      if (unitDone) html += trophyMark();
      html += '<span class="unit-tally">' + tally.done + "/" + tally.total + "</span>";
      html += "</header>";
      html += mapScenery();
      if (perch) {
        /* Distinct Woodpecker pose per unit — keep guests on celebrate screens only. */
        html += '<div class="journey-mascot map-buddy is-perch">' +
          mascotWrap(unitPose, "") +
          "</div>";
      } else if (checkpoint) {
        html += mapBuddy(unitPose, "is-checkpoint", "");
      }
      html += '<ol class="unit-nodes">';
      items.forEach(function (ex, idx) {
        var info = lessonNodeState(ex, journey, band, activeId);
        var side = trailSide(idx, items.length);
        var finale = ex.unitFinale != null && ex.unitFinale !== "";
        var cls = "journey-node " + side + " is-" + info.state + (finale ? " is-finale" : "");
        var act = info.state === "locked" ? "lesson-gate" : "pick-line";
        html += '<li class="' + cls + '" data-state="' + info.state + '" data-id="' + esc(ex.id) +
          '" data-unit="' + unit.id + '">';
        html += '<button type="button" class="node-btn" data-act="' + act + '" data-id="' + esc(ex.id) +
          '" data-unit="' + unit.id + '" aria-label="' + esc(ex.title) +
          (info.state === "locked" ? ". Locked" : "") + '">';
        if (info.state === "active") html += '<span class="start-pill">START</span>';
        html += nodeBadge(ex.id, info.state);
        html += '<span class="node-title">' + esc(ex.title) + "</span>";
        html += '<span class="node-state sr-only">' +
          (info.state === "locked" ? "Locked" : (info.done ? "Completed" : "In progress")) + "</span>";
        html += "</button></li>";
      });
      html += "</ol></section>";
    });
    html += "</div></div></div></div>";
    return html;
  }

  function historyRunRow(run, best, opts) {
    opts = opts || {};
    var weak = run.weak
      ? (global.DrumHistory && global.DrumHistory.areaLabel
        ? global.DrumHistory.areaLabel(run.weak)
        : run.weak)
      : "";
    var bestMark = best && best.composite > run.composite
      ? (' · best ' + best.composite + "%")
      : (best && best.at === run.at ? " · best" : "");
    var trend = "";
    if (opts.trend && opts.trend.label && opts.trend.label !== "—") {
      trend = ' <span class="hist-trend">' + esc(opts.trend.label) + "</span>";
    }
    var html = '<li class="hist-row' + (opts.focus ? " is-focus" : "") + '">';
    html += '<button type="button" class="hist-btn" data-act="pick-line" data-id="' + esc(run.id) + '">';
    html += '<span class="hist-top"><strong>' + esc(run.title) + "</strong>";
    html += '<span class="hist-score">' + esc(run.composite) + "%" + trend + "</span></span>";
    html += '<span class="hist-meta">' + esc(run.day) + " · " + esc(run.bpm) + " BPM";
    if (run.tier) {
      html += ' · <span class="stamp stamp-' + esc(run.tier) + '">' +
        esc(run.tier) + "</span>";
    }
    html += esc(bestMark) + "</span>";
    html += '<span class="hist-legs">';
    html += '<span>Timing ' + (run.timing && run.timing.hit != null
      ? (run.timing.hit + "/" + run.timing.need)
      : "—") + "</span>";
    html += "<span>Sticking " + (run.sticking
      ? (run.sticking.hit + "/" + run.sticking.need)
      : "—") + "</span>";
    html += "<span>Dynamics " + (run.dynamics
      ? (run.dynamics.hit + "/" + run.dynamics.need)
      : "—") + "</span>";
    html += "</span>";
    if (weak) html += '<span class="hist-weak">Work on ' + esc(weak) + "</span>";
    html += "</button></li>";
    return html;
  }

  function historyStage(ctx) {
    var hist = ctx.history || { recent: [], best: {} };
    var focus = ctx.focus;
    var lessonId = (ctx.state && ctx.state.historyLessonId) || "";
    var lessonTitle = "";
    if (lessonId && hist.recent && hist.recent[0] && hist.recent[0].title) {
      lessonTitle = hist.recent[0].title;
    } else if (lessonId && hist.best && hist.best[lessonId] && hist.best[lessonId].title) {
      lessonTitle = hist.best[lessonId].title;
    } else if (lessonId && ctx.state && ctx.state.exercise && ctx.state.exercise.id === lessonId) {
      lessonTitle = ctx.state.exercise.title || "";
    }
    var html = '<div class="stage history-stage"><div class="sheet" id="history"' +
      (lessonId ? ' data-lesson="' + esc(lessonId) + '"' : "") + ">";
    html += '<button type="button" id="back" data-act="back">Back to the drum</button>';
    html += mascotWrap(SCREEN_POSES.history, "mascot-inline");
    html += "<h1>" + (lessonId ? "Previous results" : "Past results") + "</h1>";
    if (lessonId && lessonTitle) {
      html += '<p class="lede" id="hist-lesson-title">' + esc(lessonTitle) + "</p>";
      html += '<p class="lede">How you did on this lesson, what needs work, and jump back into practice.</p>';
    } else {
      html += '<p class="lede">See how you did, what needs work, and jump back into practice.</p>';
    }
    if (focus && focus.run) {
      html += '<div class="hist-focus" id="hist-focus" role="status">';
      html += '<p class="celebrate-kicker">What to work on</p>';
      html += '<h2 class="hist-focus-title">' + esc(focus.label || "Practice") + "</h2>";
      html += "<p>" + esc(focus.run.title) + " · " + esc(focus.run.composite) + "%";
      if (focus.best && focus.best.composite != null) {
        html += " · best " + esc(focus.best.composite) + "%";
      }
      html += "</p>";
      html += '<p class="hist-focus-reason">' + esc(focus.reason) + "</p>";
      html += '<button type="button" class="btn-primary" id="hist-practice" data-act="pick-line" data-id="' +
        esc(focus.run.id) + '">Practice ' + esc(focus.run.title) + "</button>";
      html += "</div>";
    } else {
      html += '<p class="hist-empty" id="hist-empty">' +
        (lessonId
          ? "Play this lesson to start building its history."
          : "Play a lesson to start building your history.") +
        "</p>";
    }
    html += '<h2 class="hist-list-title">' + (lessonId ? "Past attempts" : "Recent runs") + "</h2>";
    if (!hist.recent || !hist.recent.length) {
      html += '<p class="lede">No runs saved yet.</p>';
    } else {
      html += '<ol class="hist-list" id="hist-list">';
      hist.recent.slice(0, 20).forEach(function (run) {
        var tr = global.DrumHistory && global.DrumHistory.trend
          ? global.DrumHistory.trend(hist, run.id)
          : null;
        html += historyRunRow(run, hist.best[run.id], {
          focus: !!(focus && focus.run && focus.run.at === run.at && focus.run.id === run.id),
          trend: tr
        });
      });
      html += "</ol>";
    }
    html += "</div></div>";
    return html;
  }

  function html(ctx) {
    var s = ctx.state;
    var skip = s.screen === "pick" ? "#bands"
      : (s.screen === "journey" ? "#journey"
        : (s.screen === "history" ? "#history"
          : (s.screen === "onboard" ? "#onboard" : "#pad")));
    var body = "";
    body += '<a class="skip" href="' + skip + '">Skip to the drum</a>';
    body += '<p id="live" class="sr-only" aria-live="polite"></p>';
    body += '<div class="shell">';
    if (s.screen === "pick") body += pickStage(ctx);
    else if (s.screen === "onboard") body += onboardStage(ctx);
    else if (s.screen === "patterns") body += patternStage(ctx);
    else if (s.screen === "lineup") body += lineupStage(ctx);
    else if (s.screen === "journey") body += journeyStage(ctx);
    else if (s.screen === "history") body += historyStage(ctx);
    else body += playStage(ctx);
    body += "</div>";
    return body;
  }

  function prefersReduce() {
    try {
      return !!(global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches);
    } catch (e) {
      return false;
    }
  }

  function loopOpts(state) {
    var total = global.DrumStaff.measureCount(state.totalBeats);
    var looping = !!(state.exercise && state.exercise.repeat);
    var loopStart = 0;
    var loopBars = 0;
    if (state.loopMode === "bar") {
      loopStart = state.loopFrom != null ? state.loopFrom : (state.page || 0);
      loopBars = 1;
      looping = true;
    } else if (state.loopMode === "phrase") {
      loopStart = state.loopFrom != null ? state.loopFrom : ((state.page || 0) - ((state.page || 0) % 2));
      loopBars = 2;
      if (loopStart + loopBars > total) loopBars = Math.max(1, total - loopStart);
      looping = true;
    } else if (state.loopMode === "piece") {
      loopStart = 0;
      loopBars = total;
      looping = true;
    }
    return { looping: looping, loopStart: loopStart, loopBars: loopBars, total: total };
  }

  function nextFor(state, current) {
    var opts = loopOpts(state);
    return global.DrumStaff.nextBar(current, opts.total, opts.looping, opts.loopStart, opts.loopBars);
  }

  var staffFitHooked = false;
  var lastPlayhead = { state: null, beat: 0 };
  var lastStaffState = null;
  var livePageSize = 0;
  var pageSizeSyncing = false;

  function hostContentBox(host) {
    var cs = global.getComputedStyle(host);
    var pl = parseFloat(cs.paddingLeft) || 0;
    var pr = parseFloat(cs.paddingRight) || 0;
    var pt = parseFloat(cs.paddingTop) || 0;
    var pb = parseFloat(cs.paddingBottom) || 0;
    return {
      w: Math.max(0, host.clientWidth - pl - pr),
      h: Math.max(0, host.clientHeight - pt - pb)
    };
  }

  function currentPageSize() {
    if (livePageSize >= 1) return livePageSize;
    return global.DrumStaff.PAGE || 4;
  }

  function measureBarsPerPage() {
    var host = document.getElementById("staff-host");
    var max = (global.DrumStaff.PAGE_MAX || 12);
    if (!host) return currentPageSize();
    var box = hostContentBox(host);
    var availW = Math.max(0, box.w - 2);
    var availH = Math.max(0, box.h - 4);
    if (availW < 8 || availH < 8) return currentPageSize();
    /* Comfortable single-bar row height in CSS px. Cap scale at 1 so wide
       desktops do not inflate each bar and shrink bars-per-page. Narrow
       phones shrink proportionally so bars stay full-width and readable. */
    var vw = global.DrumStaff.VW || 420;
    var mh = global.DrumStaff.MH || 126;
    var scale = Math.min(1, availW / vw);
    var rowH = mh * scale;
    if (rowH < 8) rowH = mh;
    return Math.max(1, Math.min(max, Math.floor(availH / rowH)));
  }

  function syncLivePageSize() {
    var next = measureBarsPerPage();
    if (next < 1) next = global.DrumStaff.PAGE || 4;
    livePageSize = next;
    return livePageSize;
  }

  function fitStaffWindow() {
    var host = document.getElementById("staff-host");
    var win = host && host.querySelector(".staff-window");
    var svg = host && host.querySelector("svg");
    if (!host || !win || !host.classList.contains("is-rolling")) return;
    if (win.getAttribute("data-locked") === "1") return;
    var svgRows = svg ? Number(svg.getAttribute("data-rows") || 2) : 2;
    var lock = Number(win.getAttribute("data-fit-rows") || 0);
    var rows = lock > 0 ? lock : Math.max(1, svgRows);
    var box = hostContentBox(host);
    var aw = global.DrumStaff.VW;
    var ah = global.DrumStaff.TOP + rows * global.DrumStaff.MH + 6;
    /* Inset so the last row's sticking / markers stay above the page-turn footer. */
    var w = Math.max(0, box.w - 2);
    var h = Math.max(0, box.h - 4);
    if (w < 8 || h < 8) return;
    /* Fit both axes inside the host content box so bottom measures are never clipped
       by padding / max-width / max-height clamping on phone viewports. */
    var scale = Math.min(w / aw, h / ah);
    win.style.width = Math.max(8, Math.floor(aw * scale)) + "px";
    win.style.height = Math.max(8, Math.floor(ah * scale)) + "px";
    if (svg) {
      svg.setAttribute("width", "100%");
      svg.setAttribute("height", "100%");
      svg.setAttribute("preserveAspectRatio", "xMidYMin meet");
    }
    if (lastPlayhead.state) placePlayhead(lastPlayhead.state, lastPlayhead.beat);
  }

  function onStaffLayoutChange() {
    if (pageSizeSyncing) return;
    var state = lastStaffState || lastPlayhead.state;
    var prev = livePageSize;
    var next = syncLivePageSize();
    if (state && state.exercise && state.phase !== "done" && prev >= 1 && next !== prev) {
      pageSizeSyncing = true;
      try {
        mountStaff(state, {});
      } finally {
        pageSizeSyncing = false;
      }
      return;
    }
    fitStaffWindow();
  }

  function hookStaffFit() {
    if (staffFitHooked) return;
    staffFitHooked = true;
    global.addEventListener("resize", onStaffLayoutChange);
  }

  function mountPreview(state, peekBar) {
    var box = document.getElementById("next-preview");
    var host = document.getElementById("preview-host");
    var label = document.getElementById("preview-label");
    if (!box) return;
    var looping = loopOpts(state).looping;
    var ps = currentPageSize();
    var peek = peekBar != null ? peekBar : global.DrumStaff.nextPageBar(
      state.page || 0,
      global.DrumStaff.measureCount(state.totalBeats),
      looping,
      ps
    );
    /* Look-ahead notation lives full-size in #staff; footer is label + Hear only. */
    if (host) {
      host.innerHTML = "";
      host.hidden = true;
    }
    box.hidden = false;
    box.classList.add("is-foot-only");
    box.setAttribute("data-peek", String(peek));
    box.classList.toggle("is-empty", peek < 0);
    if (label) {
      label.textContent = peek < 0 ? "Last page" : ("Next page · bar " + (peek + 1));
    }
  }

  function mountStaff(state, flags) {
    var host = document.getElementById("staff-host");
    if (!host || !state.exercise) return;
    flags = flags || {};
    lastStaffState = state;
    var previewBox = document.getElementById("next-preview");
    var stack = document.getElementById("staff-stack");
    if (state.phase === "done") {
      host.className = "is-long";
      host.innerHTML = global.DrumStaff.summarySVG(state.notes, state.totalBeats);
      if (previewBox) previewBox.hidden = true;
      return;
    }
    syncLivePageSize();
    var ps = currentPageSize();
    var current = state.page || 0;
    var next = nextFor(state, current);
    var from = flags.roll && state.prevPage != null && state.prevPage !== current ? state.prevPage : null;
    var reduce = prefersReduce();
    var looping = loopOpts(state).looping;
    var total = global.DrumStaff.measureCount(state.totalBeats);
    host.className = "is-rolling";
    function frameHtml(fromBar) {
      return '<div class="staff-window">' +
        '<div class="staff-roll" id="staff-roll">' +
        global.DrumStaff.rollingSVG(state.notes, state.totalBeats, {
          current: current,
          next: next,
          from: fromBar,
          looping: looping,
          pageSize: ps,
          showWords: true
        }) + "</div>" +
        '<div id="playhead" class="playhead" aria-hidden="true"></div></div>';
    }
    var raw = 0;
    if (state.t0 && state.beatDur && state.phase === "run") {
      if (global.__drums && typeof global.__drums.visualRaw === "function") {
        raw = global.__drums.visualRaw(global.DrumAudio.now());
      } else {
        raw = (global.DrumAudio.now() - state.t0) / state.beatDur;
        var latSec = lookAheadDisplayMs(state) / 1000;
        raw -= latSec / state.beatDur;
      }
    }
    var fromPlan = from != null ? global.DrumStaff.pagePlan(from, total, looping, ps) : null;
    var toPlan = global.DrumStaff.pagePlan(current, total, looping, ps);
    var pageTurn = !!(fromPlan && fromPlan.page !== toPlan.page);
    var rollFrom = (!reduce && from != null && pageTurn) ? from : null;
    var previewPeek = pageTurn && rollFrom != null
      ? global.DrumStaff.nextPageBar(from, total, looping, ps)
      : toPlan.peek;
    var prevWin = host.querySelector(".staff-window");
    var lockW = 0;
    var lockH = 0;
    if (prevWin) {
      var prevBox = prevWin.getBoundingClientRect();
      lockW = prevBox.width;
      lockH = prevBox.height;
    }
    host.innerHTML = frameHtml(rollFrom);
    var win = host.querySelector(".staff-window");
    var locked = false;
    /* Lock the window to the rendered row count (page measures + peek/End)
       so geometry stays stable across measure switches and page turns. */
    if (win) win.setAttribute("data-fit-rows", String(toPlan.slots.length));
    if (win && pageTurn && rollFrom != null) {
      if (lockW >= 8 && lockH >= 8) {
        win.style.width = lockW + "px";
        win.style.height = lockH + "px";
        win.setAttribute("data-locked", "1");
        locked = true;
      }
    }
    mountPreview(state, previewPeek);
    if (stack) {
      stack.classList.toggle("is-promote", !!(pageTurn && rollFrom != null));
    }
    hookStaffFit();
    if (!locked) {
      fitStaffWindow();
      requestAnimationFrame(function () {
        if (pageSizeSyncing) return;
        var again = measureBarsPerPage();
        if (again >= 1 && again !== livePageSize) {
          livePageSize = again;
          mountStaff(state, {});
          return;
        }
        fitStaffWindow();
      });
    }
    placePlayhead(state, raw);
    refreshBar(state);
    var roll = document.getElementById("staff-roll");
    if (roll && rollFrom != null) {
      var shift = fromPlan.slots.length / (fromPlan.slots.length + toPlan.slots.length);
      roll.style.setProperty("--page-shift", "-" + Math.round(shift * 1000) / 10 + "%");
      roll.classList.add("is-roll");
      var done = function () {
        if (roll.getAttribute("data-done") === "1") return;
        roll.setAttribute("data-done", "1");
        roll.removeEventListener("animationend", done);
        state.prevPage = current;
        host.innerHTML = frameHtml(null);
        var winDone = host.querySelector(".staff-window");
        /* Unlock after the roll so phone resize / orientation can refit. */
        if (winDone) {
          winDone.setAttribute("data-fit-rows", String(toPlan.slots.length));
          winDone.removeAttribute("data-locked");
          winDone.style.width = "";
          winDone.style.height = "";
        }
        mountPreview(state, toPlan.peek);
        if (stack) stack.classList.remove("is-promote");
        fitStaffWindow();
        placePlayhead(state, raw);
      };
      roll.addEventListener("animationend", done);
      setTimeout(done, 220);
    }
  }

  function updateMeasureHighlight(state) {
    var svg = document.getElementById("staff");
    if (!svg) return false;
    var current = state.page || 0;
    var next = nextFor(state, current);
    var looping = loopOpts(state).looping;
    var total = global.DrumStaff.measureCount(state.totalBeats);
    var plan = global.DrumStaff.pagePlan(current, total, looping, currentPageSize());
    if (plan.slots.indexOf(current) < 0) return false;
    var nodes = svg.querySelectorAll(".measure");
    var i;
    for (i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      var m = Number(el.getAttribute("data-m"));
      var endSlot = m < 0;
      var isNow = current === m;
      var isPeek = !endSlot && plan.peek != null && m === plan.peek;
      var isNext = !endSlot && !isNow && !isPeek && m === next;
      var cls = "measure" + (endSlot ? " is-end" : isNow ? " is-now" : isPeek ? " is-peek" : isNext ? " is-next" : " is-from");
      var slotName = endSlot ? "end" : (isNow ? "current" : (isPeek ? "peek" : (isNext ? "next" : "from")));
      var tag = endSlot ? "End" : (isNow ? "Now" : (isPeek ? "Next page" : (isNext ? "On deck" : "")));
      el.setAttribute("class", cls);
      el.setAttribute("data-slot", slotName);
      var bg = el.querySelector(".measure-bg");
      if (bg) {
        bg.setAttribute("data-current", isNow ? "1" : "0");
        bg.setAttribute("fill", isNow ? "#c2410c" : "#b45a16");
        bg.setAttribute("opacity", isNow ? "0.22" : (isPeek ? "0.1" : "0.05"));
      }
      var rail = el.querySelector(".now-rail");
      if (rail) {
        rail.setAttribute("opacity", isNow ? "1" : "0");
      } else if (!endSlot && bg) {
        var ns = "http://www.w3.org/2000/svg";
        var rect = document.createElementNS(ns, "rect");
        rect.setAttribute("class", "now-rail");
        rect.setAttribute("x", bg.getAttribute("x") || "10");
        rect.setAttribute("y", bg.getAttribute("y") || "6");
        rect.setAttribute("width", "7");
        rect.setAttribute("height", bg.getAttribute("height") || "112");
        rect.setAttribute("rx", "3");
        rect.setAttribute("fill", "#e06b1a");
        rect.setAttribute("opacity", isNow ? "1" : "0");
        el.insertBefore(rect, bg.nextSibling);
      }
      if (global.DrumStaff.applyMeasureTag) {
        global.DrumStaff.applyMeasureTag(el, tag, { isNow: isNow, endSlot: endSlot });
      } else {
        var tagEl = el.querySelector(".measure-tag");
        if (tagEl) tagEl.textContent = tag;
      }
    }
    return true;
  }

  function placePlayhead(state, absBeat) {
    lastPlayhead.state = state;
    lastPlayhead.beat = absBeat;
    var visual = absBeat;
    var looping = loopOpts(state).looping;
    var total = global.DrumStaff.measureCount(state.totalBeats);
    var plan = global.DrumStaff.pagePlan(state.page || 0, total, looping, currentPageSize());
    var el = document.getElementById("playhead");
    var svg = document.getElementById("staff");
    var win = el && el.closest ? el.closest(".staff-window") : null;
    if (!win && el && el.parentElement) win = el.parentElement;
    var slot = plan.slots.indexOf(state.page || 0);
    if (slot < 0) slot = 0;
    /* Prefer the rendered SVG row order (page-turn merges can differ from pagePlan). */
    if (svg) {
      var shown = [];
      var nodes = svg.querySelectorAll(".measure:not(.is-end)");
      var i;
      for (i = 0; i < nodes.length; i++) shown.push(Number(nodes[i].getAttribute("data-m")));
      var row = shown.indexOf(state.page || 0);
      if (row >= 0) slot = row;
    }
    var pt = global.DrumStaff.playheadPoint(visual < 0 ? 0 : visual, state.totalBeats, slot);
    var inBar = visual < 0 ? 0 : Math.min(3.999, visual - (state.page || 0) * 4);
    if (inBar < 0) inBar = 0;
    var x = global.DrumStaff.xForBeat(inBar);
    var staffY = pt.y != null ? pt.y : (pt.y1 + 32);
    /* Short span stays inside the active measure (no overlap into the prior row). */
    var y1 = staffY - 26;
    var y2 = staffY + 26;
    var svgLine = svg && svg.querySelector("#playhead-line");
    if (svg && !svgLine) {
      svgLine = document.createElementNS("http://www.w3.org/2000/svg", "line");
      svgLine.setAttribute("id", "playhead-line");
      /* Invisible SVG anchor in staff user-space; the HTML .playhead is the visible cursor. */
      svgLine.setAttribute("stroke", "transparent");
      svgLine.setAttribute("stroke-width", "3");
      svgLine.setAttribute("stroke-linecap", "round");
      svgLine.setAttribute("pointer-events", "none");
      svgLine.setAttribute("aria-hidden", "true");
      svg.appendChild(svgLine);
    }
    if (svgLine) {
      svgLine.setAttribute("x1", String(x));
      svgLine.setAttribute("x2", String(x));
      svgLine.setAttribute("y1", String(y1));
      svgLine.setAttribute("y2", String(y2));
    }
    if (el && win) {
      var nowGroup = svg && (svg.querySelector(".measure.is-now")
        || svg.querySelector('.measure[data-m="' + (state.page || 0) + '"]'));
      var paper = nowGroup && (nowGroup.querySelector(".measure-paper") || nowGroup.querySelector(".measure-bg"));
      var winBox = win.getBoundingClientRect();
      if (paper && winBox.width >= 4) {
        /* Anchor purely to the active measure paper rect — zero cumulative row drift. */
        var paperBox = paper.getBoundingClientRect();
        var paperUserH = (global.DrumStaff.MH || 126) - 6;
        var staffFrac = (global.DrumStaff.STAFF_Y || 70) / paperUserH;
        var sx = paperBox.width / 400;
        var sy = paperBox.height / paperUserH;
        var screenX = paperBox.left + (x - 10) * sx;
        var hPx = Math.max(8, Math.min(paperBox.height * 0.48, 52 * sy));
        var centerY = paperBox.top + staffFrac * paperBox.height;
        el.style.left = (screenX - winBox.left) + "px";
        el.style.top = (centerY - winBox.top - hPx / 2) + "px";
        el.style.height = hPx + "px";
        return pt;
      }
      if (svgLine) {
        var lb = svgLine.getBoundingClientRect();
        if (lb.height >= 4) {
          el.style.left = (lb.left - winBox.left) + "px";
          el.style.top = (lb.top - winBox.top) + "px";
          el.style.height = Math.max(8, lb.height) + "px";
          return pt;
        }
      }
    }
    if (el) {
      var pct = (x / global.DrumStaff.VW) * 100;
      var rowCount = Math.max(1, plan.slots.length);
      el.style.left = pct + "%";
      el.style.top = ((slot + 0.15) / rowCount * 100) + "%";
      el.style.height = (100 / rowCount * 0.45) + "%";
    }
    return pt;
  }

  function refreshBar(state) {
    var el = document.getElementById("bar-indicator");
    if (!el) return;
    var total = global.DrumStaff.measureCount(state.totalBeats);
    var bar = (state.page || 0) + 1;
    if (bar > total) bar = total;
    var label = "Bar " + bar + " / " + total;
    var text = el.querySelector("[data-bar-text]");
    if (!text) {
      text = document.createElement("span");
      text.setAttribute("data-bar-text", "");
      el.appendChild(text);
    }
    text.textContent = label;
  }

  function movePlayhead(state, absBeat) {
    var total = global.DrumStaff.measureCount(state.totalBeats);
    var beat = absBeat < 0 ? 0 : absBeat;
    var page = Math.floor(beat / 4);
    if (page >= total) page = total - 1;
    if (page < 0) page = 0;
    if (page !== state.page) {
      var looping = loopOpts(state).looping;
      var ps = currentPageSize();
      var fromPlan = global.DrumStaff.pagePlan(state.page || 0, total, looping, ps);
      var toPlan = global.DrumStaff.pagePlan(page, total, looping, ps);
      state.prevPage = state.page;
      state.page = page;
      if (fromPlan.page === toPlan.page && updateMeasureHighlight(state)) {
        placePlayhead(state, absBeat);
        refreshBar(state);
        mountPreview(state, toPlan.peek);
        return;
      }
      mountStaff(state, { roll: true });
      return;
    }
    placePlayhead(state, absBeat);
    refreshBar(state);
  }

  function setMarker(i, word) {
    var text = document.querySelector('#app .marker[data-i="' + i + '"]');
    if (text) {
      var fill = word === "Perfect" ? "#2c6b4c"
        : word === "Good" ? "#8a4e12"
        : (word === "Soft" || word === "Loud") ? "#b56a24"
        : "#8a3333";
      text.textContent = word === "Hand" ? "Hand" : word;
      text.setAttribute("fill", fill);
      text.setAttribute("data-judge", word);
    }
    var head = document.querySelector('#app .head[data-i="' + i + '"]');
    if (head && (word === "Perfect" || word === "Good" || word === "Soft" || word === "Loud")) {
      var hf = word === "Perfect" ? "#2c6b4c" : "#b56a24";
      head.setAttribute("fill", hf);
      head.setAttribute("stroke", hf);
    }
  }

  function setStick(i, ok) {
    var el = document.querySelector('#app .stick[data-i="' + i + '"]');
    if (!el) return;
    el.setAttribute("fill", ok ? "#2c6b4c" : "#8a3333");
    el.setAttribute("data-hand", ok ? "match" : "miss");
  }

  function setLive(text) {
    var el = document.getElementById("live");
    if (el && el.textContent !== text) el.textContent = text;
  }

  function setLivePair(timing, dyn, want, got) {
    var hud = document.getElementById("live-hud");
    var tEl = document.getElementById("live-timing");
    var dEl = document.getElementById("live-dyn");
    var wantEl = document.getElementById("live-dyn-want");
    var gotEl = document.getElementById("live-dyn-got");
    var wordEl = document.getElementById("live-dyn-word");
    var tLabel = (global.DrumScore && global.DrumScore.timingLiveLabel)
      ? global.DrumScore.timingLiveLabel(timing) : (timing || "");
    var dLabel = (global.DrumScore && global.DrumScore.dynLiveLabel)
      ? global.DrumScore.dynLiveLabel(dyn) : "";
    if (hud) hud.hidden = !(timing || dyn || want || got);
    if (tEl) {
      tEl.hidden = !timing;
      tEl.textContent = tLabel || "Note";
      tEl.setAttribute("data-state", (timing || "").toLowerCase());
    }
    if (dEl) {
      dEl.hidden = !(dyn || want || got);
      dEl.setAttribute("data-state", dyn || "");
      dEl.setAttribute("data-want", want || "");
      dEl.setAttribute("data-got", got || "");
    }
    if (wantEl) wantEl.textContent = (want || "·").toLowerCase();
    if (gotEl) gotEl.textContent = (got || "·").toLowerCase();
    if (wordEl) wordEl.textContent = dLabel || "Volume";
    var aria = (global.DrumScore && global.DrumScore.liveAria)
      ? global.DrumScore.liveAria(timing, dyn, want, got)
      : [tLabel, dLabel].filter(Boolean).join(". ");
    if (aria) setLive(aria);
  }

  function setPulse(beat) {
    ["metro-pulse", "metro-pulse-live"].forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      el.classList.remove("is-on", "is-accent");
      el.classList.add("is-on");
      if (beat === 0) el.classList.add("is-accent");
      if (el._pulseClear) clearTimeout(el._pulseClear);
      el._pulseClear = setTimeout(function () {
        el.classList.remove("is-on", "is-accent");
      }, 120);
    });
  }

  function setStreak(n) {
    var el = document.getElementById("streak");
    if (!el) return;
    if (!n) {
      el.hidden = true;
      el.textContent = "";
      return;
    }
    el.hidden = false;
    el.textContent = "Hit streak " + n;
  }

  function flashPad(hand, vel, x, y) {
    var dock = document.getElementById("pad");
    var pad = (hand === "L" || hand === "R") ? document.getElementById("pad-" + hand.toLowerCase()) : null;
    if (!pad && dock) pad = dock;
    if (!pad) return;
    pad.classList.add("is-hit");
    if (hand === "L" || hand === "R") {
      pad.classList.add("hit-" + hand);
      setTimeout(function () { pad.classList.remove("hit-" + hand); pad.classList.remove("is-hit"); }, 140);
    } else {
      setTimeout(function () { pad.classList.remove("is-hit"); }, 140);
    }
    if (vel) {
      pad.classList.add("hit-vel-" + vel);
      setTimeout(function () { pad.classList.remove("hit-vel-" + vel); }, 140);
    }
    var ripple = pad.querySelector(".ripple");
    if (ripple && x != null && y != null) {
      var box = pad.getBoundingClientRect();
      var size = vel === "f" || vel === "ff" ? 84 : vel === "p" || vel === "pp" ? 40 : 58;
      ripple.hidden = false;
      ripple.style.width = size + "px";
      ripple.style.height = size + "px";
      ripple.style.left = (x - box.left - size / 2) + "px";
      ripple.style.top = (y - box.top - size / 2) + "px";
      ripple.classList.remove("is-pop");
      void ripple.offsetWidth;
      ripple.classList.add("is-pop");
    }
  }

  function updateHud(state, raw) {
    var el = document.getElementById("count");
    var view = document.querySelector("#app .staff-view");
    if (!el || state.phase !== "run") return;
    if (raw < 0 && state.countIn) {
      var n = Math.floor(raw + 4) + 1;
      if (n < 1) n = 1;
      if (n > 4) n = 4;
      var num = String(n);
      el.textContent = num;
      el.className = "count is-num";
      if (view) view.classList.add("is-countin");
      var hud = document.getElementById("live-hud");
      if (hud) hud.hidden = true;
      if (num !== state.shownCount) {
        state.shownCount = num;
        setLive(num);
      }
      return;
    }
    if (view) view.classList.remove("is-countin");
    el.textContent = "";
    el.className = "count";
    if (state.liveTiming || state.liveDyn || state.liveWant || state.liveGot) {
      setLivePair(state.liveTiming, state.liveDyn, state.liveWant, state.liveGot);
    }
    setStreak(state.streak);
  }

  function refreshAudioStatus() {
    var st = global.DrumAudio && global.DrumAudio.status ? global.DrumAudio.status() : null;
    if (!st) return;
    var nodes = document.querySelectorAll(".audio-status");
    var i;
    for (i = 0; i < nodes.length; i++) {
      var btn = nodes[i];
      var compact = btn.classList.contains("is-pill");
      btn.textContent = compact
        ? (st.muted ? "Muted" : (st.unlocked ? "On" : "Tap"))
        : st.label;
      btn.setAttribute("aria-pressed", st.muted ? "true" : "false");
      btn.className = "audio-status" + (compact ? " is-pill" : "") +
        " is-" + (st.muted ? "muted" : (st.unlocked ? "on" : "locked"));
      if (compact && st.unlocked && !st.muted) btn.hidden = true;
      else btn.hidden = false;
    }
    var muteBtn = document.getElementById("mute");
    if (muteBtn) {
      muteBtn.textContent = st.muted ? "Sound off" : "Sound on";
      muteBtn.setAttribute("aria-pressed", st.muted ? "true" : "false");
    }
  }

  function refreshMuteButton() {
    refreshAudioStatus();
  }

  function refreshMetroButton(on) {
    var btn = document.getElementById("metro");
    if (!btn) return;
    btn.textContent = on ? "Clicks on" : "Clicks off";
    btn.setAttribute("aria-pressed", on ? "true" : "false");
  }

  function refreshPulseVoiceButton(mode) {
    var btn = document.getElementById("pulse-voice");
    if (!btn) return;
    var voice = mode === "metro" ? "metro" : "count";
    btn.textContent = pulseVoiceLabel(voice);
    btn.setAttribute("aria-pressed", voice === "count" ? "true" : "false");
    btn.setAttribute(
      "aria-label",
      "Pulse voice: " + pulseVoiceLabel(voice) + ". Tap to switch."
    );
  }

  function refreshBpm(bpm) {
    var el = document.getElementById("metro-bpm");
    if (el) el.textContent = String(bpm);
    var title = document.querySelector("#app h1.chart-title span:last-child");
    if (title) title.textContent = bpm + " BPM";
  }

  function refreshPractice(state) {
    var speed = document.getElementById("practice-speed");
    if (speed) speed.textContent = speedLabel(state.speed);
    var loop = document.getElementById("loop-mode");
    if (loop) {
      loop.textContent = loopLabel(state.loopMode);
      loop.setAttribute("aria-pressed", state.loopMode === "off" ? "false" : "true");
    }
    var cin = document.getElementById("count-in");
    if (cin) {
      cin.textContent = state.countIn ? "Count-in on" : "Count-in off";
      cin.setAttribute("aria-pressed", state.countIn ? "true" : "false");
    }
    var ms = document.getElementById("latency-ms");
    var parts = latencyParts(state);
    if (ms) ms.textContent = parts.total + " ms";
    var slider = document.getElementById("latency-slider");
    if (slider) {
      slider.value = String(parts.manual);
      slider.setAttribute("aria-valuenow", String(parts.manual));
    }
    var sliderMs = document.getElementById("latency-slider-ms");
    if (sliderMs) sliderMs.textContent = parts.manual + " ms";
    refreshLatencyReadout(state, parts);
    var vol = document.getElementById("volume");
    if (vol) vol.value = String(Math.round((state.volume == null ? 1 : state.volume) * 100));
  }

  function refreshLatencyReadout(state, parts) {
    var el = document.getElementById("latency-readout");
    if (!el) return;
    parts = parts || latencyParts(state || {});
    el.textContent = "Device " + parts.reported + " ms · Manual " + parts.manual +
      " ms · Total " + parts.total + " ms";
  }

  var starRevealTimers = [];

  function clearStarRevealTimers() {
    while (starRevealTimers.length) {
      clearTimeout(starRevealTimers.pop());
    }
  }

  function revealResultStars() {
    clearStarRevealTimers();
    var report = document.getElementById("report");
    if (!report || report.getAttribute("data-star-reveal") !== "1") return;
    var row = document.getElementById("score-stars");
    var grade = document.getElementById("score-grade");
    var stars = row ? row.querySelectorAll(".star.is-on") : [];
    var reduce = prefersReduce();
    var stagger = 280;
    var i;
    if (reduce) {
      report.classList.add("is-stars-done");
      for (i = 0; i < stars.length; i++) stars[i].classList.add("is-popped");
      if (grade) grade.classList.add("is-shown");
      return;
    }
    report.classList.add("is-revealing");
    for (i = 0; i < stars.length; i++) {
      (function (el, delay) {
        starRevealTimers.push(setTimeout(function () {
          el.classList.add("is-popped");
        }, delay));
      })(stars[i], i * stagger);
    }
    if (grade) {
      starRevealTimers.push(setTimeout(function () {
        grade.classList.add("is-shown");
      }, Math.max(0, (stars.length - 1) * stagger + 80)));
    }
    starRevealTimers.push(setTimeout(function () {
      report.classList.add("is-stars-done");
      report.classList.remove("is-revealing");
    }, stars.length * stagger + 120));
  }

  global.DrumUI = {
    esc: esc,
    html: html,
    mountStaff: mountStaff,
    movePlayhead: movePlayhead,
    placePlayhead: placePlayhead,
    barsPerPage: currentPageSize,
    measureBarsPerPage: measureBarsPerPage,
    setMarker: setMarker,
    setStick: setStick,
    setLive: setLive,
    setLivePair: setLivePair,
    setPulse: setPulse,
    setStreak: setStreak,
    flashPad: flashPad,
    updateHud: updateHud,
    refreshMuteButton: refreshMuteButton,
    refreshAudioStatus: refreshAudioStatus,
    refreshMetroButton: refreshMetroButton,
    refreshPulseVoiceButton: refreshPulseVoiceButton,
    refreshBpm: refreshBpm,
    refreshPractice: refreshPractice,
    refreshLatencyReadout: refreshLatencyReadout,
    refreshBar: refreshBar,
    loopOpts: loopOpts,
    nextFor: nextFor,
    prefersReduce: prefersReduce,
    isFullscreen: isFullscreen,
    refreshFsButton: refreshFsButton,
    nativeFullscreenAvailable: nativeFullscreenAvailable,
    revealResultStars: revealResultStars,
    openBuddyPicker: openBuddyPicker,
    setBuddyRedraw: setBuddyRedraw,
    journeyPick: journeyPick
  };
})(window);
