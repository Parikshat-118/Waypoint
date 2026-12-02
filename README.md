# Waypoint

Waypoint is a country explorer built. It uses HTML, CSS, JavaScript, and Leaflet. No API key or build step is needed.

## Run locally

From the project directory, start a static server with Python.

```sh
python -m http.server 8000 --directory dist
```

Open [Waypoint on localhost](http://localhost:8000/).

## Explore

- Click a country on the map or search by country name or ISO code. Press `/` to jump to search.
- Open a destination to see its map pin and guide. Filter the list by place type.
- Save countries and places to a shortlist stored in the current browser.
- Choose a continent to move the map, or use **Surprise me** to discover another country.
- Copy the URL after selecting a country to open that country directly.

## Public APIs

- The [World Bank Indicators API](https://data.worldbank.org/indicator/SP.POP.TOTL) refreshes population figures. A bundled snapshot supplies recent values when the API is unavailable.
- The [Wikivoyage Action API](https://en.wikivoyage.org/w/api.php) supplies travel listings for countries outside the featured set. The [Wikipedia Action API](https://en.wikipedia.org/w/api.php) adds coordinates and thumbnails where available.
- [Natural Earth](https://www.naturalearthdata.com/) supplies the map boundaries. [World Countries](https://github.com/mledoze/countries) supplies the searchable country index. Photo and library credits are included in the app.

Every asset required to open the app is in `dist/`. Publish that directory with any static host.
