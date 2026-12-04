'use strict';

const API = {
  geocoding: 'https://geocoding-api.open-meteo.com/v1/search',
  forecast: 'https://api.open-meteo.com/v1/forecast',
  quotes: 'https://dummyjson.com/quotes/random',
  products: 'https://dummyjson.com/products'
};

const state = {
  currentView: 'weather',
  weatherJson: null,
  quoteJson: null,
  productsJson: null,
  productSkip: 0,
  productQuery: '',
  productLimit: 8,
  loadedProducts: []
};

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

const weatherDescriptions = {
  0: ['Clear sky', '☀️'],
  1: ['Mainly clear', '🌤️'],
  2: ['Partly cloudy', '⛅'],
  3: ['Overcast', '☁️'],
  45: ['Fog', '🌫️'],
  48: ['Depositing rime fog', '🌫️'],
  51: ['Light drizzle', '🌦️'],
  53: ['Moderate drizzle', '🌦️'],
  55: ['Dense drizzle', '🌧️'],
  56: ['Light freezing drizzle', '🌧️'],
  57: ['Dense freezing drizzle', '🌧️'],
  61: ['Slight rain', '🌦️'],
  63: ['Moderate rain', '🌧️'],
  65: ['Heavy rain', '🌧️'],
  66: ['Light freezing rain', '🌧️'],
  67: ['Heavy freezing rain', '🌧️'],
  71: ['Slight snowfall', '🌨️'],
  73: ['Moderate snowfall', '❄️'],
  75: ['Heavy snowfall', '❄️'],
  77: ['Snow grains', '❄️'],
  80: ['Slight rain showers', '🌦️'],
  81: ['Moderate rain showers', '🌧️'],
  82: ['Violent rain showers', '⛈️'],
  85: ['Slight snow showers', '🌨️'],
  86: ['Heavy snow showers', '❄️'],
  95: ['Thunderstorm', '⛈️'],
  96: ['Thunderstorm with hail', '⛈️'],
  99: ['Thunderstorm with heavy hail', '⛈️']
};

async function fetchJson(url) {
  const response = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!response.ok) {
    throw new Error(`Request failed (${response.status}). Please try again in a moment.`);
  }
  return response.json();
}

function setMessage(element, message = '', isError = false) {
  element.textContent = message;
  element.classList.toggle('error', Boolean(isError && message));
}

function friendlyDate(date = new Date()) {
  return new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' }).format(date);
}

function formatLocalTime(value) {
  if (!value) return 'Local time unavailable';
  // Open-Meteo returns this timestamp in the requested location's local timezone.
  const timePart = value.split('T')[1];
  return timePart ? timePart.slice(0, 5) : value;
}

function showView(view) {
  state.currentView = view;
  $$('.nav-item').forEach((button) => button.classList.toggle('active', button.dataset.view === view));
  $$('.view-panel').forEach((panel) => panel.classList.toggle('active', panel.id === `${view}-view`));
  const names = { weather: 'Weather', quotes: 'Daily quote', products: 'Products' };
  const titles = {
    weather: ['Live data, made simple.', 'Explore real-time weather information from a public API.'],
    quotes: ['A little inspiration.', 'Fetch a new thought from a public quote API.'],
    products: ['Data at your fingertips.', 'Explore product records returned by a public API.']
  };
  $('#breadcrumb-current').textContent = names[view];
  $('#page-title').innerHTML = titles[view][0].replace(/(made simple|inspiration|your fingertips)\.?$/, '<span>$1.</span>');
  $('#page-subtitle').textContent = titles[view][1];
}

function getWeatherDescription(code) {
  return weatherDescriptions[code] || ['Unknown conditions', '🌡️'];
}

function renderForecast(daily) {
  const target = $('#forecast-grid');
  if (!daily || !Array.isArray(daily.time) || daily.time.length === 0) {
    target.innerHTML = '<div class="forecast-loading">Forecast data is not available for this location.</div>';
    return;
  }
  target.innerHTML = daily.time.map((date, index) => {
    const day = new Date(`${date}T12:00:00`);
    const dayName = index === 0 ? 'Today' : new Intl.DateTimeFormat('en', { weekday: 'short' }).format(day);
    const [description, icon] = getWeatherDescription(daily.weather_code?.[index]);
    const high = Number.isFinite(daily.temperature_2m_max?.[index]) ? Math.round(daily.temperature_2m_max[index]) : '--';
    const low = Number.isFinite(daily.temperature_2m_min?.[index]) ? Math.round(daily.temperature_2m_min[index]) : '--';
    return `<article class="forecast-day ${index === 0 ? 'today' : ''}">
      <div class="forecast-name">${dayName}</div><span class="forecast-icon" aria-hidden="true">${icon}</span>
      <div class="forecast-description">${description}</div><div class="forecast-temps"><span class="forecast-high">${high}°</span><span class="forecast-low">${low}°</span></div>
    </article>`;
  }).join('');
}

async function loadWeather(cityName = $('#city-input').value.trim()) {
  const message = $('#weather-message');
  const button = $('#weather-form button[type="submit"]');
  const content = $('#weather-content');
  if (!cityName) {
    setMessage(message, 'Please enter a city name.', true);
    $('#city-input').focus();
    return;
  }
  button.disabled = true;
  button.innerHTML = 'Loading…';
  setMessage(message, `Searching weather for ${cityName}…`);
  try {
    const geoUrl = `${API.geocoding}?name=${encodeURIComponent(cityName)}&count=1&language=en&format=json`;
    const geoData = await fetchJson(geoUrl);
    const place = geoData.results?.[0];
    if (!place) throw new Error(`No location found for “${cityName}”. Try another city name.`);

    const params = new URLSearchParams({
      latitude: place.latitude,
      longitude: place.longitude,
      current: 'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m',
      daily: 'weather_code,temperature_2m_max,temperature_2m_min',
      timezone: 'auto',
      forecast_days: '5'
    });
    const weatherData = await fetchJson(`${API.forecast}?${params.toString()}`);
    state.weatherJson = { location: place, forecast: weatherData };
    const current = weatherData.current || {};
    const [description, icon] = getWeatherDescription(current.weather_code);
    const unit = weatherData.current_units || {};
    $('#weather-location').textContent = [place.name, place.country].filter(Boolean).join(', ');
    $('#weather-time').textContent = `Updated for ${formatLocalTime(current.time, weatherData.timezone)} · ${friendlyDate(new Date(`${(current.time || '').slice(0, 10)}T12:00:00`))}`;
    $('#weather-symbol').textContent = current.is_day === 0 && current.weather_code === 0 ? '🌙' : icon;
    $('#temperature').innerHTML = `${Math.round(current.temperature_2m ?? 0)}<span>°${(unit.temperature_2m || '°C').replace('°', '')}</span>`;
    $('#weather-condition').textContent = description;
    $('#feels-like').textContent = `Feels like ${Math.round(current.apparent_temperature ?? current.temperature_2m ?? 0)}°`;
    $('#humidity').innerHTML = `${current.relative_humidity_2m ?? '--'}<small>%</small>`;
    $('#wind-speed').innerHTML = `${Math.round(current.wind_speed_10m ?? 0)}<small> ${unit.wind_speed_10m || 'km/h'}</small>`;
    $('#precipitation').innerHTML = `${Number(current.precipitation ?? 0).toFixed(1)}<small> ${unit.precipitation || 'mm'}</small>`;
    $('#daylight').textContent = current.is_day === 0 ? 'Night' : 'Daytime';
    $('#weather-coords').textContent = `${Number(place.latitude).toFixed(2)}°, ${Number(place.longitude).toFixed(2)}°`;
    renderForecast(weatherData.daily);
    setMessage(message, `Weather loaded for ${place.name}, ${place.country}.`);
    window.setTimeout(() => setMessage(message, ''), 2800);
  } catch (error) {
    setMessage(message, error.message || 'Unable to load weather. Check your connection and try again.', true);
    if (!state.weatherJson) {
      $('#forecast-grid').innerHTML = '<div class="forecast-loading">Weather forecast could not be loaded.</div>';
    }
  } finally {
    button.disabled = false;
    button.innerHTML = 'Get weather <span>→</span>';
  }
}

async function loadQuote() {
  const button = $('#new-quote-button');
  button.disabled = true;
  button.innerHTML = 'Fetching…';
  try {
    const data = await fetchJson(API.quotes);
    state.quoteJson = data;
    $('#quote-text').textContent = `“${data.quote}”`;
    $('#quote-author').textContent = data.author || 'Unknown author';
    $('#author-avatar').textContent = (data.author || 'Q').trim().charAt(0).toUpperCase();
  } catch (error) {
    $('#quote-text').textContent = 'The quote service could not be reached. Please check your internet connection and try again.';
    $('#quote-author').textContent = 'API unavailable';
  } finally {
    button.disabled = false;
    button.innerHTML = 'New quote <span>↻</span>';
  }
}

function productCard(product) {
  const title = escapeHtml(product.title || 'Untitled product');
  const description = escapeHtml(product.description || 'No description provided.');
  const category = escapeHtml(product.category || 'General');
  const image = product.thumbnail ? escapeHtml(product.thumbnail) : '';
  const safeImage = image ? `<img loading="lazy" src="${image}" alt="${title}" onerror="this.style.display='none'; this.nextElementSibling.hidden=false" /><span class="product-image-placeholder" hidden>▦</span>` : '<span class="product-image-placeholder">▦</span>';
  const price = Number.isFinite(Number(product.price)) ? Number(product.price).toLocaleString('en-US', { style: 'currency', currency: 'USD' }) : '—';
  const rating = Number.isFinite(Number(product.rating)) ? Number(product.rating).toFixed(1) : '—';
  return `<article class="product-card"><div class="product-image-wrap">${safeImage}</div><div class="product-body"><span class="product-category">${category}</span><h3 class="product-title">${title}</h3><p class="product-description">${description}</p><div class="product-card-bottom"><span class="product-price">${price}</span><span class="product-rating">★ ${rating} <span>/ 5</span></span></div></div></article>`;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}

async function loadProducts({ reset = false } = {}) {
  const grid = $('#products-grid');
  const message = $('#products-message');
  const loadMore = $('#load-more-button');
  if (reset) {
    state.productSkip = 0;
    state.loadedProducts = [];
    grid.innerHTML = '<div class="product-loading">Loading product data…</div>';
  }
  const query = state.productQuery;
  loadMore.disabled = true;
  loadMore.textContent = 'Loading…';
  setMessage(message, 'Requesting product data…');
  try {
    const params = new URLSearchParams({ limit: String(state.productLimit), skip: String(state.productSkip) });
    const url = query ? `${API.products}/search?q=${encodeURIComponent(query)}&${params.toString()}` : `${API.products}?${params.toString()}`;
    const data = await fetchJson(url);
    state.productsJson = data;
    const records = Array.isArray(data.products) ? data.products : [];
    state.loadedProducts = reset ? records : state.loadedProducts.concat(records);
    grid.innerHTML = state.loadedProducts.length ? state.loadedProducts.map(productCard).join('') : '<div class="product-loading">No matching products found. Try another search.</div>';
    $('#product-count').textContent = `${state.loadedProducts.length} of ${data.total ?? state.loadedProducts.length} products shown`;
    state.productSkip = state.loadedProducts.length;
    loadMore.hidden = state.productSkip >= (data.total || 0) || records.length === 0;
    setMessage(message, 'Product data loaded successfully.');
    window.setTimeout(() => setMessage(message, ''), 2200);
  } catch (error) {
    setMessage(message, error.message || 'Unable to load products. Check your connection and try again.', true);
    grid.innerHTML = '<div class="product-loading">Could not retrieve product data. Please try again.</div>';
    loadMore.hidden = true;
  } finally {
    loadMore.disabled = false;
    loadMore.innerHTML = 'Load more products <span>↓</span>';
  }
}

function currentRawJson() {
  if (state.currentView === 'weather') return state.weatherJson;
  if (state.currentView === 'quotes') return state.quoteJson;
  return state.productsJson;
}

function openJsonModal() {
  const raw = currentRawJson();
  $('#raw-json-output').textContent = raw ? JSON.stringify(raw, null, 2) : 'No response available yet. Load data from this section first.';
  $('#json-modal').hidden = false;
  $('#close-json-modal').focus();
}
function closeJsonModal() { $('#json-modal').hidden = true; }

function refreshCurrentView() {
  if (state.currentView === 'weather') return loadWeather();
  if (state.currentView === 'quotes') return loadQuote();
  return loadProducts({ reset: true });
}

$('#weather-form').addEventListener('submit', (event) => {
  event.preventDefault();
  loadWeather();
});
$('#new-quote-button').addEventListener('click', loadQuote);
$('#refresh-button').addEventListener('click', refreshCurrentView);
$('#product-form').addEventListener('submit', (event) => {
  event.preventDefault();
  state.productQuery = $('#product-search-input').value.trim();
  loadProducts({ reset: true });
});
$('#load-more-button').addEventListener('click', () => loadProducts());
$$('.nav-item').forEach((button) => button.addEventListener('click', () => {
  showView(button.dataset.view);
  if (button.dataset.view === 'quotes' && !state.quoteJson) loadQuote();
  if (button.dataset.view === 'products' && !state.productsJson) loadProducts({ reset: true });
}));
$('#json-floating-button').addEventListener('click', openJsonModal);
$('#close-json-modal').addEventListener('click', closeJsonModal);
$('#close-json-modal-bottom').addEventListener('click', closeJsonModal);
$('#json-modal').addEventListener('click', (event) => { if (event.target === $('#json-modal')) closeJsonModal(); });
document.addEventListener('keydown', (event) => { if (event.key === 'Escape') closeJsonModal(); });
$('#copy-json-button').addEventListener('click', async () => {
  const text = $('#raw-json-output').textContent;
  const button = $('#copy-json-button');
  try {
    await navigator.clipboard.writeText(text);
    button.textContent = 'Copied!';
  } catch {
    button.textContent = 'Select JSON to copy';
  }
  window.setTimeout(() => { button.textContent = 'Copy JSON'; }, 1700);
});

$('#today-date').textContent = friendlyDate();
showView('weather');
loadWeather('Chennai');
