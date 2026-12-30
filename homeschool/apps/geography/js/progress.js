(function (global) {
  "use strict";

  function progressKey() {
    if (global.HS && typeof global.HS.progressKey === "function") return global.HS.progressKey("geography");
    return "hs.progress.standalone.geography";
  }

  function blank() {
    return {
      stamps: {},
      pins: [],
      done: {},
      stars: 0,
      flights: 0,
      journey: null,
      history: []
    };
  }

  function load() {
    try {
      var raw = localStorage.getItem(progressKey());
      if (!raw) return blank();
      var data = JSON.parse(raw);
      if (!data || typeof data !== "object") return blank();
      data.stamps = data.stamps || {};
      data.pins = data.pins || [];
      data.done = data.done || {};
      data.stars = data.stars || 0;
      data.flights = data.flights || 0;
      if (data.journey && typeof data.journey !== "object") data.journey = null;
      if (!Array.isArray(data.history)) data.history = [];
      return data;
    } catch (e) {
      return blank();
    }
  }

  function save(data) {
    try {
      data.updatedAt = new Date().toISOString();
      localStorage.setItem(progressKey(), JSON.stringify(data));
    } catch (e) {}
  }

  function mark(flightId, activity) {
    var data = load();
    data.done[flightId] = data.done[flightId] || [];
    if (data.done[flightId].indexOf(activity) === -1) {
      data.done[flightId].push(activity);
    }
    save(data);
    return data;
  }

  function addPin(id) {
    var data = load();
    if (data.pins.indexOf(id) === -1) {
      data.pins.push(id);
      data.flights += 1;
      save(data);
      return true;
    }
    return false;
  }

  function addStamp(id) {
    var data = load();
    if (data.stamps[id]) return false;
    data.stamps[id] = true;
    data.stars += 1;
    if (global.GeoJourney && typeof global.GeoJourney.onStamp === "function") {
      global.GeoJourney.onStamp(data, id, null);
    }
    data.history = data.history || [];
    data.history.unshift({
      id: id,
      at: new Date().toISOString(),
      kind: "stamp"
    });
    if (data.history.length > 40) data.history.length = 40;
    save(data);
    return true;
  }

  function addStar() {
    var data = load();
    data.stars += 1;
    save(data);
    return data.stars;
  }

  function saveJourney(journey) {
    var data = load();
    if (global.GeoJourney && typeof global.GeoJourney.writeInto === "function") {
      global.GeoJourney.writeInto(data, journey);
    } else {
      data.journey = journey;
    }
    save(data);
    return data;
  }

  global.HSProgress = {
    get key() { return progressKey(); },
    load: load,
    save: save,
    mark: mark,
    addPin: addPin,
    addStamp: addStamp,
    addStar: addStar,
    saveJourney: saveJourney
  };
})(window);
