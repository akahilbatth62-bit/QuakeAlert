// QuakeAlert 2.0: app entry point. Wires the UI to the data and logic modules.
import { fetchQuakes } from './usgs.js';
import { filterQuakes, sortQuakes, summarize, findNewAlerts } from './filter.js';
import {
  magnitudeColor, magnitudeLabel, markerRadius, timeAgo, formatDateTime, formatMagnitude,
} from './format.js';
import { distanceKm } from './geo.js';
import { load, save } from './storage.js';
import { KIT_ITEMS } from './kit.js';

const REFRESH_MS = 60_000;
const $ = (id) => document.getElementById(id);

// ---------- State ----------
const state = {
  quakes: [],
  range: load('range', 'day'),
  minMagnitude: load('minMagnitude', 2.5),
  search: '',
  nearRadius: 0,
  position: null,
  sort: 'time',
  alerts: load('alerts', { enabled: false, threshold: 5 }),
  seenIds: new Set(),
  lastUpdated: null,
};

// ---------- Map ----------
let map;
let markerLayer;
let nearCircle;
const markersById = new Map();

function initMap() {
  map = L.map('map', { worldCopyJump: true }).setView([20, 0], 2);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 18,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }).addTo(map);
  markerLayer = L.layerGroup().addTo(map);
}

function popupHtml(q) {
  const tsunami = q.tsunami ? '<p class="tsunami">⚠️ Tsunami information issued</p>' : '';
  return `
    <div class="popup">
      <strong>M ${formatMagnitude(q.magnitude)} – ${magnitudeLabel(q.magnitude)}</strong>
      <p>${escapeHtml(q.place)}</p>
      <p>${formatDateTime(q.time)} (${timeAgo(q.time)})</p>
      <p>Depth: ${q.depthKm != null ? q.depthKm.toFixed(1) + ' km' : 'unknown'}</p>
      ${tsunami}
      <a href="${q.url}" target="_blank" rel="noopener">USGS details ↗</a>
    </div>`;
}

function renderMap(quakes) {
  markerLayer.clearLayers();
  markersById.clear();
  for (const q of quakes) {
    const marker = L.circleMarker([q.lat, q.lon], {
      radius: markerRadius(q.magnitude),
      color: magnitudeColor(q.magnitude),
      fillColor: magnitudeColor(q.magnitude),
      fillOpacity: 0.55,
      weight: 1,
    }).bindPopup(popupHtml(q));
    marker.addTo(markerLayer);
    markersById.set(q.id, marker);
  }
  if (nearCircle) { nearCircle.remove(); nearCircle = null; }
  if (state.nearRadius && state.position) {
    nearCircle = L.circle([state.position.lat, state.position.lon], {
      radius: state.nearRadius * 1000, color: '#60a5fa', fill: false, dashArray: '6 6',
    }).addTo(map);
  }
}

// ---------- List & stats ----------
function renderList(quakes) {
  const list = $('quake-list');
  if (!quakes.length) {
    list.innerHTML = '<li class="empty">No earthquakes match your filters. Try a lower magnitude or a longer time range.</li>';
    return;
  }
  list.innerHTML = quakes.slice(0, 300).map((q) => {
    const dist = state.position
      ? ` · ${Math.round(distanceKm(state.position.lat, state.position.lon, q.lat, q.lon)).toLocaleString()} km away`
      : '';
    return `
      <li>
        <button type="button" class="quake" data-id="${q.id}">
          <span class="mag" style="background:${magnitudeColor(q.magnitude)}">${formatMagnitude(q.magnitude)}</span>
          <span class="info">
            <span class="place">${escapeHtml(q.place)}</span>
            <span class="meta">${timeAgo(q.time)}${dist}</span>
          </span>
        </button>
      </li>`;
  }).join('');
}

function renderStats(quakes) {
  const { count, strongest, average } = summarize(quakes);
  $('stats').innerHTML = `
    <div class="stat"><b>${count.toLocaleString()}</b><span>earthquakes</span></div>
    <div class="stat"><b>${strongest ? 'M ' + formatMagnitude(strongest.magnitude) : '–'}</b>
      <span>${strongest ? escapeHtml(strongest.place) : 'strongest'}</span></div>
    <div class="stat"><b>${average != null ? average.toFixed(1) : '–'}</b><span>average magnitude</span></div>`;
}

function render() {
  const near = state.nearRadius && state.position
    ? { lat: state.position.lat, lon: state.position.lon, radiusKm: state.nearRadius }
    : null;
  const visible = sortQuakes(
    filterQuakes(state.quakes, { minMagnitude: state.minMagnitude, search: state.search, near }),
    state.sort,
  );
  renderMap(visible);
  renderList(visible);
  renderStats(visible);
}

// ---------- Data loading ----------
async function refresh({ initial = false } = {}) {
  setStatus('Updating…');
  try {
    const quakes = await fetchQuakes(state.range);
    if (!initial && state.alerts.enabled) {
      const fresh = findNewAlerts(quakes, state.seenIds, state.alerts.threshold);
      fresh.forEach(notify);
    }
    state.seenIds = new Set(quakes.map((q) => q.id));
    state.quakes = quakes;
    state.lastUpdated = Date.now();
    hideBanner();
    setStatus(`● Live · updated ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`);
    render();
  } catch (err) {
    console.error(err);
    showBanner('Could not reach the USGS earthquake feed. Retrying automatically in 60 seconds.');
    setStatus('Offline');
  }
}

// ---------- Alerts ----------
function notify(q) {
  const text = `M ${formatMagnitude(q.magnitude)} earthquake – ${q.place}`;
  toast(text);
  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification('QuakeAlert', { body: text });
  }
}

function toast(text) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = `🔔 ${text}`;
  $('toasts').appendChild(el);
  setTimeout(() => el.remove(), 8000);
}

// ---------- Helpers ----------
function setStatus(text) { $('live-status').textContent = text; }
function showBanner(text) { const b = $('banner'); b.textContent = text; b.hidden = false; }
function hideBanner() { $('banner').hidden = true; }
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// ---------- Routing (hash-based pages) ----------
function route() {
  const page = (location.hash || '#map').slice(1);
  const pages = ['map', 'safety', 'about'];
  const current = pages.includes(page) ? page : 'map';
  for (const p of pages) $(`view-${p}`).hidden = p !== current;
  document.querySelectorAll('[data-nav]').forEach((a) => {
    a.setAttribute('aria-current', a.dataset.nav === current ? 'page' : 'false');
  });
  if (current === 'map' && map) setTimeout(() => map.invalidateSize(), 0);
}

// ---------- Emergency kit ----------
function renderKit() {
  const checked = new Set(load('kit', []));
  $('kit-list').innerHTML = KIT_ITEMS.map((item, i) => `
    <li><label><input type="checkbox" data-kit="${i}" ${checked.has(i) ? 'checked' : ''}/> ${item}</label></li>`).join('');
  $('kit-progress').value = Math.round((checked.size / KIT_ITEMS.length) * 100);
}

// ---------- Theme ----------
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const btn = $('theme-toggle');
  btn.textContent = theme === 'dark' ? '☀️' : '🌙';
  btn.setAttribute('aria-label', `Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`);
  save('theme', theme);
}

// ---------- Wire up events ----------
function bindEvents() {
  $('f-range').value = state.range;
  $('f-mag').value = state.minMagnitude;
  $('f-mag-out').textContent = state.minMagnitude;
  $('a-enabled').checked = state.alerts.enabled;
  $('a-threshold').value = String(state.alerts.threshold);

  $('f-range').addEventListener('change', (e) => { state.range = e.target.value; save('range', state.range); refresh({ initial: true }); });
  $('f-mag').addEventListener('input', (e) => {
    state.minMagnitude = Number(e.target.value);
    $('f-mag-out').textContent = state.minMagnitude;
    save('minMagnitude', state.minMagnitude);
    render();
  });
  $('f-search').addEventListener('input', (e) => { state.search = e.target.value; render(); });
  $('f-sort').addEventListener('change', (e) => { state.sort = e.target.value; render(); });

  $('f-near').addEventListener('change', (e) => {
    const radius = Number(e.target.value);
    if (!radius) { state.nearRadius = 0; render(); return; }
    if (!('geolocation' in navigator)) { showBanner('Your browser does not support location.'); e.target.value = '0'; return; }
    setStatus('Finding your location…');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        state.position = { lat: pos.coords.latitude, lon: pos.coords.longitude };
        state.nearRadius = radius;
        map.setView([state.position.lat, state.position.lon], radius <= 500 ? 6 : 4);
        setStatus('● Live');
        render();
      },
      () => {
        showBanner('Location permission was denied, so "Near me" is unavailable. Showing earthquakes everywhere.');
        e.target.value = '0';
        state.nearRadius = 0;
        setStatus('● Live');
        render();
      },
      { timeout: 10000 },
    );
  });

  $('quake-list').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-id]');
    if (!btn) return;
    const marker = markersById.get(btn.dataset.id);
    if (marker) { map.setView(marker.getLatLng(), 6); marker.openPopup(); }
  });

  $('a-enabled').addEventListener('change', (e) => { state.alerts.enabled = e.target.checked; save('alerts', state.alerts); });
  $('a-threshold').addEventListener('change', (e) => { state.alerts.threshold = Number(e.target.value); save('alerts', state.alerts); });
  $('a-notify').addEventListener('click', async () => {
    if (!('Notification' in window)) { toast('Browser notifications are not supported here.'); return; }
    const result = await Notification.requestPermission();
    toast(result === 'granted' ? 'Browser notifications enabled.' : 'Notifications were not allowed.');
  });

  $('kit-list').addEventListener('change', (e) => {
    const i = Number(e.target.dataset.kit);
    const checked = new Set(load('kit', []));
    e.target.checked ? checked.add(i) : checked.delete(i);
    save('kit', [...checked]);
    $('kit-progress').value = Math.round((checked.size / KIT_ITEMS.length) * 100);
  });

  $('theme-toggle').addEventListener('click', () => {
    applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
  });

  window.addEventListener('hashchange', route);
}

// ---------- Start ----------
applyTheme(load('theme', 'dark'));
initMap();
bindEvents();
renderKit();
route();
refresh({ initial: true });
setInterval(() => refresh(), REFRESH_MS);
