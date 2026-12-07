# QuakeAlert: Learning Guide

This guide walks through how QuakeAlert works, file by file, so you can understand it, change it and explain it in an interview.

---

## 1. The big picture

1. When the page loads, `app.js` asks `usgs.js` for earthquakes from the USGS feed.
2. `usgs.js` downloads the GeoJSON, turns each "feature" into a simple object, and sorts newest first.
3. `app.js` keeps everything in one `state` object (quakes, filters, alert settings).
4. Every time something changes, `render()` runs: it filters and sorts with `filter.js`, then draws the **map**, **list** and **stats**.
5. Every 60 seconds `refresh()` downloads the feed again. If there's a new quake above your alert threshold, you get a toast and an optional browser notification.

The key design decision: **logic is separated from the page.** Everything in `usgs.js`, `filter.js`, `geo.js`, `format.js` and `storage.js` is a plain function that takes input and returns output, with no DOM. That's why it can be unit-tested easily.

---

## 2. File by file

### `js/usgs.js`: talking to the API
- `feedUrl(range)` builds a URL like `.../summary/all_day.geojson`. It throws an error for an invalid range, so bugs fail loudly.
- `toQuake(feature)` maps the raw GeoJSON into `{ id, magnitude, place, time, lat, lon, depthKm, tsunami }`. Note the **coordinate order**: GeoJSON is `[longitude, latitude, depth]`, not lat/lon. That's a classic bug source.
- `parseFeed(json)` validates the response, drops items without coordinates, and sorts newest first.
- `fetchQuakes(range, { fetchImpl, retries, delayMs })` downloads with **retry and backoff**: if the request fails it waits 1s, then 2s, and tries again. `fetchImpl` is **dependency injection**: the real app passes the browser's `fetch`, and the tests pass a fake one.

### `js/filter.js`: the business logic
- `filterQuakes()` applies minimum magnitude, text search (case-insensitive) and "near me" radius.
- `sortQuakes()` returns a **new** array, so it never mutates the original. That avoids subtle bugs.
- `summarize()` computes count, strongest and average, ignoring quakes with unknown magnitude.
- `findNewAlerts(latest, previousIds, threshold)` compares the new feed with the IDs seen last time (a `Set`, which gives fast lookups) and returns only new, strong quakes.

### `js/geo.js`: distance on a sphere
The **Haversine formula** calculates the distance between two lat/lon points along the Earth's surface. Straight-line maths doesn't work, because the Earth is round. It's tested against a known distance (Toronto to Montreal, about 504 km).

### `js/format.js`: presentation helpers
Colours and labels by magnitude band, marker size, "5 min ago" text, and dates in the user's own time zone (`toLocaleString`).

### `js/storage.js`: saving settings
A wrapper around `localStorage` with a `quakealert:` prefix. It never throws: if storage is disabled (private mode) or the saved data is corrupted, it returns a fallback value instead of crashing the app.

### `js/app.js`: wiring it all together
- **State:** one object holds everything. The UI is always drawn *from* state (a "single source of truth").
- **Map:** Leaflet `circleMarker`s in a `layerGroup` that is cleared and redrawn on each render.
- **Routing:** a simple hash router (`#map`, `#safety`, `#about`) shows and hides sections, with no page reloads.
- **Events:** filters update state and call `render()`. "Near me" uses `navigator.geolocation` and handles the denied case.
- **Security:** place names come from an external API, so `escapeHtml()` is used before putting them into HTML. That prevents XSS (cross-site scripting).

---

## 3. Testing approach (good QA talking points)

- **30 unit tests**, about 100% line coverage, using Node's built-in `node:test`, so no extra libraries are needed.
- **Fixtures:** `tests/fixtures.js` holds sample data in the exact USGS format, including edge cases (missing magnitude, missing place, tsunami flag).
- **Mocks:** a fake `fetch` simulates success, a 503 error then success (testing retry), and a permanent network failure (testing that it gives up after 3 attempts).
- **Edge cases tested:** empty lists, unknown magnitudes, corrupted saved data, storage that throws, invalid ranges.
- **A bug the tests caught:** with no magnitude filter, quakes with an *unknown* magnitude were being hidden. The test "no filters keeps everything" failed, and the fix was to only apply the magnitude check when a minimum is actually set.
- **CI:** GitHub Actions runs every test on each push, and the site only deploys if they all pass.

---

## 4. Try these changes yourself

1. Add a "Past 2 hours" option. Hint: USGS has no 2-hour feed, so use the day feed and filter by `time` in `filterQuakes`. Write a test first.
2. Add a "depth" filter (shallow < 70 km) and a test for it.
3. Change the colour bands in `format.js` and update the tests.
4. Show the total count in the browser tab title, e.g. "(12) QuakeAlert".

---

## 5. Interview questions and answers

**Q: Walk me through this project.**
A: It's a rebuild of the app my team won the Cantek Hackathon with. It pulls live earthquake data from the USGS GeoJSON API, shows it on a Leaflet map with filters and a list, checks for new strong quakes every minute to send alerts, and has a safety guide. I separated the logic into pure, tested functions, and GitHub Actions runs the tests and deploys to GitHub Pages.

**Q: Why no React?**
A: The app's state is small, and plain ES modules kept it fast with no build step. The logic is framework-independent, so moving it to React later would only mean rewriting `app.js`.

**Q: How do the alerts work?**
A: Every 60 seconds I fetch the feed, compare the IDs with the ones from the last fetch using a Set, and anything new at or above the user's threshold triggers a toast and, if allowed, a browser notification.

**Q: How did you test code that calls an external API?**
A: Dependency injection: `fetchQuakes` accepts a `fetchImpl` parameter, so in tests I pass a fake fetch that returns fixture data or simulates failures. Tests are fast, run offline and are repeatable.

**Q: How do you calculate "near me"?**
A: The Haversine formula gives the great-circle distance between the user's location and each quake. I filter by the chosen radius and show the distance in the list.

**Q: What happens if the USGS API is down?**
A: `fetchQuakes` retries twice with increasing delay. If it still fails, the app shows a clear banner and keeps the last data, and the next 60-second refresh tries again.

**Q: What would you add next?**
A: End-to-end tests with Playwright, push notifications through a service worker so alerts work with the tab closed, and an offline cache.
