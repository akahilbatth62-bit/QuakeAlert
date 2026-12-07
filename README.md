# 🌍 QuakeAlert 2.0: Live Earthquake Tracker

[![CI & Deploy](https://github.com/akahilbatth62-bit/QuakeAlert/actions/workflows/ci-deploy.yml/badge.svg)](https://github.com/akahilbatth62-bit/QuakeAlert/actions/workflows/ci-deploy.yml)

**Live demo:** https://akahilbatth62-bit.github.io/QuakeAlert/

QuakeAlert tracks earthquakes around the world in real time. It shows live data from the U.S. Geological Survey (USGS) on an interactive map, lets you filter by magnitude, time and location, alerts you when a strong earthquake happens, and includes an earthquake safety guide with an emergency kit checklist.

> 🏆 **Rebuild of our 1st-place Cantek Hackathon project.** The original QuakeAlert was built by **Sahil Singh, Mohammed Qasim Khan and Muhammad Ahsan** and is still online at [quake-alert.netlify.app](https://quake-alert.netlify.app/). Version 2.0 is a rebuild by Sahil Singh with a new map, filters, alerts, tests and CI.

---

## ✨ Features

| Feature | Details |
|---|---|
| **Live world map** | Every earthquake is a circle sized and coloured by magnitude. Click one for magnitude, location, depth, local time, tsunami flag and a link to the USGS event page. |
| **Earthquake list** | Sortable by newest or strongest. Click a row to zoom the map to that quake. |
| **Filters** | Time range (past hour / day / 7 days / 30 days), minimum magnitude slider, and place search. Your choices are remembered. |
| **Near me** | Uses browser geolocation to show quakes within 100–3,000 km and how far away each one is (Haversine formula). Handles "permission denied" gracefully. |
| **Alerts** | Pick a magnitude threshold. The feed is checked every 60 seconds and new quakes above it trigger an in-app toast plus an optional browser notification. |
| **Stats** | Count, strongest quake and average magnitude for the current filters. |
| **Safety guide** | What to do before, during and after an earthquake, plus an emergency kit checklist with saved progress. |
| **Resilient** | Retries the USGS feed automatically and shows a clear message if it's unavailable. |
| **Accessible & responsive** | Keyboard navigation, skip link, ARIA labels, visible focus, live regions, dark/light mode, works on phones. |

## 🛠️ Tech stack

- **Front end:** JavaScript (ES modules), HTML5, CSS3. No framework, so the logic is easy to read.
- **Map:** [Leaflet](https://leafletjs.com/) with OpenStreetMap tiles
- **Data:** [USGS real-time GeoJSON feeds](https://earthquake.usgs.gov/earthquakes/feed/v1.0/geojson.php) (free, no API key)
- **Testing:** Node.js built-in test runner (`node:test`) with coverage, 30 unit tests, ~100% line coverage
- **CI/CD:** GitHub Actions runs the tests on every push and deploys to GitHub Pages only if they pass

## 🏗️ Architecture

```mermaid
flowchart LR
    USGS[(USGS GeoJSON feed)] -->|fetch + retry| API[usgs.js<br/>feed client]
    API --> STATE[app.js<br/>state + events]
    STATE --> F[filter.js<br/>filter, sort, stats, alerts]
    F --> MAP[Leaflet map]
    F --> LIST[List + stats]
    F --> ALERTS[Toasts + browser notifications]
    STATE <--> LS[(localStorage<br/>storage.js)]
    GEO[geo.js<br/>Haversine distance] --> F
    FMT[format.js<br/>colours, labels, times] --> MAP & LIST
```

All the logic (`usgs.js`, `filter.js`, `geo.js`, `format.js`, `storage.js`) is made of **pure functions** with no browser dependencies, so it is fully unit-tested. `app.js` only connects those functions to the page.

```
QuakeAlert/
├── index.html            # Page layout: map, safety guide, about
├── css/styles.css        # Styling, dark/light themes, responsive layout
├── js/
│   ├── app.js            # Entry point: state, rendering, events, routing
│   ├── usgs.js           # USGS feed URLs, parsing, fetch with retry
│   ├── filter.js         # Filtering, sorting, stats, new-alert detection
│   ├── geo.js            # Haversine distance
│   ├── format.js         # Colours, labels, time formatting
│   ├── storage.js        # Safe localStorage wrapper
│   └── kit.js            # Emergency kit checklist items
├── tests/                # Unit tests + sample USGS data
└── .github/workflows/    # CI + GitHub Pages deployment
```

## 🚀 Run it locally (Windows)

You only need [Node.js](https://nodejs.org/) (version 20 or newer). Nothing else to install.

```powershell
git clone https://github.com/akahilbatth62-bit/QuakeAlert.git
cd QuakeAlert
npx serve .
```

Then open the address it prints (usually http://localhost:3000).

> Opening `index.html` by double-clicking won't work, because browsers block ES modules from `file://`. Always use a local server like `npx serve .`.

## ✅ Run the tests

```powershell
npm test
```

With a coverage report:

```powershell
node --experimental-test-coverage --test "tests/*.test.js"
```

The tests use sample data shaped exactly like the real USGS feed (`tests/fixtures.js`) and a fake `fetch`, so they run offline and always give the same result.

## 📚 Learning guide

See [LEARNING.md](LEARNING.md) for a step-by-step walkthrough of how the code works and likely interview questions.

## ⚠️ Disclaimer

QuakeAlert is an educational project, not an official warning system. Always follow your local emergency services.

## Credits

- Original hackathon team: Sahil Singh, Mohammed Qasim Khan, Muhammad Ahsan (Cantek Hackathon, 1st place)
- Earthquake data: U.S. Geological Survey
- Map tiles: © OpenStreetMap contributors

Built by **Sahil Singh** · [Portfolio](https://akahilbatth62-bit.github.io) · [LinkedIn](https://www.linkedin.com/in/sahil-singh-hilma)
