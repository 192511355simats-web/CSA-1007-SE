# API Pulse — Public API Explorer

A responsive web application that fetches and displays information from public APIs. It is designed as a beginner-friendly API integration project.

## Features

- **Weather:** Search for a city and view current conditions, humidity, wind, precipitation, and a five-day forecast.
- **Daily quote:** Fetch a random quote and its author.
- **Products:** Search a sample product catalogue and load more results.
- **Raw JSON viewer:** Inspect and copy the JSON response returned by the active API view.
- **Responsive design:** Works on desktop, tablet, and mobile screens.
- **No API key required** for the included endpoints.

## APIs used

1. Open-Meteo Geocoding API — `https://geocoding-api.open-meteo.com/v1/search`
2. Open-Meteo Forecast API — `https://api.open-meteo.com/v1/forecast`
3. DummyJSON Quotes API — `https://dummyjson.com/quotes/random`
4. DummyJSON Products API — `https://dummyjson.com/products`

Open-Meteo provides weather data without an API key for non-commercial usage; attribution is included in the UI. DummyJSON provides sample data intended for prototyping and learning.

## Run on localhost (Windows)

### Option 1: Use the included batch file

1. Extract the ZIP file.
2. Open the `public_api_explorer` folder.
3. Double-click `run.bat`.
4. Open `http://localhost:5500` in Chrome or another browser.
5. Keep the terminal window open while using the application. Press **Ctrl + C** in the terminal to stop the server.

Python 3 must be installed and available as `python` or `py` on the PATH.

### Option 2: Run manually

Open Command Prompt in this folder and run:

```bash
python -m http.server 5500
```

Then visit `http://localhost:5500`.

You can also open `index.html` directly, but using localhost is recommended for a consistent browser environment.

## Project files

- `index.html` — page structure and UI components
- `styles.css` — responsive layout and styling
- `app.js` — API requests, response handling, data rendering, and JSON viewer
- `run.bat` — starts a local Python HTTP server

## How it works

The browser uses JavaScript's `fetch()` function to send HTTP GET requests to the public API endpoints. Responses are converted from JSON and inserted into the page. There is no database or custom backend in this demo; the API providers supply the data.

## Troubleshooting

- Check your internet connection if the loading/error message appears.
- If port 5500 is already in use, change `5500` in `run.bat` or use another port in the manual command.
- If Windows does not recognize `python`, install Python 3 or try `py -m http.server 5500`.
- Open browser DevTools (F12 → Console) to inspect request errors.
