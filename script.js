(function() {
    // ============================================
    // КОНФИГУРАЦИЯ И ДАННЫЕ
    // ============================================
    
    const API_KEY = 'e51e272f6b804b458314d8edea227bcd';
    
    const CITIES = [
        { name: 'Нижний Новгород', lat: 56.33, lon: 44.00 },
        { name: 'Арзамас', lat: 55.39, lon: 43.84 },
        { name: 'Дзержинск', lat: 56.24, lon: 43.46 },
        { name: 'Бор', lat: 56.36, lon: 44.07 },
        { name: 'Кстово', lat: 56.15, lon: 44.20 },
        { name: 'Выкса', lat: 55.32, lon: 42.17 },
        { name: 'Павлово', lat: 55.97, lon: 43.09 },
        { name: 'Балахна', lat: 56.49, lon: 43.60 },
        { name: 'Саров', lat: 54.94, lon: 43.32 },
        { name: 'Городец', lat: 56.64, lon: 43.47 },
        { name: 'Семёнов', lat: 56.69, lon: 44.48 },
        { name: 'Лысково', lat: 56.04, lon: 45.03 },
        { name: 'Сергач', lat: 55.53, lon: 45.47 },
        { name: 'Шахунья', lat: 57.67, lon: 46.61 },
        { name: 'Навашино', lat: 55.54, lon: 42.20 }
    ];

    const citySelect = document.getElementById('citySelect');
    const todayDateEl = document.getElementById('todayDate');
    const todayIconEl = document.getElementById('todayIcon');
    const todayTempEl = document.getElementById('todayTemp');
    const todayDescEl = document.getElementById('todayDesc');
    const humidityEl = document.getElementById('humidity');
    const windSpeedEl = document.getElementById('windSpeed');
    const pressureEl = document.getElementById('pressure');
    const sunriseEl = document.getElementById('sunrise');
    const forecastListEl = document.getElementById('forecastList');

    // ============================================
    // ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ
    // ============================================
    
    function hPaToMmHg(hPa) {
        return (hPa * 0.75006).toFixed(0);
    }

    function formatTime(timestamp) {
        const date = new Date(timestamp * 1000);
        return date.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
    }

    function getDayName(dateStr) {
        const days = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
        const date = new Date(dateStr);
        return days[date.getDay()];
    }

    /**
     * Группирует прогноз по дням, исключая сегодняшний день.
     * Возвращает массив объектов { date, item } для дней, начиная с завтрашнего,
     * ограниченный 5 элементами.
     */
    function groupForecastByDay(forecastList) {
        // Получаем сегодняшнюю дату в формате YYYY-MM-DD по локальному времени
        const today = new Date();
        const todayStr = today.toISOString().split('T')[0];

        const byDay = {};
        
        forecastList.forEach(item => {
            // Дата из прогноза конвертируется в локальную
            const date = new Date(item.dt * 1000);
            const dateKey = date.toISOString().split('T')[0]; // YYYY-MM-DD локально
            
            if (!byDay[dateKey]) {
                byDay[dateKey] = [];
            }
            byDay[dateKey].push(item);
        });

        const dailyForecast = [];
        for (const [dateKey, items] of Object.entries(byDay)) {
            // Пропускаем сегодняшний день
            if (dateKey === todayStr) continue;

            // Ищем ближайший к 12:00 прогноз
            const noonItem = items.find(item => {
                const d = new Date(item.dt * 1000);
                return d.getHours() === 12;
            });
            
            const selectedItem = noonItem || items[0];
            dailyForecast.push({
                date: dateKey,
                item: selectedItem
            });
        }
        
        // Сортируем по дате и оставляем не более 5 дней
        dailyForecast.sort((a, b) => a.date.localeCompare(b.date));
        return dailyForecast.slice(0, 5);
    }

    // ============================================
    // ФУНКЦИИ ДЛЯ ЗАГРУЗКИ ДАННЫХ
    // ============================================
    
    async function fetchCurrentWeather(lat, lon) {
        const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric&lang=ru`;
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error('Ошибка при получении текущей погоды');
        }
        return response.json();
    }

    async function fetchForecast(lat, lon) {
        const url = `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric&lang=ru&cnt=40`;
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error('Ошибка при получении прогноза');
        }
        return response.json();
    }

    // ============================================
    // ФУНКЦИИ ОТОБРАЖЕНИЯ ДАННЫХ
    // ============================================
    
    function displayCurrentWeather(data) {
        const now = new Date();
        todayDateEl.textContent = now.toLocaleDateString('ru-RU', {
            weekday: 'long',
            day: 'numeric',
            month: 'long'
        });

        const iconCode = data.weather[0].icon;
        todayIconEl.innerHTML = `<img src="https://openweathermap.org/img/wn/${iconCode}@2x.png" alt="${data.weather[0].description}">`;

        todayTempEl.textContent = `${Math.round(data.main.temp)}°`;
        todayDescEl.textContent = data.weather[0].description;

        humidityEl.textContent = `${data.main.humidity}%`;
        windSpeedEl.textContent = `${data.wind.speed.toFixed(1)} м/с`;
        pressureEl.textContent = `${hPaToMmHg(data.main.pressure)} мм рт.ст.`;
        sunriseEl.textContent = formatTime(data.sys.sunrise);
    }

    function displayForecast(forecastData) {
        // dailyForecasts уже не содержит сегодняшнего дня
        const dailyForecasts = groupForecastByDay(forecastData.list);
        
        forecastListEl.innerHTML = '';
        
        dailyForecasts.forEach(day => {
            const item = day.item;
            const iconCode = item.weather[0].icon;
            const temp = Math.round(item.main.temp);
            const description = item.weather[0].description;
            const dayName = getDayName(day.date);
            
            const dayElement = document.createElement('div');
            dayElement.className = 'forecast-day';
            dayElement.innerHTML = `
                <span class="day-name">${dayName}</span>
                <span class="day-icon"><img src="https://openweathermap.org/img/wn/${iconCode}.png" alt="${description}"></span>
                <span class="day-desc">${description}</span>
                <span class="day-temp">${temp}°</span>
            `;
            forecastListEl.appendChild(dayElement);
        });
    }

    async function loadWeatherData(city) {
        try {
            todayTempEl.textContent = '--°';
            todayDescEl.textContent = 'Загрузка...';
            forecastListEl.innerHTML = '<p style="text-align: center; color: #888;">Загрузка прогноза...</p>';
            
            const [currentData, forecastData] = await Promise.all([
                fetchCurrentWeather(city.lat, city.lon),
                fetchForecast(city.lat, city.lon)
            ]);
            
            displayCurrentWeather(currentData);
            displayForecast(forecastData);
            
        } catch (error) {
            console.error('Ошибка загрузки данных:', error);
            todayDescEl.textContent = 'Не удалось загрузить данные. Проверьте подключение.';
            forecastListEl.innerHTML = '<p style="text-align: center; color: #e74c3c;">Ошибка загрузки прогноза</p>';
        }
    }

    // ============================================
    // ИНИЦИАЛИЗАЦИЯ ПРИЛОЖЕНИЯ
    // ============================================
    
    function populateCitySelect() {
        CITIES.forEach((city, index) => {
            const option = document.createElement('option');
            option.value = index;
            option.textContent = city.name;
            citySelect.appendChild(option);
        });
        
        citySelect.addEventListener('change', function() {
            const selectedCity = CITIES[this.value];
            loadWeatherData(selectedCity);
        });
    }

    function init() {
        populateCitySelect();
        loadWeatherData(CITIES[0]);
    }

    init();

})();