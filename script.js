
/* =========================================
   DOM Elements
   ========================================= */

// Get the search form to handle form submission
const searchForm = document.getElementById("search-form");

// Get the input field containing the city name
const cityInput = document.getElementById("city-input");

// Get the search button to control its loading state
const searchButton = document.getElementById("search-button");

// Get the message container for status and error messages
const message = document.getElementById("message");

// Get the section containing the city search results
const cityResults = document.getElementById("city-results");

// Get the list used to display matching cities
const cityList = document.getElementById("city-list");

// Get the card used to display current weather information
const currentWeather = document.getElementById("current-weather");

// Get the seven-day weather forecast section
const forecastSection = document.getElementById("forecast-section");

// Get the container for individual daily forecast cards
const forecastList = document.getElementById("forecast-list");


// Get the element displaying the city and country name
const locationName = document.getElementById("location-name");

// Get the element displaying the weather condition icon
const weatherIcon = document.getElementById("weather-icon");

// Get the element displaying the current temperature
const temperature = document.getElementById("temperature");

// Get the element displaying the Persian weather description
const weatherDescription = document.getElementById("weather-description");

// Get the element displaying the apparent temperature
const feelsLike = document.getElementById("feels-like");

// Get the element displaying the relative humidity
const humidity = document.getElementById("humidity");

// Get the element displaying the wind speed
const windSpeed = document.getElementById("wind-speed");

// Get the element displaying cached data information
const cacheInfo = document.getElementById("cache-info");

// Get the button used to switch temperature units
const unitToggle = document.getElementById("unit-toggle");

// Get the section displaying recently visited cities
const recentSection = document.getElementById("recent-section");

// Get the container for recent city buttons
const recentCitiesContainer =
    document.getElementById("recent-cities");

/* =========================================
   API Configuration
   ========================================= */

// Geocoding API: converts a city name into geographic coordinates
const GEOCODING_API =
    "https://geocoding-api.open-meteo.com/v1/search";

// Forecast API: retrieves weather information using coordinates
const FORECAST_API =
    "https://api.open-meteo.com/v1/forecast";

/* =========================================
   Cache Configuration
   ========================================= */

// Define the cache validity period in milliseconds
// 30 minutes × 60 seconds × 1000 milliseconds
const CACHE_DURATION = 30 * 60 * 1000;


/* =========================================
   Application State
   ========================================= */

// Define the localStorage key for the temperature unit preference
const UNIT_STORAGE_KEY = "weather-temperature-unit";

// Set Celsius as the default temperature unit
let temperatureUnit = "C";

// Store the currently displayed city
let selectedCity = null;

// Store the original weather response in Celsius
let selectedWeatherData = null;

// Define the localStorage key for recent city history
const RECENT_CITIES_KEY = "weather-recent-cities";

// Define the maximum number of recently visited cities
const MAX_RECENT_CITIES = 5;

// Store the recently visited city objects
let recentCities = [];


/* =========================================
   Temperature Unit Preference
   ========================================= */

/**
 * Loads the previously selected temperature unit
 * from the browser's localStorage.
 *
 * @returns {string} Celsius or Fahrenheit unit.
 */
function loadTemperatureUnit() {

    try {

        // Read the saved temperature unit preference
        const savedUnit =
            localStorage.getItem(UNIT_STORAGE_KEY);

        // Accept only supported temperature units
        if (savedUnit === "C" || savedUnit === "F") {
            return savedUnit;
        }

    } catch (error) {

        // Handle unavailable browser storage
        console.warn(
            "Unable to load temperature unit:",
            error
        );
    }

    // Use Celsius when no valid preference exists
    return "C";
}


/**
 * Saves the selected temperature unit in localStorage
 * so the preference survives a page reload.
 */
function saveTemperatureUnit() {

    try {

        // Store the current temperature unit
        localStorage.setItem(
            UNIT_STORAGE_KEY,
            temperatureUnit
        );

    } catch (error) {

        // Handle storage errors without stopping the application
        console.warn(
            "Unable to save temperature unit:",
            error
        );
    }
}


// Restore the user's temperature unit preference
temperatureUnit = loadTemperatureUnit();



/* =========================================
   Message Management
   ========================================= */

/**
 * Displays a status, success, warning, or error message
 * directly inside the page without using alert().
 *
 * @param {string} text - Message to display.
 * @param {string} type - CSS class representing the message type.
 */
function showMessage(text, type = "info") {

    // Update the visible message text
    message.textContent = text;

    // Apply the appropriate CSS class
    message.className = type;
}


/* =========================================
   Loading State Management
   ========================================= */


/**
 * Controls interactive buttons while an API request
 * is being processed to prevent duplicate requests.
 *
 * @param {boolean} isLoading - Current loading state.
 */
function setLoading(isLoading) {

    // Disable or enable the main search button
    searchButton.disabled = isLoading;

    // Update the search button label
    searchButton.textContent = isLoading
        ? "در حال دریافت..."
        : "جستجو";

    // Find all buttons in the recent cities container
    const recentButtons =
        recentCitiesContainer.querySelectorAll("button");

    // Update the loading state of every recent city button
    for (const button of recentButtons) {

        button.disabled = isLoading;
    }
}



/* =========================================
   Geocoding API
   ========================================= */

/**
 * Searches for cities matching the given name
 * using the Open-Meteo Geocoding API.
 *
 * @param {string} cityName - City name entered by the user.
 * @returns {Promise<Array>} List of matching cities.
 */
async function searchCities(cityName) {

    // Build the API URL with a maximum of five Persian results.
    // Encode the city name to support Persian and special characters.
    const url = `${GEOCODING_API}?name=${encodeURIComponent(cityName)}&count=5&language=fa`;

    // Send an asynchronous HTTP GET request to the API
    const response = await fetch(url);

    // Check whether the HTTP request was successful
    if (!response.ok) {

        // Throw an error so the caller can handle the failure
        throw new Error("City search failed");
    }

    // Convert the HTTP response body into a JavaScript object
    const data = await response.json();

    // Return an empty array if the results field is missing
    // because the API may omit it when no city is found
    return data.results || [];
}


/* =========================================
   Forecast API
   ========================================= */

/**
 * Retrieves current weather and a seven-day forecast
 * from Open-Meteo using geographic coordinates.
 *
 * @param {number} latitude - Latitude of the selected city.
 * @param {number} longitude - Longitude of the selected city.
 * @returns {Promise<Object>} Weather forecast data.
 */
async function fetchWeather(latitude, longitude) {

    // Define the required current weather fields
    const currentFields = [
        "temperature_2m",
        "apparent_temperature",
        "relative_humidity_2m",
        "wind_speed_10m",
        "weather_code",
        "is_day"
    ].join(",");

    // Define the required daily forecast fields
    const dailyFields = [
        "weather_code",
        "temperature_2m_max",
        "temperature_2m_min",
        "precipitation_probability_max"
    ].join(",");

    // Build the API URL using the selected city's coordinates
    const url =
        `${FORECAST_API}?latitude=${latitude}` +
        `&longitude=${longitude}` +
        `&current=${currentFields}` +
        `&daily=${dailyFields}` +
        `&timezone=auto` +
        `&forecast_days=7`;

    // Send an asynchronous HTTP GET request
    const response = await fetch(url);

    // Check whether the HTTP request was successful
    if (!response.ok) {

        // Throw an error to be handled by the caller
        throw new Error("Weather request failed");
    }

    // Convert the response body into a JavaScript object
    const data = await response.json();

    // Return the weather information to the calling function
    return data;
}


/* =========================================
   Weather Cache Management
   ========================================= */

/**
 * Generates a unique cache key based on the
 * geographic coordinates of a city.
 *
 * @param {number} latitude - City latitude.
 * @param {number} longitude - City longitude.
 * @returns {string} Unique weather cache key.
 */
function getCacheKey(latitude, longitude) {

    // Use coordinates instead of the searched city name
    return `weather:${latitude}:${longitude}`;
}

/**
 * Stores weather data and its retrieval time
 * in the browser's localStorage.
 *
 * @param {number} latitude - City latitude.
 * @param {number} longitude - City longitude.
 * @param {Object} weatherData - Forecast API response.
 */
function saveWeatherCache(latitude, longitude, weatherData) {

    // Generate the cache key using geographic coordinates
    const key = getCacheKey(latitude, longitude);

    // Store the weather response together with its retrieval time
    const cacheEntry = {
        timestamp: Date.now(),
        data: weatherData
    };

    try {

        // Convert the cache object into JSON and save it
        localStorage.setItem(
            key,
            JSON.stringify(cacheEntry)
        );

    } catch (error) {

        // Handle unavailable or full browser storage
        console.warn("Unable to save weather cache:", error);
    }
}


/**
 * Retrieves previously cached weather information
 * using the geographic coordinates of a city.
 *
 * @param {number} latitude - City latitude.
 * @param {number} longitude - City longitude.
 * @returns {Object|null} Cached weather entry or null.
 */
function getWeatherCache(latitude, longitude) {

    // Generate the cache key for the selected city
    const key = getCacheKey(latitude, longitude);

    try {

        // Read the stored JSON string from localStorage
        const storedValue = localStorage.getItem(key);

        // Return null when no cached information exists
        if (!storedValue) {
            return null;
        }

        // Convert the stored JSON string into an object
        const cacheEntry = JSON.parse(storedValue);

        // Validate the structure of the cached information
        if (
            !cacheEntry ||
            !Number.isFinite(cacheEntry.timestamp) ||
            !cacheEntry.data ||
            !cacheEntry.data.current ||
            !cacheEntry.data.daily
        ) {
            return null;
        }

        // Return the stored weather information
        return cacheEntry;

    } catch (error) {

        // Handle invalid JSON or unavailable browser storage
        console.warn("Unable to read weather cache:", error);

        return null;
    }
}

/**
 * Checks whether a cached weather entry is still valid
 * according to the configured cache duration.
 *
 * @param {Object|null} cacheEntry - Stored cache entry.
 * @returns {boolean} True if the cache is valid.
 */
function isCacheValid(cacheEntry) {

    // Return false when no cached data exists
    if (!cacheEntry) {
        return false;
    }

    // Calculate the age of the cached data in milliseconds
    const age = Date.now() - cacheEntry.timestamp;

    // Cached data is valid only when its age is below 30 minutes
    return age >= 0 && age < CACHE_DURATION;
}

/**
 * Calculates the age of cached weather data
 * in complete minutes.
 *
 * @param {number} timestamp - Data retrieval time.
 * @returns {number} Age of the data in minutes.
 */
function getCacheAgeMinutes(timestamp) {

    // Calculate elapsed time in milliseconds
    const elapsedTime = Date.now() - timestamp;

    // Convert milliseconds to complete minutes
    return Math.max(
        0,
        Math.floor(elapsedTime / 60000)
    );
}



/* =========================================
   Weather Code Mapping
   ========================================= */

// Map WMO weather codes to Persian descriptions and weather icons.
// This shared mapping is used for both current and daily weather.
const WEATHER_CODES = {

    // Clear sky
    0: {
        description: "صاف",
        icon: "☀️"
    },

    // Mainly clear or partly cloudy
    1: {
        description: "کمی ابری",
        icon: "🌤️"
    },

    2: {
        description: "کمی ابری",
        icon: "🌤️"
    },

    // Overcast sky
    3: {
        description: "ابری",
        icon: "☁️"
    },

    // Fog and depositing rime fog
    45: {
        description: "مه",
        icon: "🌫️"
    },

    48: {
        description: "مه",
        icon: "🌫️"
    },

    // Drizzle and freezing drizzle
    51: {
        description: "نم‌نم باران",
        icon: "🌦️"
    },

    53: {
        description: "نم‌نم باران",
        icon: "🌦️"
    },

    55: {
        description: "نم‌نم باران",
        icon: "🌦️"
    },

    56: {
        description: "نم‌نم باران",
        icon: "🌦️"
    },

    57: {
        description: "نم‌نم باران",
        icon: "🌦️"
    },

    // Rain and freezing rain
    61: {
        description: "باران",
        icon: "🌧️"
    },

    63: {
        description: "باران",
        icon: "🌧️"
    },

    65: {
        description: "باران",
        icon: "🌧️"
    },

    66: {
        description: "باران",
        icon: "🌧️"
    },

    67: {
        description: "باران",
        icon: "🌧️"
    },

    // Snowfall and snow grains
    71: {
        description: "برف",
        icon: "❄️"
    },

    73: {
        description: "برف",
        icon: "❄️"
    },

    75: {
        description: "برف",
        icon: "❄️"
    },

    77: {
        description: "برف",
        icon: "❄️"
    },

    // Rain showers
    80: {
        description: "رگبار باران",
        icon: "🌧️"
    },

    81: {
        description: "رگبار باران",
        icon: "🌧️"
    },

    82: {
        description: "رگبار باران",
        icon: "🌧️"
    },

    // Snow showers
    85: {
        description: "رگبار برف",
        icon: "🌨️"
    },

    86: {
        description: "رگبار برف",
        icon: "🌨️"
    },

    // Thunderstorms
    95: {
        description: "رعد و برق",
        icon: "⛈️"
    },

    96: {
        description: "رعد و برق",
        icon: "⛈️"
    },

    99: {
        description: "رعد و برق",
        icon: "⛈️"
    }
};
/**
 * Converts a WMO weather code into a Persian description
 * and a corresponding weather icon.
 *
 * @param {number} code - Weather code returned by the API.
 * @param {number} isDay - Daytime (1) or nighttime (0).
 * @returns {Object} Weather description and icon.
 */
function getWeatherInfo(code, isDay = 1) {

    // Find the weather information for the given code.
    // Provide a fallback for unknown weather codes.
    const weather = WEATHER_CODES[code] || {
        description: "نامشخص",
        icon: "❔"
    };

    // Use a moon icon for clear nighttime conditions
    if (code === 0 && isDay === 0) {

        return {
            description: weather.description,
            icon: "🌙"
        };
    }

    // Return the corresponding weather description and icon
    return weather;
}



/* =========================================
   Temperature Formatting
   ========================================= */

/**
 * Converts and formats a temperature value
 * according to the user's selected unit.
 *
 * @param {number} value - Original temperature in Celsius.
 * @returns {string} Formatted temperature with its unit.
 */
function formatTemperature(value) {

    // Handle missing or invalid temperature values
    if (
        typeof value !== "number" ||
        !Number.isFinite(value)
    ) {
        return "نامشخص";
    }

    // Keep the original Celsius value unchanged
    let convertedValue = value;

    // Convert Celsius to Fahrenheit when required
    if (temperatureUnit === "F") {
        convertedValue = value * 9 / 5 + 32;
    }

    // Round the displayed temperature to one decimal place
    const roundedValue =
        Math.round(convertedValue * 10) / 10;

    // Return the temperature with the selected unit
    return `${roundedValue}°${temperatureUnit}`;
}

/**
 * Updates the temperature unit button according
 * to the currently selected unit.
 */
function updateUnitButton() {

    // Display the active temperature unit
    unitToggle.textContent =
        temperatureUnit === "C"
            ? "°C / °F"
            : "°F / °C";

    // Provide an accessible description of the button action
    unitToggle.setAttribute(
        "aria-label",
        temperatureUnit === "C"
            ? "تغییر یکای دما به فارنهایت"
            : "تغییر یکای دما به سلسیوس"
    );

    // Indicate whether Fahrenheit is currently selected
    unitToggle.setAttribute(
        "aria-pressed",
        String(temperatureUnit === "F")
    );
}

/**
 * Switches between Celsius and Fahrenheit,
 * saves the selected preference, and updates
 * the displayed weather without an API request.
 */
function toggleTemperatureUnit() {

    // Switch to the opposite temperature unit
    temperatureUnit =
        temperatureUnit === "C" ? "F" : "C";

    // Save the user's preference in localStorage
    saveTemperatureUnit();

    // Update the temperature unit button
    updateUnitButton();

    // Update the weather display only when valid data is visible
    if (
        selectedCity &&
        selectedWeatherData &&
        !currentWeather.hidden
    ) {

        // Re-render the current weather using the selected unit
        renderCurrentWeather(
            selectedCity,
            selectedWeatherData
        );

        // Re-render all seven forecast cards
        renderDailyForecast(
            selectedWeatherData.daily
        );
    }

    // Log the selected unit for debugging
    console.log(
        "Temperature unit:",
        temperatureUnit
    );
}




/* =========================================
   Date Formatting
   ========================================= */

/**
 * Converts a date string into a Persian weekday name.
 * The first forecast day is displayed as "امروز".
 *
 * @param {string} dateString - Date returned by the API.
 * @param {number} index - Index of the forecast day.
 * @returns {string} Persian weekday name.
 */
function getDayName(dateString, index) {

    // Display "Today" instead of the first weekday name
    if (index === 0) {
        return "امروز";
    }

    // Convert the API date string into a Date object
    const date = new Date(dateString + "T00:00:00Z");

    // Return the weekday name in Persian
    // Use UTC to preserve the calendar date returned by the API
    return date.toLocaleDateString("fa-IR", {
        weekday: "long",
        timeZone: "UTC"
    });
}


/* =========================================
   Current Weather Rendering
   ========================================= */

/**
 * Displays the current weather information
 * of the selected city inside the main weather card.
 *
 * @param {Object} city - Selected city information.
 * @param {Object} weatherData - Forecast API response.
 */
function renderCurrentWeather(city, weatherData) {

    // Extract the current weather information from the API response
    const current = weatherData.current;

    // Convert the weather code into a Persian description and icon
    const weatherInfo = getWeatherInfo(
        current.weather_code,
        current.is_day
    );

    // Display the selected city and country
    locationName.textContent =
        `${city.name}، ${city.country || "نامشخص"}`;

    // Display the icon corresponding to the current weather
    weatherIcon.textContent = weatherInfo.icon;

    // Display the current temperature with its unit
    temperature.textContent =
        formatTemperature(current.temperature_2m);

    // Display the Persian weather condition description
    weatherDescription.textContent =
        weatherInfo.description;

    // Display the apparent temperature
    feelsLike.textContent =
        formatTemperature(current.apparent_temperature);

    // Display the relative humidity as a percentage
    humidity.textContent =
        current.relative_humidity_2m == null
            ? "نامشخص"
            : `${current.relative_humidity_2m}%`;

    // Display the wind speed in kilometers per hour
    windSpeed.textContent =
        current.wind_speed_10m == null
            ? "نامشخص"
            : `${current.wind_speed_10m} km/h`;

    // Apply the night class when the selected city is experiencing nighttime
    // The actual background colors are defined in the CSS file
    currentWeather.classList.toggle(
        "night",
        current.is_day === 0
    );

    // Make the current weather card visible
    currentWeather.hidden = false;
}


/* =========================================
   Daily Forecast Rendering
   ========================================= */

/**
 * Creates and displays the seven daily forecast cards
 * using the daily weather data returned by Open-Meteo.
 *
 * @param {Object} daily - Daily forecast data.
 */
function renderDailyForecast(daily) {

    // Remove previously displayed forecast cards
    forecastList.replaceChildren();

    // Iterate through the seven forecast days
    for (let i = 0; i < 7; i++) {

        // Get the Persian name of the current forecast day
        const dayName = getDayName(daily.time[i], i);

        // Convert the daily weather code into an icon and description
        const weatherInfo = getWeatherInfo(
            daily.weather_code[i]
        );

        // Format the maximum daily temperature
        const maxTemperature = formatTemperature(
            daily.temperature_2m_max[i]
        );

        // Format the minimum daily temperature
        const minTemperature = formatTemperature(
            daily.temperature_2m_min[i]
        );

        // Get the maximum probability of precipitation
        const rainProbability =
            daily.precipitation_probability_max[i];

        // Create the main container for the daily forecast card
        const card = document.createElement("article");
        card.className = "forecast-card";

        // Create the weekday name element
        const dayElement = document.createElement("h3");
        dayElement.className = "forecast-day";
        dayElement.textContent = dayName;

        // Create the weather icon element
        const iconElement = document.createElement("div");
        iconElement.className = "forecast-icon";
        iconElement.textContent = weatherInfo.icon;

        // Provide an accessible Persian description for the icon
        iconElement.setAttribute("role", "img");
        iconElement.setAttribute(
            "aria-label",
            weatherInfo.description
        );

        // Create the maximum temperature element
        const maxElement = document.createElement("p");
        maxElement.className = "forecast-max";
        // Display the maximum temperature with a clear label
        maxElement.textContent = `بیشینه: ${maxTemperature}`;
        maxElement.title = "بیشترین دما";

        // Create the minimum temperature element
        const minElement = document.createElement("p");
        minElement.className = "forecast-min";
        // Display the minimum temperature with a clear label
        minElement.textContent = `کمینه: ${minTemperature}`;
        minElement.title = "کمترین دما";

        // Create the precipitation probability element
        const rainElement = document.createElement("p");
        rainElement.className = "forecast-rain";

        // Handle missing precipitation data without displaying null
        rainElement.textContent =
            rainProbability == null
                ? "بارش: نامشخص"
                : `بارش: ${rainProbability}%`;

        // Add all weather elements to the forecast card
        card.append(
            dayElement,
            iconElement,
            maxElement,
            minElement,
            rainElement
        );

        // Add the completed card to the forecast container
        forecastList.appendChild(card);
    }

    // Make the seven-day forecast section visible
    forecastSection.hidden = false;
}


/* =========================================
   Recent Cities Management
   ========================================= */

/**
 * Loads recently visited cities from localStorage.
 *
 * @returns {Array} Array of recently visited cities.
 */
function loadRecentCities() {

    try {

        // Read the previously saved city history
        const storedCities =
            localStorage.getItem(RECENT_CITIES_KEY);

        // Return an empty list when no history exists
        if (!storedCities) {
            return [];
        }

        // Convert the stored JSON string into an array
        const cities = JSON.parse(storedCities);

        // Validate the stored data type
        if (!Array.isArray(cities)) {
            return [];
        }

        // Keep only city objects with valid names and coordinates
        const validCities = cities.filter(function (city) {

            // Validate the information required for weather retrieval
            return city &&
                typeof city.name === "string" &&
                Number.isFinite(city.latitude) &&
                Number.isFinite(city.longitude);

        });

        // Return no more than five recent cities
        return validCities.slice(0, MAX_RECENT_CITIES);

    } catch (error) {

        // Handle invalid JSON or unavailable browser storage
        console.warn("Unable to load recent cities:", error);

        return [];
    }
}


/**
 * Saves recently visited cities in localStorage
 * so the history remains available after a page reload.
 */
function saveRecentCities() {

    try {

        // Convert the recent city array into JSON
        // and store it in the browser's localStorage
        localStorage.setItem(
            RECENT_CITIES_KEY,
            JSON.stringify(recentCities)
        );

    } catch (error) {

        // Handle storage errors without stopping the application
        console.warn("Unable to save recent cities:", error);
    }
}


/**
 * Adds a visited city to the recent city history,
 * removes duplicate entries, and keeps only five cities.
 *
 * @param {Object} city - Recently visited city.
 */
function addRecentCity(city) {

    // Store only the city information required by the application
    const recentCity = {
        id: city.id,
        name: city.name,
        admin1: city.admin1,
        country: city.country,
        latitude: city.latitude,
        longitude: city.longitude,
        timezone: city.timezone
    };

    // Generate the coordinate-based key of the selected city
    const cityKey = getCacheKey(
        city.latitude,
        city.longitude
    );

    // Remove any previous occurrence of the same city
    recentCities = recentCities.filter(function (item) {

        // Compare cities using their geographic coordinates
        return getCacheKey(
            item.latitude,
            item.longitude
        ) !== cityKey;

    });

    // Insert the most recently visited city at the beginning
    recentCities.unshift(recentCity);

    // Keep only the five most recently visited cities
    recentCities = recentCities.slice(
        0,
        MAX_RECENT_CITIES
    );

    // Save the updated city history
    saveRecentCities();

    // Update the recent city buttons
    renderRecentCities();
}


/**
 * Renders recently visited cities as clickable buttons
 * below the search form.
 */
function renderRecentCities() {

    // Remove all previously rendered recent city buttons
    recentCitiesContainer.replaceChildren();

    // Hide the section when no recent cities exist
    if (recentCities.length === 0) {

        recentSection.hidden = true;
        return;
    }

    // Create a button for every recently visited city
    for (const city of recentCities) {

        // Create a new button element
        const button = document.createElement("button");

        // Prevent the button from submitting the search form
        button.type = "button";

        // Display the city name on the button
        button.textContent = city.name;

        // Provide additional location details for similar city names
        button.title = [
            city.name,
            city.admin1,
            city.country
        ].filter(Boolean).join("، ");

        // Disable city selection while another request is active
        button.disabled = searchButton.disabled;

        // Handle the selection of a recently visited city
        button.addEventListener("click", async function () {

            // Prevent duplicate requests during loading
            if (searchButton.disabled) {
                return;
            }

            // Update the search input with the selected city name
            cityInput.value = city.name;

            // Retrieve weather directly using stored coordinates
            // without calling the Geocoding API
            await selectCity(city);

        });

        // Insert the completed button into the history container
        recentCitiesContainer.appendChild(button);
    }

    // Make the recent cities section visible
    recentSection.hidden = false;
}




/* =========================================
   City Selection
   ========================================= */

/**
 * Retrieves and displays the weather of a selected city
 * using fresh API data, valid cached data, or stale cached
 * data when the weather request fails.
 *
 * @param {Object} city - Selected city object.
 */
async function selectCity(city) {

    // Hide the city selection section
    cityResults.hidden = true;

    // Remove previous search results
    cityList.replaceChildren();

    // Hide previously displayed weather information
    currentWeather.hidden = true;
    forecastSection.hidden = true;

    // Disable the search button during processing
    setLoading(true);

    // Inform the user that weather data is being retrieved
    showMessage(
        `در حال دریافت اطلاعات هواشناسی ${city.name}...`
    );

    try {

        // Extract the geographic coordinates of the selected city
        const latitude = city.latitude;
        const longitude = city.longitude;

        // Retrieve previously stored weather data, if available
        const cacheEntry = getWeatherCache(
            latitude,
            longitude
        );

        // Declare variables for weather data and its source
        let weatherData;
        let cacheMessage = "";
        let isStaleData = false;

        // Check whether the cached information is still valid
        if (isCacheValid(cacheEntry)) {

            // Use valid cached data without sending a new request
            weatherData = cacheEntry.data;

            // Calculate the age of the cached information
            const age = getCacheAgeMinutes(
                cacheEntry.timestamp
            );

            // Prepare the cache information message
            cacheMessage =
                `داده از حافظه موقت دریافت شده است (${age} دقیقه پیش).`;

            // Log the weather data source for debugging
            console.log("Weather source: Cache");

        } else {

            try {

                // Request fresh weather data from the Forecast API
                weatherData = await fetchWeather(
                    latitude,
                    longitude
                );

                // Save the fresh weather data in localStorage
                saveWeatherCache(
                    latitude,
                    longitude,
                    weatherData
                );

                // Log the successful network request
                console.log("Weather source: API");

            } catch (fetchError) {

                // Log the network or HTTP error
                console.warn(
                    "Unable to retrieve fresh weather data:",
                    fetchError
                );

                // Use stale cached data if fresh data cannot be retrieved
                if (cacheEntry) {

                    // Retrieve the previously stored weather information
                    weatherData = cacheEntry.data;

                    // Mark the displayed information as outdated
                    isStaleData = true;

                    // Calculate the age of the stale information
                    const age = getCacheAgeMinutes(
                        cacheEntry.timestamp
                    );

                    // Prepare a clear warning about outdated data
                    cacheMessage =
                        `داده قدیمی ـ ${age} دقیقه پیش دریافت شده است.`;

                    // Log the stale cache fallback
                    console.log("Weather source: Stale cache");

                } else {

                    // Forward the error if no cached information exists
                    throw fetchError;
                }
            }
        }

        // Display the current weather information
        renderCurrentWeather(city, weatherData);

        // Display the seven-day weather forecast
        renderDailyForecast(weatherData.daily);

        // Store the successfully displayed city for unit changes
        selectedCity = city;

        // Store the original weather data without modifying its values
        selectedWeatherData = weatherData;

        // Add the successfully visited city to recent history
        addRecentCity(city);

        // Display cache information below the weather card
        cacheInfo.textContent = cacheMessage;

        // Apply a CSS class when outdated data is displayed
        cacheInfo.classList.toggle("stale", isStaleData);

        // Inform the user about the actual result of the operation
        if (isStaleData) {

            // Display a warning instead of a normal success message
            showMessage(
                "خطا در دریافت اطلاعات جدید هواشناسی؛ داده قدیمی نمایش داده می‌شود.",
                "warning"
            );

        } else {

            // Display a success message for fresh or valid cached data
            showMessage(
                `اطلاعات هواشناسی ${city.name} با موفقیت دریافت شد.`,
                "success"
            );
        }

    } catch (error) {

        // Log the original error for debugging purposes
        console.error(error);

        // Hide weather sections when no usable data is available
        currentWeather.hidden = true;
        forecastSection.hidden = true;

        // Display an error message inside the page
        showMessage(
            "خطا در دریافت اطلاعات هواشناسی. داده ذخیره‌شده قابل استفاده‌ای وجود ندارد.",
            "error"
        );

    } finally {

        // Re-enable the search button after processing finishes
        setLoading(false);
    }
}



/* =========================================
   City Search Results
   ========================================= */

/**
 * Creates a list of selectable city buttons
 * using the results returned by the Geocoding API.
 *
 * @param {Array} cities - Array of matching city objects.
 */
function renderCityResults(cities) {

    // Remove previous results to prevent duplicate list items
    cityList.replaceChildren();

    // Iterate through all cities returned by the API
    for (const city of cities) {

        // Create a list item for the current city
        const listItem = document.createElement("li");

        // Create a clickable button for city selection
        const button = document.createElement("button");

        // Prevent the button from submitting a form
        button.type = "button";

        // Extract the city name
        const cityName = city.name;

        // Extract the province or provide a fallback value
        const province = city.admin1 || "استان نامشخص";

        // Extract the country or provide a fallback value
        const country = city.country || "کشور نامشخص";

        // Display the city name, province, and country
        button.textContent =
            `${cityName}، ${province}، ${country}`;

        // Handle the selection of the current city
        button.addEventListener("click", async function () {

            // Wait until the selected city's weather data is retrieved
            await selectCity(city);

        });

        // Insert the button into its list item
        listItem.appendChild(button);

        // Insert the list item into the city results list
        cityList.appendChild(listItem);
    }

    // Make the city selection section visible
    cityResults.hidden = false;
}




/* =========================================
   Search Form Event Handler
   ========================================= */

// Handle form submission through the search button or Enter key
searchForm.addEventListener("submit", async function (event) {

    // Prevent the default form submission and page reload
    event.preventDefault();

    // Ignore additional submissions while a request is active
    if (searchButton.disabled) {
        return;
    }

    // Read the city name and remove unnecessary spaces
    const cityName = cityInput.value.trim();

    // Hide and clear the results of the previous search
    cityResults.hidden = true;
    cityList.replaceChildren();

    // Validate the input before sending an API request
    if (cityName === "") {

        // Display an error message for empty input
        showMessage("لطفاً نام شهر را وارد کنید.", "error");

        // Stop execution to avoid an unnecessary request
        return;
    }

    // Disable the search button while waiting for the API
    setLoading(true);

    // Inform the user that the request is being processed
    showMessage("در حال دریافت اطلاعات...");

    try {

        // Retrieve matching cities from the Geocoding API
        const cities = await searchCities(cityName);

        // Log the returned cities for debugging
        console.log(cities);

        // Handle the case where no matching city is found
        if (cities.length === 0) {

            // Display an inline error message
            showMessage(
                "شهری با این نام پیدا نشد.",
                "error"
            );

            // Stop execution because there are no results
            return;
        }

        // Check whether exactly one city was found
        if (cities.length === 1) {

            // Wait for the automatically selected city's weather data
            await selectCity(cities[0]);

        } else {

            // Display all matching cities for user selection
            renderCityResults(cities);

            // Ask the user to choose the intended city
            showMessage(
                "لطفاً شهر مورد نظر را انتخاب کنید."
            );
        }

    } catch (error) {

        // Log the original error for debugging purposes
        console.error(error);

        // Display a user-friendly network or HTTP error message
        showMessage(
            "خطا در دریافت اطلاعات. اتصال اینترنت را بررسی کنید.",
            "error"
        );

    } finally {

        // Re-enable the search button regardless of the result
        setLoading(false);

    }

});


/* =========================================
   Temperature Unit Event Handler
   ========================================= */

// Handle clicks on the temperature unit toggle button
unitToggle.addEventListener("click", toggleTemperatureUnit);

// Initialize the button using the saved temperature unit
updateUnitButton();

/* =========================================
   Recent Cities Initialization
   ========================================= */

// Restore the previously saved recent city history
recentCities = loadRecentCities();

// Display recent city buttons when the application starts
renderRecentCities();