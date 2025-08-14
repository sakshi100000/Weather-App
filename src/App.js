import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import {
  WiDaySunny,
  WiCloud,
  WiRain,
  WiSnow,
  WiThunderstorm,
  WiFog,
} from "react-icons/wi";
import "./App.css";

const API_KEY =
  process.env.REACT_APP_OPENWEATHER_KEY || "92fcda54aa7e6f7febd2f8edadc6926c"; // put key in .env

function App() {
  const [city, setCity] = useState("");
  const [units, setUnits] = useState("metric"); // "metric" (°C, m/s) or "imperial" (°F, mph)
  const [weather, setWeather] = useState(null); // current weather
  const [forecast, setForecast] = useState([]); // 5-day daily slice
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [bg, setBg] = useState("clear"); // background theme by weather

  const speedUnit = units === "metric" ? "m/s" : "mph";

  const getWeatherIcon = (main, size = 64) => {
    switch (main) {
      case "Clear":
        return <WiDaySunny size={size} />;
      case "Clouds":
        return <WiCloud size={size} />;
      case "Rain":
        return <WiRain size={size} />;
      case "Snow":
        return <WiSnow size={size} />;
      case "Thunderstorm":
        return <WiThunderstorm size={size} />;
      case "Fog":
      case "Mist":
      case "Haze":
        return <WiFog size={size} />;
      default:
        return <WiDaySunny size={size} />;
    }
  };

  const setBackgroundFromMain = (main) => {
    const key = (main || "Clear").toLowerCase(); // e.g., "rain"
    if (["clear", "clouds", "rain", "snow", "thunderstorm", "fog", "mist", "haze"].includes(key)) {
      setBg(key === "mist" || key === "haze" ? "fog" : key);
    } else {
      setBg("clear");
    }
  };

  const formatTime = (unixSeconds, tzOffsetSeconds, opts) => {
    // Adjust UTC timestamp to city local time by adding timezone offset
    const d = new Date((unixSeconds + tzOffsetSeconds) * 1000);
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", ...opts });
  };

  const formatDate = (unixSeconds, tzOffsetSeconds) => {
    const d = new Date((unixSeconds + tzOffsetSeconds) * 1000);
    return d.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });
  };

  const buildDailyForecast = (list, tz) => {
    // list = 3-hour steps for 5 days. Pick around local noon each day.
    const byDay = {};
    list.forEach((item) => {
      const local = new Date((item.dt + tz) * 1000);
      const dayKey = local.toISOString().slice(0, 10); // YYYY-MM-DD
      const hour = local.getUTCHours(); // after shifting, UTC hours represent local hours
      const score = Math.abs(12 - hour); // closeness to noon
      if (!byDay[dayKey] || score < byDay[dayKey].score) {
        byDay[dayKey] = { item, score };
      }
    });
    // Keep next 5 distinct days in order
    return Object.keys(byDay)
      .sort()
      .slice(0, 5)
      .map((k) => byDay[k].item);
  };

  const fetchByCity = async (q) => {
    if (!q) return;
    try {
      setLoading(true);
      setError("");

      const currentUrl = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(
        q
      )}&appid=${API_KEY}&units=${units}`;
      const current = await axios.get(currentUrl);

      const { coord, weather: ww } = current.data;
      setWeather(current.data);
      setBackgroundFromMain(ww?.[0]?.main);
      localStorage.setItem("lastCity", current.data.name);

      const forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?lat=${coord.lat}&lon=${coord.lon}&appid=${API_KEY}&units=${units}`;
      const fc = await axios.get(forecastUrl);

      const tz = fc.data.city.timezone || 0;
      const daily = buildDailyForecast(fc.data.list, tz);
      setForecast(daily);
    } catch (err) {
      console.error(err.response ? err.response.data : err.message);
      setError(err?.response?.data?.message || "Unable to fetch weather. Try again.");
      setWeather(null);
      setForecast([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchByCoords = async (lat, lon) => {
    try {
      setLoading(true);
      setError("");

      const currentUrl = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=${units}`;
      const current = await axios.get(currentUrl);

      const { name, weather: ww } = current.data;
      setWeather(current.data);
      setBackgroundFromMain(ww?.[0]?.main);
      if (name) localStorage.setItem("lastCity", name);

      const forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=${units}`;
      const fc = await axios.get(forecastUrl);

      const tz = fc.data.city.timezone || 0;
      const daily = buildDailyForecast(fc.data.list, tz);
      setForecast(daily);
    } catch (err) {
      console.error(err.response ? err.response.data : err.message);
      setError(err?.response?.data?.message || "Unable to fetch weather. Try again.");
      setWeather(null);
      setForecast([]);
    } finally {
      setLoading(false);
    }
  };

  const onSearch = () => fetchByCity(city);

  const onEnterKey = (e) => {
    if (e.key === "Enter") onSearch();
  };

  const onToggleUnits = () => {
    setUnits((u) => (u === "metric" ? "imperial" : "metric"));
  };

  const onUseMyLocation = () => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        fetchByCoords(latitude, longitude);
      },
      (err) => {
        console.error(err);
        setError("Location permission denied. Please search by city.");
      }
    );
  };

  // Re-fetch when units change (if we have a city already or last location)
  useEffect(() => {
    if (weather?.name) {
      fetchByCity(weather.name);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [units]);

  // Load last city on first render
  useEffect(() => {
    const last = localStorage.getItem("lastCity");
    if (last) {
      setCity(last);
      fetchByCity(last);
    }
  }, []);

  const tz = useMemo(() => weather?.timezone ?? 0, [weather]);
  const localTime = useMemo(
    () => (weather ? formatTime(weather.dt, tz) : ""),
    [weather, tz]
  );

  return (
    <div className={`app ${bg}`}>
      <div className="weather-card">
        <h1 className="title">🌤 Weather App</h1>

        <div className="controls">
          <div className="search">
            <input
              type="text"
              placeholder="Enter city name..."
              value={city}
              onChange={(e) => setCity(e.target.value)}
              onKeyDown={onEnterKey}
            />
            <button onClick={onSearch} disabled={loading}>
              Search
            </button>
          </div>

          <div className="actions">
            <button className="secondary" onClick={onUseMyLocation} disabled={loading}>
              Use my location
            </button>
            <button className="secondary" onClick={onToggleUnits} disabled={loading}>
              Toggle °C / °F
            </button>
          </div>
        </div>

        {error && <p className="error">⚠️ {error}</p>}

        {loading && (
          <div className="loading">
            <div className="spinner" />
            <span>Fetching weather…</span>
          </div>
        )}

        {weather && !loading && (
          <>
            <div className="weather-info">
              <div className="icon">{getWeatherIcon(weather.weather[0].main, 72)}</div>
              <h2>
                {weather.name}, {weather.sys.country}
              </h2>

              <p className="time">🕒 Local time: {localTime}</p>

              <p className="temp">
                {Math.round(weather.main.temp)}
                {units === "metric" ? "°C" : "°F"}
              </p>
              <p className="desc">{weather.weather[0].description}</p>

              <div className="extra-info">
                <p>🌡️ Feels like: {Math.round(weather.main.feels_like)}{units === "metric" ? "°C" : "°F"}</p>
                <p>💧 Humidity: {weather.main.humidity}%</p>
                <p>💨 Wind: {Math.round(weather.wind.speed)} {speedUnit}</p>
              </div>

              <div className="sunset-sunrise">
                <p>🌅 Sunrise: {formatTime(weather.sys.sunrise, tz)}</p>
                <p>🌇 Sunset: {formatTime(weather.sys.sunset, tz)}</p>
              </div>
            </div>

            {forecast.length > 0 && (
              <div className="forecast">
                {forecast.map((item, idx) => (
                  <div key={idx} className="forecast-day">
                    <div className="small-icon">
                      {getWeatherIcon(item.weather[0].main, 36)}
                    </div>
                    <p className="day">{formatDate(item.dt, tz)}</p>
                    <p className="f-temp">
                      {Math.round(item.main.temp)}
                      {units === "metric" ? "°C" : "°F"}
                    </p>
                    <p className="f-desc">{item.weather[0].description}</p>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default App;
