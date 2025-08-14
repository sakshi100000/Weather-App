import React, { useState } from "react";
import axios from "axios";
import { WiDaySunny, WiCloud, WiRain, WiSnow, WiThunderstorm, WiFog } from "react-icons/wi";
import "./App.css";

function App() {
  const [city, setCity] = useState("");
  const [weather, setWeather] = useState(null);
  const [error, setError] = useState("");

  const API_KEY = "92fcda54aa7e6f7febd2f8edadc6926c"; // Replace with OpenWeatherMap API Key

  const getWeatherIcon = (main) => {
    switch (main) {
      case "Clear": return <WiDaySunny />;
      case "Clouds": return <WiCloud />;
      case "Rain": return <WiRain />;
      case "Snow": return <WiSnow />;
      case "Thunderstorm": return <WiThunderstorm />;
      case "Fog":
      case "Mist":
      case "Haze": return <WiFog />;
      default: return <WiDaySunny />;
    }
  };

  const getWeather = async () => {
    if (!city) return;
    try {
      const response = await axios.get(
        `https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${API_KEY}&units=metric`
      );
      setWeather(response.data);
      setError("");
    } catch (err) {
      setError("City not found! Please try again.");
      setWeather(null);
    }
  };

  return (
    <div className="app">
      <div className="weather-card">
        <h1 className="title">🌤 Weather App</h1>
        <div className="search">
          <input
            type="text"
            placeholder="Enter city name..."
            value={city}
            onChange={(e) => setCity(e.target.value)}
          />
          <button onClick={getWeather}>Search</button>
        </div>

        {error && <p className="error">{error}</p>}

        {weather && (
          <div className="weather-info">
            <div className="icon">{getWeatherIcon(weather.weather[0].main)}</div>
            <h2>{weather.name}, {weather.sys.country}</h2>
            <p className="temp">{Math.round(weather.main.temp)}°C</p>
            <p className="desc">{weather.weather[0].description}</p>
            <div className="extra-info">
              <p>💧 Humidity: {weather.main.humidity}%</p>
              <p>💨 Wind: {weather.wind.speed} m/s</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
