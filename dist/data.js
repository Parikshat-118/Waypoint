const featured = {
  JP: {
    description: "Ancient shrines, alpine peaks, and cities that stay awake long after dark.",
    cover: "./assets/japan-hero.jpg",
    places: [
      ["Mount Fuji", "Nature", "Yamanashi & Shizuoka", 35.3608, 138.7275, "Mount Fuji", "fuji"],
      ["Fushimi Inari Shrine", "Culture", "Kyoto", 34.9672, 135.7728, "Fushimi Inari-taisha", "kyoto"],
      ["Sensō-ji Temple", "Culture", "Tokyo", 35.7147, 139.7968, "Sensō-ji", "tokyo"],
      ["Dōtonbori", "Cities", "Osaka", 34.6687, 135.5013, "Dōtonbori", "osaka"],
      ["Tōdai-ji Temple", "Culture", "Nara", 34.6892, 135.8397, "Tōdai-ji", "nara"],
      ["Itsukushima Shrine", "Culture", "Hiroshima", 34.2959, 132.3198, "Itsukushima Shrine", "hiroshima"]
    ]
  },
  IN: {
    description: "Marble monuments, Himalayan trails, desert forts, and tropical waterways.",
    places: [
      ["Taj Mahal", "Culture", "Agra, Uttar Pradesh", 27.1751, 78.0421],
      ["Hawa Mahal", "Culture", "Jaipur, Rajasthan", 26.9239, 75.8267],
      ["Kerala Backwaters", "Nature", "Alappuzha, Kerala", 9.582, 76.406, "Kerala backwaters"],
      ["Valley of Flowers", "Nature", "Chamoli, Uttarakhand", 30.728, 79.605, "Valley of Flowers National Park"],
      ["Varanasi", "Cities", "Uttar Pradesh", 25.3176, 82.9739],
      ["Hampi", "Culture", "Vijayanagara, Karnataka", 15.335, 76.461]
    ]
  },
  FR: {
    description: "City icons, sweeping Alpine trails, and tidal islands on the Atlantic.",
    places: [
      ["Eiffel Tower", "Culture", "Paris", 48.8584, 2.2945],
      ["Mont-Saint-Michel", "Culture", "Normandy", 48.6361, -1.5115, "Mont-Saint-Michel"],
      ["Chamonix", "Nature", "French Alps", 45.9237, 6.8694],
      ["Nice", "Cities", "French Riviera", 43.7102, 7.262]
    ]
  },
  IT: {
    description: "Roman ruins, cities built on water, and villages perched above the Mediterranean.",
    places: [
      ["Colosseum", "Culture", "Rome", 41.8902, 12.4922],
      ["Grand Canal", "Cities", "Venice", 45.4348, 12.3319, "Grand Canal (Venice)"],
      ["Cinque Terre", "Nature", "Liguria", 44.126, 9.711],
      ["Pompeii", "Culture", "Campania", 40.7509, 14.4869]
    ]
  },
  US: {
    description: "Big-city skylines, desert canyons, and national parks on an enormous scale.",
    places: [
      ["Grand Canyon", "Nature", "Arizona", 36.0544, -112.1401],
      ["Statue of Liberty", "Culture", "New York City", 40.6892, -74.0445],
      ["Yosemite National Park", "Nature", "California", 37.8651, -119.5383],
      ["Golden Gate Bridge", "Cities", "San Francisco", 37.8199, -122.4783]
    ]
  },
  GB: {
    description: "Historic cities, rugged highlands, and coastlines shaped by wind and tide.",
    places: [
      ["Tower of London", "Culture", "London, England", 51.5081, -.0759],
      ["Edinburgh Castle", "Culture", "Edinburgh, Scotland", 55.9486, -3.1999],
      ["Lake District", "Nature", "Cumbria, England", 54.5, -3.167],
      ["Giant’s Causeway", "Nature", "County Antrim, Northern Ireland", 55.2408, -6.5116, "Giant's Causeway"]
    ]
  },
  AU: {
    description: "Reef-lined coasts, desert landmarks, and cities built around the water.",
    places: [
      ["Sydney Opera House", "Culture", "Sydney, New South Wales", -33.8568, 151.2153],
      ["Great Barrier Reef", "Nature", "Queensland", -18.2871, 147.6992],
      ["Uluṟu", "Nature", "Northern Territory", -25.3444, 131.0369, "Uluru"],
      ["Melbourne", "Cities", "Victoria", -37.8136, 144.9631]
    ]
  },
  BR: {
    description: "Rainforest rivers, oceanfront cities, and waterfalls that stretch across borders.",
    places: [
      ["Christ the Redeemer", "Culture", "Rio de Janeiro", -22.9519, -43.2105, "Christ the Redeemer (statue)"],
      ["Iguazu Falls", "Nature", "Paraná", -25.6953, -54.4367],
      ["Lençóis Maranhenses", "Nature", "Maranhão", -2.53, -43.12, "Lençóis Maranhenses National Park"],
      ["Salvador", "Cities", "Bahia", -12.9777, -38.5016, "Salvador, Bahia"]
    ]
  },
  EG: {
    description: "Desert plateaus, Nile-side temples, and reefs along the Red Sea.",
    places: [
      ["Pyramids of Giza", "Culture", "Giza", 29.9765, 31.1313, "Giza pyramid complex"],
      ["Karnak Temple", "Culture", "Luxor", 25.7188, 32.6573, "Karnak"],
      ["Abu Simbel", "Culture", "Aswan Governorate", 22.3372, 31.6258, "Abu Simbel temples"],
      ["Ras Muhammad", "Nature", "South Sinai", 27.74, 34.25, "Ras Muhammad National Park"]
    ]
  }
};

const guideTitles = {
  BO: "Bolivia", CD: "Democratic Republic of the Congo", CG: "Republic of the Congo",
  CI: "Côte d'Ivoire", CV: "Cape Verde", CZ: "Czech Republic", KR: "South Korea",
  MK: "North Macedonia", PS: "Palestinian territories", SZ: "Eswatini", TL: "East Timor",
  TR: "Turkey", US: "United States of America", VA: "Vatican City", VN: "Vietnam"
};

const encyclopedia = "https://en.wikipedia.org";
const wikivoyage = "https://en.wikivoyage.org";

export function wikiArticle(site, title) {
  return site + "/wiki/" + encodeURIComponent(title.replaceAll(" ", "_"));
}

async function getJson(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new Error("HTTP " + response.status);
  return response.json();
}

async function wiki(site, params) {
  const query = new URLSearchParams({ origin: "*", format: "json", formatversion: "2", ...params });
  const result = await getJson(site + "/w/api.php?" + query);
  if (result.error) throw new Error(result.error.code);
  return result;
}

export function getCountries() {
  return getJson("./assets/countries.json");
}

export async function getPopulation(country) {
  const dataset = await getJson("https://api.worldbank.org/v2/country/" + country.cca3 + "/indicator/SP.POP.TOTL?format=json&mrnev=1");
  const row = dataset?.[1]?.[0];
  return Number.isFinite(row?.value) ? [row.value, Number(row.date)] : null;
}

export function guideName(country) {
  return guideTitles[country.cca2] || country.name.common;
}

export function getFeatured(code) {
  const selection = featured[code];
  if (!selection) return null;
  return {
    description: selection.description,
    cover: selection.cover,
    places: selection.places.map(([name, category, location, lat, lon, title = name, photo]) => ({
      name, category, location, coords: [lat, lon], title,
      image: photo ? "./assets/" + photo + ".jpg" : "",
      url: wikiArticle(encyclopedia, title)
    }))
  };
}

export async function addPlaceDetails(places) {
  if (!places.length || places.every(place => place.image)) return places;
  const result = await wiki(encyclopedia, {
    action: "query", redirects: "1", titles: places.map(place => place.title).join("|"),
    prop: "coordinates|pageimages", piprop: "thumbnail|name", pithumbsize: "640"
  });
  const lookup = new Map((result.query?.pages || []).map(page => [page.title, page]));
  const renames = new Map([...(result.query?.normalized || []), ...(result.query?.redirects || [])].map(item => [item.from, item.to]));
  return places.map(place => {
    let title = place.title;
    for (let i = 0; i < 4 && renames.has(title); i++) title = renames.get(title);
    const article = lookup.get(title);
    const location = article?.coordinates?.[0];
    return {
      ...place,
      coords: place.coords || (location ? [location.lat, location.lon] : null),
      image: place.image || article?.thumbnail?.source || "",
      imageCredit: article?.pageimage ? wikiArticle("https://commons.wikimedia.org", "File:" + article.pageimage) : ""
    };
  });
}

function guideListings(html, category, country) {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const entries = [...doc.querySelectorAll("li")].flatMap(item => {
    if (item.parentElement.closest("li")) return [];
    const links = [...item.querySelectorAll("a[href^='/wiki/']")].filter(link => link.closest("li") === item);
    const listing = links.find(link => link.closest(".listing-name"));
    const headline = links[0];
    if (listing) return [listing];
    if (headline?.matches("li > a:first-child, li > b:first-child > a:first-child, li > strong:first-child > a:first-child")) {
      return [headline];
    }
    return [];
  });
  return entries.flatMap(link => {
    const name = link.textContent.trim();
    const title = link.title.split("#")[0] || name;
    if (!name || !title || title.includes(":") || /^(?:UNESCO|World Heritage Site)/i.test(name) || name === country.name.common) return [];
    const listing = link.closest(".vcard");
    const lat = listing?.querySelector(".latitude")?.textContent;
    const lon = listing?.querySelector(".longitude")?.textContent;
    const coords = lat && lon && Number.isFinite(Number(lat)) && Number.isFinite(Number(lon)) ? [Number(lat), Number(lon)] : null;
    const kind = category === "Cities" ? category
      : /island|lake|mount|desert|park|coast|beach|forest|reef|waterfall|valley/i.test(name) ? "Nature" : "Sights";
    return [{ name, title, coords, category: kind, location: country.name.common, url: wikiArticle(wikivoyage, title) }];
  });
}

export async function getGuidePlaces(country) {
  const page = guideName(country);
  const pageInfo = await wiki(wikivoyage, { action: "parse", page, prop: "sections", redirects: "1" });
  const sections = (pageInfo.parse?.sections || []).filter(section => /^(cities|towns|cities and towns|other destinations|sights)$/i.test(section.line));
  const selected = sections.slice(0, 3);
  const results = await Promise.allSettled(selected.map(async section => {
    const result = await wiki(wikivoyage, { action: "parse", page, prop: "text", section: section.index, redirects: "1" });
    return guideListings(result.parse.text, /cit|town/i.test(section.line) ? "Cities" : "Sights", country).slice(0, 5);
  }));
  if (results.length && results.every(result => result.status === "rejected")) throw new Error("Travel guide unavailable");
  const seen = new Set();
  const places = results.flatMap(result => result.status === "fulfilled" ? result.value : []).filter(place => {
    if (seen.has(place.name)) return false;
    seen.add(place.name);
    return true;
  }).slice(0, 9);
  return places;
}

export async function getCountrySummary(country) {
  const page = wikiArticle(encyclopedia, country.name.common);
  const result = await getJson(encyclopedia + "/api/rest_v1/page/summary/" + page.split("/wiki/")[1]);
  const extract = result.type === "standard" && result.extract;
  if (!extract) return "";
  const [first] = new Intl.Segmenter("en", { granularity: "sentence" }).segment(extract);
  return first.segment.length <= 163 ? first.segment.trim() : "";
}
