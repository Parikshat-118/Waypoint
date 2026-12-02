import { icon } from "./icons.js";

const regionViews = {
  All: [[20, 8], 1.85],
  Asia: [[34, 98], 3.15],
  Europe: [[50, 15], 3.85],
  Africa: [[4, 19], 3.15],
  Americas: [[10, -83], 2.75],
  Oceania: [[-20, 151], 3.05]
};

const labelLocations = {
  AU: [-25.5, 134], BR: [-10, -53], CA: [57, -105], CL: [-36, -72], CN: [37, 104],
  ID: [-4, 120], IN: [22.6, 79.5], JP: [39.4, 140.5], KP: [40.25, 126.1], KR: [36, 127.9],
  MY: [3.7, 102], NO: [65, 13], NZ: [-42, 171.5], RU: [60, 92], US: [39.5, -101]
};

const oceanNames = [
  ["NORTH PACIFIC OCEAN", 31, 155, 2.8], ["SOUTH PACIFIC OCEAN", -29, -126, 2.5],
  ["NORTH ATLANTIC OCEAN", 32, -42, 2.4], ["SOUTH ATLANTIC OCEAN", -24, -22, 2.7],
  ["INDIAN OCEAN", -19, 77, 2.8], ["ARCTIC OCEAN", 77, -45, 2.7],
  ["Sea of Japan", 41, 134, 4], ["East China Sea", 28, 125.2, 4],
  ["Philippine Sea", 23, 138, 4], ["Yellow Sea", 34, 122.8, 5.2],
  ["Sea of Okhotsk", 52, 150, 4], ["South China Sea", 15, 116, 4],
  ["Mediterranean Sea", 34.5, 18, 4], ["Arabian Sea", 17, 64, 4],
  ["Bay of Bengal", 15, 88, 4], ["Coral Sea", -18, 155, 4],
  ["Caribbean Sea", 14, -73, 4.2], ["Gulf of Mexico", 24, -89, 4.3]
];

const eastAsiaCities = [
  ["Beijing", 39.91, 116.4], ["Shanghai", 31.23, 121.47], ["Seoul", 37.56, 126.97],
  ["Busan", 35.17, 129.08], ["Taipei", 25.03, 121.56],
  ["Sapporo", 43.06, 141.35], ["Sendai", 38.27, 140.87], ["Fukuoka", 33.59, 130.4],
  ["Vladivostok", 43.12, 131.89], ["Naha", 26.21, 127.68]
];

const initialView = [[35.9, 134.2], 4.65];
const largeCountryViews = {
  FJ: [[-17.8, 178.2], 6.2], FR: [[46.55, 2.7], 5.45], NZ: [[-41.3, 173], 5.1],
  RU: [[59.5, 91], 3], US: [[39.4, -98.5], 4.1], NO: [[64, 15], 4.6]
};
const palettes = {
  Asia: "#ebeee0", Europe: "#ecf0e4", Africa: "#f0efe0",
  Americas: "#edf0e3", Oceania: "#eff0e4", default: "#eef1e9"
};

export function createExplorerMap(countries, onCountry, onPlace) {
  const map = L.map("map", {
    zoomControl: false, attributionControl: false, minZoom: 1.35, maxZoom: 13,
    zoomSnap: .15, zoomDelta: .75, scrollWheelZoom: false,
    maxBounds: [[-83, -215], [84, 215]], maxBoundsViscosity: .35
  }).setView(initialView[0], initialView[1]);
  const countriesByNumber = new Map(countries.map(country => [country.ccn3, country]));
  const countryLayers = new Map();
  const labels = L.layerGroup().addTo(map);
  const markers = L.layerGroup().addTo(map);
  const placeMarkers = new Map();
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let chosen = "";
  let activePlace = "";
  let region = "All";
  let loadedBoundaries = false;
  let pendingFit = null;

  function addLabel(text, coords, className) {
    const content = document.createElement("div");
    content.textContent = text;
    if (className === "city-label") content.prepend(document.createElement("span"));
    const label = L.divIcon({ html: content, className, iconSize: [144, 17], iconAnchor: [72, 8] });
    L.marker(coords, { icon: label, interactive: false, keyboard: false }).addTo(labels);
  }

  function drawLabels() {
    labels.clearLayers();
    const zoom = map.getZoom();
    const bounds = map.getBounds().pad(.08);
    const occupied = [];
    const ordered = [...countries].sort((a, b) => (b.area || 0) - (a.area || 0));
    const chosenCountry = countries.find(country => country.cca2 === chosen);
    if (chosenCountry) ordered.unshift(chosenCountry);
    for (const country of new Set(ordered)) {
      const coords = labelLocations[country.cca2] || country.latlng;
      const isCurrent = country.cca2 === chosen;
      const minimumArea = zoom < 2.6 ? 1500000 : zoom < 3.8 ? 420000 : zoom < 4.8 ? 77000 : zoom < 5.9 ? 21000 : 2500;
      if (!coords?.length || !bounds.contains(coords) || (!isCurrent && country.area < minimumArea)) continue;
      if (!isCurrent && region !== "All" && country.region !== region) continue;
      const point = map.latLngToContainerPoint(coords);
      if (occupied.some(other => Math.abs(point.x - other.x) < 105 && Math.abs(point.y - other.y) < 30)) continue;
      occupied.push(point);
      addLabel(country.name.common, coords, isCurrent ? "map-label is-current" : "map-label");
    }
    for (const [name, lat, lon, minZoom] of oceanNames) {
      if (zoom >= minZoom && bounds.contains([lat, lon])) addLabel(name, [lat, lon], "ocean-label");
    }
    if (zoom >= 4.5 && zoom <= 7.5) {
      for (const [name, lat, lon] of eastAsiaCities) {
        if (bounds.contains([lat, lon])) addLabel(name, [lat, lon], "city-label");
      }
    }
  }

  function styleFor(country) {
    if (country?.cca2 === chosen) return { color: "#53866b", weight: 1.45, fillColor: "#a9ceb0", fillOpacity: 1 };
    const muted = region !== "All" && country?.region !== region;
    return {
      color: muted ? "#d5ded3" : "#b9cbbd", weight: .8,
      fillColor: muted ? "#e9eee7" : palettes[country?.region] || palettes.default, fillOpacity: 1
    };
  }

  const grid = L.layerGroup().addTo(map);
  for (let lat = -75; lat <= 80; lat += 5) {
    L.polyline([[lat, -205], [lat, 205]], { color: "#c1dcd7", opacity: .48, weight: .7, interactive: false }).addTo(grid);
  }
  for (let lon = -205; lon <= 205; lon += 5) {
    L.polyline([[-83, lon], [84, lon]], { color: "#c1dcd7", opacity: .48, weight: .7, interactive: false }).addTo(grid);
  }

  const boundaries = L.geoJSON(null, {
    style: feature => styleFor(countriesByNumber.get(String(feature.id))),
    onEachFeature(feature, layer) {
      const country = countriesByNumber.get(String(feature.id));
      if (!country) return;
      countryLayers.set(country.cca2, layer);
      layer.on("click", () => onCountry(country));
      layer.on("mouseover", () => layer.setStyle({ ...styleFor(country), fillColor: country.cca2 === chosen ? "#a9ceb0" : "#cbded0" }));
      layer.on("mouseout", () => layer.setStyle(styleFor(country)));
    }
  }).addTo(map);

  const mapStatus = document.getElementById("map-status");
  async function loadBoundaries() {
    try {
      const response = await fetch("./assets/boundaries.json");
      if (!response.ok) throw new Error("Map boundaries unavailable");
      const data = await response.json();
      boundaries.addData(topojson.feature(data, data.objects.countries));
      loadedBoundaries = true;
      refreshCountryStyles();
      if (pendingFit?.cca2 === chosen) fitCountry(pendingFit, false);
      pendingFit = null;
    } catch {
      mapStatus.textContent = "Map boundaries couldn’t load. Country search is still available.";
      mapStatus.hidden = false;
    }
  }

  function refreshCountryStyles() {
    for (const [code, layer] of countryLayers) {
      layer.setStyle(styleFor(countriesByNumber.get(String(layer.feature.id))));
      if (code === chosen) layer.bringToFront();
    }
    drawLabels();
  }

  function camera(coords, zoom, animate) {
    if (reduceMotion || !animate) map.setView(coords, zoom, { animate: false });
    else map.flyTo(coords, zoom, { duration: .7 });
  }

  function fitCountry(country, animate = true) {
    if (country.cca2 === "JP") {
      camera(initialView[0], map.getSize().x < 530 ? 4.2 : initialView[1], animate);
      return;
    }
    const preferred = largeCountryViews[country.cca2];
    if (preferred) {
      camera(preferred[0], Math.max(2.65, preferred[1] - (map.getSize().x < 530 ? .35 : 0)), animate);
      return;
    }
    const bounds = countryLayers.get(country.cca2)?.getBounds();
    if (bounds?.isValid() && bounds.getEast() - bounds.getWest() < 110) {
      const zoom = Math.min(7.1, map.getBoundsZoom(bounds, false, [90, 150]));
      camera(bounds.getCenter(), zoom, animate);
    } else if (country.latlng?.length) {
      if (!loadedBoundaries) pendingFit = country;
      camera(country.latlng, 5.5, animate);
    }
  }

  function clearPlaceFocus() {
    activePlace = "";
    map.closePopup();
    for (const marker of placeMarkers.values()) marker.getElement()?.classList.remove("is-current");
  }

  function setPlaces(places) {
    clearPlaceFocus();
    markers.clearLayers();
    placeMarkers.clear();
    for (const place of [...places].reverse()) {
      if (!place.coords) continue;
      const pin = L.divIcon({ html: icon("pin"), className: "map-pin", iconSize: [28, 28], iconAnchor: [14, 14], popupAnchor: [0, -13] });
      const marker = L.marker(place.coords, { icon: pin, title: place.name, autoPanOnFocus: false, riseOnHover: true });
      const content = document.createElement("div");
      const title = document.createElement("strong");
      title.className = "popup-title";
      title.textContent = place.name;
      const location = document.createElement("span");
      location.className = "popup-location";
      location.textContent = place.location;
      const link = document.createElement("a");
      link.className = "popup-link";
      link.href = place.url;
      link.target = "_blank";
      link.rel = "noreferrer";
      link.textContent = "Read the guide";
      content.append(title, location, link);
      if (place.imageCredit) {
        const credit = link.cloneNode();
        credit.href = place.imageCredit;
        credit.textContent = "Photo credit";
        credit.classList.add("popup-credit");
        content.append(credit);
      }
      marker.bindPopup(content, { autoPanPaddingTopLeft: [12, 105], maxWidth: 235 });
      marker.on("click", () => { highlightPlace(place); onPlace(place); });
      markers.addLayer(marker);
      placeMarkers.set(place.name, marker);
    }
  }

  function highlightPlace(place) {
    placeMarkers.get(activePlace)?.getElement()?.classList.remove("is-current");
    activePlace = place.name;
    placeMarkers.get(activePlace)?.getElement()?.classList.add("is-current");
  }

  function focusPlace(place) {
    const marker = placeMarkers.get(place.name);
    if (!marker) return false;
    highlightPlace(place);
    const zoom = Math.max(map.getZoom(), 8);
    const point = map.project(place.coords, zoom);
    const coords = map.unproject(point.subtract([0, map.getSize().y < 520 ? 49 : 16]), zoom);
    map.stop();
    if (reduceMotion || (map.getZoom() === zoom && map.getCenter().distanceTo(coords) < 1)) {
      camera(coords, zoom, false);
      marker.openPopup();
    } else {
      map.once("moveend", () => {
        if (activePlace === place.name && placeMarkers.get(place.name) === marker) marker.openPopup();
      });
      camera(coords, zoom, true);
    }
    return true;
  }

  map.on("moveend", drawLabels);
  map.on("zoomend", () => {
    document.getElementById("zoom-in").disabled = map.getZoom() >= map.getMaxZoom();
    document.getElementById("zoom-out").disabled = map.getZoom() <= map.getMinZoom();
  });
  map.getContainer().addEventListener("wheel", event => {
    if (!event.ctrlKey && !event.metaKey) return;
    event.preventDefault();
    map.setZoomAround(map.mouseEventToContainerPoint(event), map.getZoom() + (event.deltaY < 0 ? .3 : -.3));
  }, { passive: false });
  new ResizeObserver(() => map.invalidateSize({ pan: false, debounceMoveend: true })).observe(map.getContainer());
  loadBoundaries();
  drawLabels();

  return {
    fitCountry, setPlaces, focusPlace,
    select(country, animate = true) {
      chosen = country.cca2;
      refreshCountryStyles();
      fitCountry(country, animate);
    },
    setRegion(nextRegion, moveCamera = true) {
      if (moveCamera) pendingFit = null;
      region = nextRegion;
      refreshCountryStyles();
      if (moveCamera) camera(...regionViews[region], true);
    },
    zoomIn: () => map.zoomIn(),
    zoomOut: () => map.zoomOut()
  };
}
