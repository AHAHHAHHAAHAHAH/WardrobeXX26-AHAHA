// Indirizzo base del nostro server Python
const API_BASE_URL = 'http://127.0.0.1:8000';

document.addEventListener('DOMContentLoaded', () => {
    
    // 1. --- GESTIONE BENVENUTO (LOCAL STORAGE) ---
    const welcomeOverlay = document.getElementById('welcome-overlay');
    const setupForm = document.getElementById('setup-form');
    const greetingText = document.getElementById('greeting');
    
    const savedName = localStorage.getItem('mw_name');
    const savedCity = localStorage.getItem('mw_city');

    if (savedName && savedCity) {
        welcomeOverlay.style.display = 'none';
        greetingText.innerText = `Bentornato, ${savedName}!`;
        fetchWeather(savedCity); // Prende il meteo reale per la città salvata!
    } else {
        setupForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const name = document.getElementById('user-name').value;
            const city = document.getElementById('user-city').value;
            
            localStorage.setItem('mw_name', name);
            localStorage.setItem('mw_city', city);
            
            greetingText.innerText = `Ciao, ${name}!`;
            fetchWeather(city); // Prende il meteo per la nuova città
            
            welcomeOverlay.classList.add('hidden');
            setTimeout(() => { welcomeOverlay.style.display = 'none'; }, 500);
        });
    }

    // 2. --- CARICAMENTO INIZIALE VESTITI ---
    loadWardrobe(); 
    
    // 3. --- AGGIUNTA NUOVO CAPO (CRUD - POST) ---
    const form = document.getElementById('add-form');
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const newItem = {
            name: document.getElementById('name').value,
            brand: document.getElementById('brand').value,
            category: document.getElementById('category').value,
            color: document.getElementById('color').value,
            price: parseFloat(document.getElementById('price').value),
            season: document.getElementById('season').value,
            image_url: document.getElementById('image_url').value
        };

        try {
            const response = await fetch(`${API_BASE_URL}/wardrobe`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newItem)
            });

            if (response.ok) {
                form.reset(); // Svuota i campi
                loadWardrobe(); // Ricarica la griglia
            } else {
                alert('Errore dal server durante l\'aggiunta.');
            }
        } catch (error) {
            console.error('Errore:', error);
            alert('Il server Python non risponde. Assicurati che uvicorn sia in esecuzione!');
        }
    });

    // 4. --- GESTIONE BOTTONE AI STYLIST ---
    const aiBtn = document.getElementById('ask-ai-btn');
    aiBtn.addEventListener('click', async () => {
        const suggestionBox = document.getElementById('ai-suggestion');
        suggestionBox.style.display = 'block';
        suggestionBox.innerText = 'Mistral AI sta analizzando il tuo armadio e il meteo... ⏳';
        
        const city = localStorage.getItem('mw_city');
        const weatherText = document.getElementById('weather-widget').innerText;

        try {
            // Chiameremo una nuova rotta Python che dobbiamo ancora creare nel main.py!
            const response = await fetch(`${API_BASE_URL}/suggest-outfit`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ city: city, weather_context: weatherText })
            });

            if (response.ok) {
                const data = await response.json();
                suggestionBox.innerHTML = `<strong>Consiglio di Mistral:</strong><br>${data.suggestion}`;
            } else {
                suggestionBox.innerText = 'Mistral AI non è ancora stato collegato nel Backend (main.py). Lo faremo nel prossimo step!';
            }
        } catch (error) {
            suggestionBox.innerText = 'Errore di connessione con l\'AI.';
        }
    });
});

// --- FUNZIONE PER SCARICARE I VESTITI (CRUD - GET) ---
async function loadWardrobe() {
    try {
        const response = await fetch(`${API_BASE_URL}/wardrobe`);
        const items = await response.json();
        
        const grid = document.getElementById('wardrobe-grid');
        grid.innerHTML = ''; 
        let totalValue = 0;

        items.forEach(item => {
            const numericPrice = parseFloat(item.price);
            totalValue += numericPrice; 
            
            const card = document.createElement('div');
            card.className = 'wardrobe-card';
            card.innerHTML = `
                <img src="${item.image_url}" alt="${item.name}" onerror="this.src='https://via.placeholder.com/250x250?text=No+Image'">
                <h3>${item.name}</h3>
                <p><strong>Brand:</strong> ${item.brand}</p>
                <p><strong>Colore:</strong> ${item.color}</p>
                <p><strong>Stagione:</strong> ${item.season}</p>
                <p class="price-tag">€${numericPrice.toFixed(2)}</p>
            `;
            grid.appendChild(card);
        });

        document.getElementById('total-value').innerText = totalValue.toFixed(2);
        
    } catch (error) {
        console.error('Errore nel caricamento del guardaroba:', error);
    }
}

// --- BONUS LETALE: ACQUISIZIONE METEO REALE TRAMITE API GRATUITA ---
async function fetchWeather(city) {
    const weatherWidget = document.getElementById('weather-widget');
    try {
        // 1. Trova le coordinate della città inserita
        const geoResponse = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${city}&count=1&language=it`);
        const geoData = await geoResponse.json();
        
        if (!geoData.results) {
            weatherWidget.innerText = `Meteo: Città non trovata`;
            return;
        }
        
        const lat = geoData.results[0].latitude;
        const lon = geoData.results[0].longitude;
        
        // 2. Prende il meteo attuale per quelle coordinate
        const weatherResponse = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true`);
        const weatherData = await weatherResponse.json();
        
        const temp = weatherData.current_weather.temperature;
        weatherWidget.innerText = `Meteo a ${city}: ${temp}°C 🌤️`;
        
    } catch (error) {
        weatherWidget.innerText = 'Meteo offline';
    }
}