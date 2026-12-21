/* ShreeCare interactive Leaflet map for Bhopal.
 * Locality markers are approximate demo positions — not real hospital coordinates.
 * Future API records with valid lat/lng are rendered separately via Map_.renderHospitals().
 */
(() => {
  const mapEl = document.getElementById("bhopalMap");
  if (!mapEl || !window.L) return;

  const esc = window.esc || (v => String(v ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c])));

  const DEFAULT_CENTER = [23.225, 77.420];
  const DEFAULT_ZOOM = 11.5;

  // Approximate centre coordinates for the 6 Bhopal demo localities
  const localities = {
    "Shyamla Hills": [23.238, 77.392],
    "Kolar Road": [23.178, 77.420],
    "New Market": [23.232, 77.402],
    "Arera Colony": [23.213, 77.435],
    "BHEL": [23.265, 77.465],
    "Hoshangabad Road": [23.185, 77.455]
  };

  const map = L.map("bhopalMap", {
    scrollWheelZoom: false,
    zoomControl: false
  }).setView(DEFAULT_CENTER, DEFAULT_ZOOM);

  // Move zoom controls to bottom-right for a cleaner corner layout
  L.control.zoom({ position: "bottomright" }).addTo(map);

  // Light, calm map tiles (OpenStreetMap data via CartoDB Positron)
    // Free OpenStreetMap tiles (no API key required)
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  }).addTo(map);


  // Separate layers so refreshing live hospital pins never removes locality pins
  const localityLayer = L.layerGroup().addTo(map);
  const hospitalLayer = L.layerGroup().addTo(map);
  const markersByLocality = {};

  function makePinIcon(isActive) {
    return L.divIcon({
      className: "sc-pin-wrap",
      html: `<span class="sc-pin${isActive ? " is-active" : ""}"></span>`,
      iconSize: isActive ? [24, 24] : [18, 18],
      iconAnchor: isActive ? [12, 12] : [9, 9],
      popupAnchor: [0, -12]
    });
  }

  function makeHospitalIcon() {
    return L.divIcon({
      className: "sc-pin-wrap",
      html: `<span class="sc-pin sc-pin-hospital"></span>`,
      iconSize: [20, 20],
      iconAnchor: [10, 10],
      popupAnchor: [0, -12]
    });
  }

  const select = document.getElementById("mapLocality");
  const prefersReducedMotion = () =>
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function moveMap(center, zoom) {
    if (prefersReducedMotion()) {
      map.setView(center, zoom);
    } else {
      map.flyTo(center, zoom, { duration: 0.65 });
    }
  }

  function highlightMarker(localityName) {
    Object.entries(markersByLocality).forEach(([name, marker]) => {
      marker.setIcon(makePinIcon(name === localityName));
    });
  }

  function focusLocality(localityName, openPopup = false) {
    if (select) select.value = localityName || "";
    highlightMarker(localityName || "");

    if (!localityName || !localities[localityName]) {
      moveMap(DEFAULT_CENTER, DEFAULT_ZOOM);
      return;
    }

    moveMap(localities[localityName], 13.5);
    if (openPopup && markersByLocality[localityName]) {
      markersByLocality[localityName].openPopup();
    }
  }

  // Build dropdown options and the 6 locality pins
  Object.entries(localities).forEach(([name, coords]) => {
    if (select) {
      const option = document.createElement("option");
      option.value = name;
      option.textContent = name;
      select.append(option);
    }

    const marker = L.marker(coords, { icon: makePinIcon(false) })
      .addTo(localityLayer)
      .bindPopup(
        `<div class="sc-popup">
          <strong>${esc(name)}</strong>
          <p>Approximate locality marker · demo</p>
          <button type="button" class="map-show" data-locality="${esc(name)}">Show hospitals here</button>
        </div>`
      );

    markersByLocality[name] = marker;
  });

  // Compact "Reset view" button in top-right corner
  const ResetControl = L.Control.extend({
    options: { position: "topright" },
    onAdd() {
      const btn = L.DomUtil.create("button", "sc-map-reset");
      btn.type = "button";
      btn.title = "Reset view to all of Bhopal";
      btn.textContent = "Reset view";
      L.DomEvent.disableClickPropagation(btn);
      btn.addEventListener("click", () => {
        focusLocality("");
        document.dispatchEvent(
          new CustomEvent("shreecare:locality", { detail: { locality: "" } })
        );
      });
      return btn;
    }
  });
  new ResetControl().addTo(map);

  // Popup "Show hospitals here" button updates dropdown + filters cards
  map.on("popupopen", event => {
    const button = event.popup.getElement()?.querySelector(".map-show");
    if (!button) return;
    button.addEventListener("click", () => {
      const name = button.dataset.locality || "";
      focusLocality(name, false);
      document.dispatchEvent(
        new CustomEvent("shreecare:locality", { detail: { locality: name } })
      );
      map.closePopup();
    });
  });

  // Dropdown change pans map and syncs cards/chips
  if (select) {
    select.addEventListener("change", () => {
      const name = select.value;
      focusLocality(name, Boolean(name));
      document.dispatchEvent(
        new CustomEvent("shreecare:locality", { detail: { locality: name } })
      );
    });
  }

  // Exposed API for hospitals.js and future FastAPI/MySQL records
  window.Map_ = {
    localities: Object.keys(localities),
    focusLocality,
    renderHospitals(records) {
      hospitalLayer.clearLayers();
      if (!Array.isArray(records)) return;

      records.forEach(h => {
        if (h.lat == null || h.lng == null || h.lat === "" || h.lng === "") return;
        const lat = Number(h.lat);
        const lng = Number(h.lng);
        if (!Number.isFinite(lat) || !Number.isFinite(lng) || (lat === 0 && lng === 0)) return;

        L.marker([lat, lng], { icon: makeHospitalIcon() })
          .addTo(hospitalLayer)
          .bindPopup(
            `<div class="sc-popup">
              <strong>${esc(h.name || h.n || "Hospital")}</strong>
              <p>${esc(h.locality || h.l || "")}</p>
              <small>Connected hospital record</small>
            </div>`
          );
      });
    }
  };

  setTimeout(() => map.invalidateSize(), 250);
})();
