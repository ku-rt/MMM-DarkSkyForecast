/*********************************

  Node Helper for MMM-DarkSkyForecast.

  This helper is responsible for the data pull from Pirate Weather
  (a Dark Sky-compatible drop-in replacement).
  At a minimum the API key, Latitude and Longitude parameters
  must be provided. If any of these are missing, the request
  will not be executed, and instead an error will be output
  to the MagicMirror log.

  Optional parameters:
    units - one of "ca", "uk", "us", or "si"
    lang  - Any of the languages Pirate Weather supports

  The Pirate Weather API request looks like this:
    https://api.pirateweather.net/forecast/API_KEY/LATITUDE,LONGITUDE?units=XXX&lang=YY

*********************************/

const NodeHelper = require("node_helper");

module.exports = NodeHelper.create({

  start: function() {
    console.log("====================== Starting node_helper for module [" + this.name + "]");
  },

  formatTimestamp: function() {
    return new Date().toLocaleString("en-GB", {
      day: "numeric",
      month: "short",
      year: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false
    }).replace(",", "");
  },

  socketNotificationReceived: async function(notification, payload) {
    if (notification === "DARK_SKY_FORECAST_GET") {

      if (!payload.apikey) {
        console.log("[MMM-DarkSkyForecast] " + this.formatTimestamp() + " ** ERROR ** No API key configured. Get an API key at https://pirateweather.net");
        return;
      }

      if (!payload.latitude || !payload.longitude) {
        console.log("[MMM-DarkSkyForecast] " + this.formatTimestamp() + " ** ERROR ** Latitude and/or longitude not provided.");
        return;
      }

      // Normalize legacy Dark Sky "uk2" unit code to Pirate Weather's "uk"
      const units = payload.units === "uk2" ? "uk" : payload.units;

      const url = "https://api.pirateweather.net/forecast/" +
        encodeURIComponent(payload.apikey) + "/" +
        encodeURIComponent(payload.latitude) + "," + encodeURIComponent(payload.longitude) +
        "?units=" + encodeURIComponent(units) +
        "&lang=" + encodeURIComponent(payload.language);
        // + "&exclude=minutely"

      try {
        const response = await fetch(url);
        if (!response.ok) {
          throw new Error("HTTP status " + response.status);
        }

        const resp = await response.json();
        resp.instanceId = payload.instanceId;
        this.sendSocketNotification("DARK_SKY_FORECAST_DATA", resp);

      } catch (error) {
        console.log("[MMM-DarkSkyForecast] " + this.formatTimestamp() + " ** ERROR ** " + error.message);
      }
    }
  }

});
