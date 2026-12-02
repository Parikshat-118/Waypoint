import { hydrateIcons, icon } from "./icons.js";
import { addPlaceDetails, getCountries, getCountrySummary, getFeatured, getGuidePlaces, getPopulation, guideName, wikiArticle } from "./data.js";
import { createExplorerMap } from "./explorer-map.js";

const el = id => document.getElementById(id);
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const compactNumber = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });
const number = new Intl.NumberFormat("en");
const wikivoyage = "https://en.wikivoyage.org";
const commonAliases = {
  GB: ["UK", "Britain", "Great Britain", "England"],
  US: ["USA", "United States of America", "America"], KR: ["Republic of Korea", "Korea"],
  AE: ["UAE"], CZ: ["Czech Republic"], TR: ["Turkey"], IN: ["Bharat"], JP: ["Nippon"]
};

const state = {
  countries: [], country: null, map: null, region: "All",
  places: [], category: "All", activePlace: "", panel: "explore", selection: 0,
  placeStatus: "loading", placeSource: "", saved: readSaved()
};
const guideCache = new Map();
const populationCache = new Map();

function node(tag, className, content) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (content !== undefined) element.textContent = content;
  return element;
}

function symbol(name, className) {
  const element = node("span", className);
  element.dataset.icon = name;
  element.innerHTML = icon(name);
  return element;
}

function button(className, label) {
  const element = node("button", className, label);
  element.type = "button";
  return element;
}

function externalLink(text, href) {
  const link = node("a", "", text);
  link.href = href;
  link.target = "_blank";
  link.rel = "noreferrer";
  return link;
}

function flag(code) {
  const img = node("img", "flag");
  img.src = "./assets/flags/" + code.toLowerCase() + ".svg";
  img.alt = "";
  img.addEventListener("error", () => { img.hidden = true; }, { once: true });
  return img;
}

function readSaved() {
  try {
    const value = JSON.parse(localStorage.getItem("waypoint-saved-v1"));
    if (Array.isArray(value)) return value.filter(item => item && typeof item.key === "string" && typeof item.code === "string");
  } catch {
    // The explorer still works when storage is disabled.
  }
  return [];
}

let toastTimer;
function toast(text) {
  clearTimeout(toastTimer);
  const alert = el("toast");
  alert.textContent = text;
  alert.hidden = false;
  toastTimer = setTimeout(() => { alert.hidden = true; }, 2400);
}

function bookmark(key, code, place, control) {
  const existing = state.saved.some(item => item.key === key);
  const target = place?.name || state.countries.find(country => country.cca2 === code)?.name.common || code;
  state.saved = existing ? state.saved.filter(item => item.key !== key) : [...state.saved, { key, code, place }];
  try {
    localStorage.setItem("waypoint-saved-v1", JSON.stringify(state.saved));
  } catch {
    // Keep the current session's shortlist if browser storage is unavailable.
  }
  setBookmark(control, key, target);
  renderSavedCount();
  if (state.panel === "saved") renderSaved();
  toast(existing ? target + " removed from Saved" : target + " saved");
}

function setBookmark(control, key, name) {
  const saved = state.saved.some(item => item.key === key);
  control.setAttribute("aria-pressed", saved);
  control.setAttribute("aria-label", (saved ? "Remove " : "Save ") + name);
  control.title = (saved ? "Remove " : "Save ") + name;
}

function renderSavedCount() {
  const count = el("saved-count");
  count.textContent = state.saved.length;
  count.hidden = !state.saved.length;
}

function setPanel(panel, scroll = false) {
  state.panel = panel;
  const saved = panel === "saved";
  el("saved-tab").classList.toggle("is-active", saved);
  el("explore-tab").classList.toggle("is-active", !saved);
  el("saved-tab").setAttribute("aria-pressed", saved);
  el("explore-tab").setAttribute("aria-pressed", !saved);
  el("country-panel").hidden = saved;
  el("saved-panel").hidden = !saved;
  if (saved) renderSaved();
  el("details").scrollTop = 0;
  if (scroll && matchMedia("(max-width: 750px)").matches) {
    el("details").scrollIntoView({ behavior: reducedMotion ? "instant" : "smooth", block: "start" });
  }
}

function renderFacts(country, estimates = country.population) {
  const currencies = Object.keys(country.currencies || {}).join(", ");
  const languages = Object.values(country.languages || {}).join(", ");
  const capital = country.capital?.join(", ");
  const facts = [
    ["Capital", capital, "monument"],
    ["Population", estimates ? compactNumber.format(estimates[0]) : "", "users",
      estimates ? number.format(estimates[0]) + " residents · " + estimates[1] + " · World Bank" : "Population unavailable"],
    ["Currency", currencies, "coin",
      Object.entries(country.currencies || {}).map(([code, value]) => value.name + " (" + code + ")").join(", ")],
    ["Language", languages, "language"]
  ];
  el("facts").replaceChildren(...facts.map(([label, value, glyph, tooltip]) => {
    const card = node("div", "fact");
    const term = node("dt", "", label);
    const definition = node("dd", "", value || "Unavailable");
    card.title = tooltip || value || label + " unavailable";
    card.append(symbol(glyph), term, definition);
    return card;
  }));
}

function showHeroPhoto(url, alt) {
  const image = el("hero-photo");
  if (!url) {
    image.hidden = true;
    image.removeAttribute("src");
    return;
  }
  image.alt = alt;
  image.hidden = false;
  image.src = url;
}

function renderCountry(country, selection) {
  const name = country.name.common;
  el("country-name").textContent = name;
  el("country-region").textContent = (country.subregion || country.region || "Country and territory").toUpperCase();
  const flagImage = el("country-flag");
  flagImage.hidden = false;
  flagImage.src = "./assets/flags/" + country.cca2.toLowerCase() + ".svg";
  el("map-caption-text").textContent = name;
  el("places-caption").textContent = "Where to go in " + name;
  el("country-description").textContent = selection?.description || (name === country.name.official ? "" : country.name.official);
  setBookmark(el("save-country"), country.cca2, name);
  renderFacts(country, populationCache.get(country.cca2) || country.population);
  showHeroPhoto(selection?.cover, country.cca2 === "JP" ? "Historic street in Kyoto" : "");
}

function statusMessage(message, role = "status") {
  const element = node("div", "status-message", message);
  element.setAttribute("role", role);
  el("place-list").append(element);
  return element;
}

function placeRow(place, country, onOpen, savedView = false) {
  const row = node("div", "place-row");
  row.dataset.place = place.name;
  row.classList.toggle("is-current", !savedView && place.name === state.activePlace);
  const main = button("place-main");
  main.title = place.coords ? "Show " + place.name + " on the map" : "Open guide for " + place.name;
  const media = node("span", "place-media");
  const categoryIcons = { Nature: "mountain", Culture: "monument", Cities: "city", Sights: "pin" };
  media.append(symbol(categoryIcons[place.category] || "pin"));
  if (place.image) {
    const photo = node("img");
    photo.alt = "";
    photo.loading = "lazy";
    photo.decoding = "async";
    photo.src = place.image;
    photo.addEventListener("error", () => photo.remove(), { once: true });
    media.append(photo);
  }
  const copy = node("span", "place-text");
  const subtitle = savedView ? country.name.common + " · " + place.category : place.category + " · " + place.location;
  copy.append(node("strong", "", place.name), node("small", "", subtitle));
  main.append(media, copy);
  main.addEventListener("click", onOpen);
  const save = button("icon-button place-bookmark");
  save.append(symbol("bookmark"));
  const key = country.cca2 + ":" + place.name;
  setBookmark(save, key, place.name);
  save.addEventListener("click", () => {
    const currentPlace = state.country === country && state.places.find(entry => entry.name === place.name);
    bookmark(key, country.cca2, currentPlace || place, save);
  });
  row.append(main, save);
  return row;
}

function visiblePlaces() {
  return state.places.filter(place => state.category === "All" || place.category === state.category);
}

function highlightRow(place) {
  state.activePlace = place.name;
  for (const row of el("place-list").querySelectorAll("[data-place]")) {
    row.classList.toggle("is-current", row.dataset.place === place.name);
  }
}

function openPlace(place) {
  highlightRow(place);
  if (state.map?.focusPlace(place)) {
    if (matchMedia("(max-width: 750px)").matches) {
      el("map").scrollIntoView({ behavior: reducedMotion ? "instant" : "smooth", block: "center" });
    }
  } else {
    window.open(place.url, "_blank", "noopener,noreferrer");
  }
}

function renderPlaceList() {
  const list = el("place-list");
  const count = el("place-count");
  const credit = el("place-credit");
  list.replaceChildren();
  credit.replaceChildren();
  const entries = visiblePlaces();
  count.hidden = !state.places.length;
  count.textContent = entries.length + (entries.length === 1 ? " place" : " places");
  if (state.placeStatus === "loading") {
    statusMessage("Finding places to visit…");
    return;
  }
  if (state.placeStatus === "error") {
    const message = statusMessage("The destination guide couldn’t load.");
    const retry = button("button", "Try again");
    retry.addEventListener("click", () => selectCountry(state.country, { history: false, animate: false }));
    message.append(document.createElement("br"), retry);
  }
  if (!entries.length && state.placeStatus !== "error") statusMessage("This guide doesn’t list any destinations yet.");
  for (const place of entries) list.append(placeRow(place, state.country, () => openPlace(place)));
  if (state.placeSource === "featured") credit.textContent = "Featured selection";
  else credit.append(externalLink("Travel guide on Wikivoyage", wikiArticle(wikivoyage, guideName(state.country))));
}

function renderFilters() {
  const categories = [...new Set(state.places.map(place => place.category))];
  const filters = el("place-filters");
  filters.replaceChildren();
  if (categories.length < 2) return;
  for (const category of ["All", ...categories]) {
    const filter = button("place-filter", category === "All" ? "All places" : category);
    filter.setAttribute("aria-pressed", state.category === category);
    filter.addEventListener("click", () => {
      state.category = category;
      state.activePlace = "";
      for (const control of filters.children) control.setAttribute("aria-pressed", control === filter);
      state.map?.setPlaces(visiblePlaces());
      renderPlaceList();
    });
    filters.append(filter);
  }
}

function updatePlaces(places, status, source = state.placeSource) {
  state.places = places;
  state.placeStatus = status;
  state.placeSource = source;
  renderFilters();
  renderPlaceList();
  state.map?.setPlaces(visiblePlaces());
}

function updatePhotoDetails(places) {
  state.places = places;
  for (const row of el("place-list").querySelectorAll("[data-place]")) {
    const place = places.find(item => item.name === row.dataset.place);
    const media = row.querySelector(".place-media");
    if (!place?.image || media.querySelector("img")) continue;
    const img = node("img");
    img.alt = "";
    img.loading = "lazy";
    img.decoding = "async";
    img.src = place.image;
    img.addEventListener("error", () => img.remove(), { once: true });
    media.append(img);
  }
}

function capitalPlaces(country) {
  return (country.capital || []).map(name => ({
    name, title: name, category: "Cities", location: "Capital city",
    url: wikiArticle("https://en.wikipedia.org", name), image: ""
  }));
}

async function selectCountry(country, options = {}) {
  if (!country) return;
  const { history: updateHistory = true, animate = true } = options;
  const request = ++state.selection;
  const isCurrent = () => request === state.selection;
  const selection = getFeatured(country.cca2);
  state.country = country;
  state.category = "All";
  state.activePlace = "";
  closeSearch(true);
  if (state.region !== "All" && country.region !== state.region) setRegion("All", false);
  setPanel("explore");
  renderCountry(country, selection);
  state.map?.select(country, animate);
  if (updateHistory && location.hash !== "#" + country.cca2.toLowerCase()) {
    history.pushState(null, "", "#" + country.cca2.toLowerCase());
  }

  if (!populationCache.has(country.cca2)) {
    getPopulation(country).then(population => {
      if (!population) return;
      populationCache.set(country.cca2, population);
      if (isCurrent()) renderFacts(country, population);
    }).catch(() => {});
  }
  if (!selection) {
    getCountrySummary(country).then(description => {
      if (description && isCurrent()) el("country-description").textContent = description;
    }).catch(() => {});
  }

  let places = selection?.places || guideCache.get(country.cca2);
  let status = "ready";
  const source = selection ? "featured" : "guide";
  if (places) updatePlaces(places, status, source);
  else {
    updatePlaces([], "loading", source);
    try {
      const listings = await getGuidePlaces(country);
      places = listings.length ? listings : capitalPlaces(country);
    } catch {
      status = "error";
      places = capitalPlaces(country);
    }
  }
  if (status === "error" && isCurrent()) updatePlaces(places, status, source);
  let enriched = places;
  try {
    enriched = await addPlaceDetails(places);
  } catch {
    // The original suggestions still have working guide links.
  }
  if (!selection && status === "ready") guideCache.set(country.cca2, enriched);
  if (!isCurrent()) return;
  if (selection) updatePhotoDetails(enriched);
  else updatePlaces(enriched, status, source);
  if (!selection?.cover) {
    const cover = enriched.find(place => place.image);
    if (cover) showHeroPhoto(cover.image, cover.name);
  }
}

function renderSaved() {
  const list = el("saved-list");
  list.replaceChildren();
  if (!state.saved.length) {
    list.append(node("p", "status-message", "Your shortlist is empty. Tap a bookmark to save a country or place."));
    return;
  }
  for (const [title, isPlace] of [["Countries", false], ["Places", true]]) {
    const items = state.saved.filter(item => Boolean(item.place) === isPlace);
    if (!items.length) continue;
    list.append(node("h3", "", title));
    for (const item of items) {
      const country = state.countries.find(entry => entry.cca2 === item.code);
      if (!country) continue;
      if (!isPlace) {
        const row = node("div", "place-row");
        const open = button("place-main");
        const media = node("span", "place-media");
        const title = node("span", "place-text");
        media.append(flag(country.cca2));
        title.append(node("strong", "", country.name.common), node("small", "", country.region));
        open.append(media, title);
        open.addEventListener("click", () => selectCountry(country));
        const save = button("icon-button place-bookmark");
        save.append(symbol("bookmark"));
        setBookmark(save, item.key, country.name.common);
        save.addEventListener("click", () => bookmark(item.key, item.code, null, save));
        row.append(open, save);
        list.append(row);
        continue;
      }
      const row = placeRow(item.place, country, async () => {
        await selectCountry(country, { animate: false });
        if (state.country !== country || state.panel !== "explore") return;
        const place = state.places.find(entry => entry.name === item.place.name) || item.place;
        if (!state.places.includes(place) && place.coords) state.map?.setPlaces([...visiblePlaces(), place]);
        openPlace(place);
      }, true);
      list.append(row);
    }
  }
}

const input = el("country-search");
const results = el("search-results");
let matches = [];
let highlighted = -1;

function normalize(text) {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
}

function closeSearch(clear = false) {
  if (clear) input.value = "";
  results.hidden = true;
  input.setAttribute("aria-expanded", "false");
  input.removeAttribute("aria-activedescendant");
  highlighted = -1;
  el("clear-search").hidden = !input.value;
  el("search-key").hidden = Boolean(input.value);
}

function renderSearch() {
  const query = normalize(input.value);
  const scores = state.countries.map(country => {
    const name = normalize(country.name.common);
    const keys = [country.cca2, country.cca3, country.name.official, ...(commonAliases[country.cca2] || [])].map(normalize);
    const rank = !query ? -1 : name === query || keys.includes(query) ? 4
      : name.startsWith(query) ? 3 : name.includes(query) ? 2 : keys.some(key => key.includes(query)) ? 1 : 0;
    return { country, rank };
  });
  matches = query ? scores.filter(item => item.rank > 0).sort((a, b) => b.rank - a.rank).slice(0, 8).map(item => item.country)
    : ["IN", "JP", "FR", "IT", "US", "AU"].map(code => state.countries.find(country => country.cca2 === code)).filter(Boolean);
  results.replaceChildren();
  highlighted = -1;
  input.removeAttribute("aria-activedescendant");
  for (const [index, country] of matches.entries()) {
    const row = button("search-result");
    row.id = "result-" + index;
    row.role = "option";
    row.tabIndex = -1;
    row.setAttribute("aria-selected", "false");
    row.append(flag(country.cca2), node("span", "", country.name.common), node("span", "", country.region));
    row.addEventListener("mousedown", event => event.preventDefault());
    row.addEventListener("click", () => { selectCountry(country); input.blur(); });
    results.append(row);
  }
  if (!matches.length) results.append(node("p", "search-empty", query ? "No matching countries." : "Country search is loading…"));
  results.hidden = false;
  input.setAttribute("aria-expanded", "true");
  el("clear-search").hidden = !input.value;
  el("search-key").hidden = Boolean(input.value);
}

function setRegion(region, moveCamera = true) {
  state.region = region;
  for (const chip of document.querySelectorAll(".region")) {
    const active = chip.dataset.region === region;
    chip.classList.toggle("is-active", active);
    chip.setAttribute("aria-pressed", active);
  }
  state.map?.setRegion(region, moveCamera);
}

input.addEventListener("focus", renderSearch);
input.addEventListener("input", renderSearch);
input.addEventListener("keydown", event => {
  if (event.key === "Escape") { closeSearch(); return; }
  if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
  event.preventDefault();
  if (results.hidden) renderSearch();
  if (!matches.length) return;
  const direction = event.key === "ArrowDown" ? 1 : -1;
  highlighted = highlighted < 0 ? (direction === 1 ? 0 : matches.length - 1)
    : (highlighted + direction + matches.length) % matches.length;
  for (const [index, child] of [...results.children].entries()) child.setAttribute("aria-selected", index === highlighted);
  const match = results.children[highlighted];
  input.setAttribute("aria-activedescendant", match.id);
  match.scrollIntoView({ block: "nearest" });
});
el("search-form").addEventListener("submit", event => {
  event.preventDefault();
  if (results.hidden) renderSearch();
  if (!matches.length) return;
  selectCountry(matches[Math.max(highlighted, 0)]);
  input.blur();
});
el("clear-search").addEventListener("click", () => { input.value = ""; input.focus(); renderSearch(); });
document.addEventListener("pointerdown", event => {
  if (!el("search-form").contains(event.target)) closeSearch();
});
document.addEventListener("focusin", event => {
  if (!el("search-form").contains(event.target)) closeSearch();
});
document.addEventListener("keydown", event => {
  if (event.key !== "/" || event.altKey || event.ctrlKey || event.metaKey || el("credits").open) return;
  if (event.target.matches("input, textarea, [contenteditable]")) return;
  event.preventDefault();
  input.focus();
});

el("save-country").addEventListener("click", () => {
  const code = state.country?.cca2;
  if (code) bookmark(code, code, null, el("save-country"));
});
el("saved-tab").addEventListener("click", () => setPanel("saved", true));
el("explore-tab").addEventListener("click", () => setPanel("explore", true));
el("zoom-in").addEventListener("click", () => state.map?.zoomIn());
el("zoom-out").addEventListener("click", () => state.map?.zoomOut());
el("reset-map").addEventListener("click", () => state.country && state.map?.fitCountry(state.country));
for (const chip of document.querySelectorAll(".region")) {
  chip.addEventListener("click", () => setRegion(chip.dataset.region));
}
el("surprise").addEventListener("click", () => {
  const options = state.countries.filter(country => country.independent && country !== state.country && (state.region === "All" || state.region === country.region));
  if (options.length) selectCountry(options[Math.floor(Math.random() * options.length)]);
});
el("hero-photo").addEventListener("error", () => { el("hero-photo").hidden = true; });
el("country-flag").addEventListener("error", () => { el("country-flag").hidden = true; });
el("show-credits").addEventListener("click", () => el("credits").showModal());
el("close-credits").addEventListener("click", () => el("credits").close());
el("credits").addEventListener("click", event => {
  if (event.target === el("credits")) el("credits").close();
});

function countryFromHash() {
  const code = location.hash.slice(1).toUpperCase() || "JP";
  return state.countries.find(country => country.cca2 === code) || state.countries.find(country => country.cca2 === "JP");
}
window.addEventListener("popstate", () => selectCountry(countryFromHash(), { history: false }));

async function start() {
  hydrateIcons();
  renderSavedCount();
  statusMessage("Loading countries…");
  try {
    state.countries = await getCountries();
  } catch {
    el("place-list").replaceChildren();
    const message = statusMessage("Country data couldn’t load.");
    const retry = button("button", "Reload");
    retry.addEventListener("click", () => location.reload());
    message.append(document.createElement("br"), retry);
    return;
  }
  try {
    state.map = createExplorerMap(state.countries, country => selectCountry(country), place => {
      if (state.panel === "saved") setPanel("explore");
      highlightRow(place);
    });
  } catch {
    el("map-status").textContent = "The map couldn’t load. You can still search countries and open travel guides.";
    el("map-status").hidden = false;
  }
  selectCountry(countryFromHash(), { history: false, animate: false });
}

start();
