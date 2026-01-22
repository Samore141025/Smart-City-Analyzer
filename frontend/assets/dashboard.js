const API_BASE = 'http://localhost:8000/api';
let trendChart, forecastChart;

async function init() {
    await fetchFilters();
    await updateDashboard();
}

async function fetchFilters() {
    try {
        const response = await fetch(`${API_BASE}/cities`);
        const data = await response.json();
        const cityFilter = document.getElementById('cityFilter');
        const zoneFilter = document.getElementById('zoneFilter');

        data.cities.forEach(city => {
            const opt = document.createElement('option');
            opt.value = city;
            opt.innerText = city;
            cityFilter.appendChild(opt);
        });

        data.zones.forEach(zone => {
            const opt = document.createElement('option');
            opt.value = zone;
            opt.innerText = zone;
            zoneFilter.appendChild(opt);
        });
    } catch (e) {
        console.error("Failed to fetch filters", e);
    }
}

async function updateDashboard() {
    const city = document.getElementById('cityFilter').value;
    const zone = document.getElementById('zoneFilter').value;

    fetchSummary(city, zone);
    fetchTrends(city, zone);
    fetchAnomalies(city);
    if (city && zone) {
        fetchForecast(city, zone);
    }
}

async function fetchSummary(city, zone) {
    let url = `${API_BASE}/summary`;
    if (city || zone) url += '?';
    if (city) url += `city=${city}&`;
    if (zone) url += `zone=${zone}`;

    try {
        const response = await fetch(url);
        const data = await response.json();

        document.getElementById('statTraffic').innerText = data.avg_traffic || '--';
        document.getElementById('statPower').innerText = data.avg_power || '--';
        document.getElementById('statAQI').innerText = data.avg_aqi || '--';
        document.getElementById('statComplaints').innerText = data.total_complaints || '--';
    } catch (e) {
        console.error("Summary fetch failed", e);
    }
}

async function fetchTrends(city, zone) {
    let url = `${API_BASE}/trends`;
    if (city || zone) url += '?';
    if (city) url += `city=${city}&`;
    if (zone) url += `zone=${zone}`;

    try {
        const response = await fetch(url);
        const data = await response.json();
        renderTrendChart(data);
    } catch (e) {
        console.error("Trends fetch failed", e);
    }
}

async function fetchAnomalies(city) {
    let url = `${API_BASE}/anomalies`;
    if (city) url += `?city=${city}`;

    try {
        const response = await fetch(url);
        const data = await response.json();
        renderAnomalyTable(data);
    } catch (e) {
        console.error("Anomalies fetch failed", e);
    }
}

async function fetchForecast(city, zone) {
    try {
        const response = await fetch(`${API_BASE}/forecast?city=${city}&zone=${zone}`);
        const data = await response.json();
        renderForecastChart(data);
    } catch (e) {
        console.error("Forecast fetch failed", e);
    }
}

function renderTrendChart(data) {
    const ctx = document.getElementById('trendChart').getContext('2d');
    if (trendChart) trendChart.destroy();

    const labels = data.map(d => d.month_year);
    trendChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'Traffic Density',
                    data: data.map(d => d.traffic_density),
                    borderColor: '#3b82f6',
                    tension: 0.4
                },
                {
                    label: 'Power (MW)',
                    data: data.map(d => d.power_consumption_mw),
                    borderColor: '#f59e0b',
                    tension: 0.4
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { position: 'bottom' }
            }
        }
    });
}

function renderForecastChart(data) {
    const ctx = document.getElementById('forecastChart').getContext('2d');
    if (forecastChart) forecastChart.destroy();

    const labels = data.map(d => d.date);
    forecastChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'Predicted Traffic',
                    data: data.map(d => d.traffic_density),
                    backgroundColor: 'rgba(59, 130, 246, 0.5)'
                },
                {
                    label: 'Predicted Power',
                    data: data.map(d => d.power_consumption_mw),
                    backgroundColor: 'rgba(245, 158, 11, 0.5)'
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { position: 'bottom' }
            }
        }
    });
}

function renderAnomalyTable(data) {
    const tbody = document.getElementById('anomalyTableBody');
    tbody.innerHTML = '';

    data.forEach(item => {
        const row = document.createElement('tr');
        row.className = 'anomaly-row hover:bg-slate-50 transition';

        // Find highest contributor for "Metric"
        const metrics = ['traffic_density', 'power_consumption_mw', 'air_quality_index', 'complaints_count'];
        let maxMetric = 'traffic_density';
        metrics.forEach(m => {
            if (item[m] > item[maxMetric]) maxMetric = m;
        });

        row.innerHTML = `
            <td class="px-6 py-4 font-medium">${new Date(item.date).toLocaleDateString()}</td>
            <td class="px-6 py-4">${item.city} | ${item.zone}</td>
            <td class="px-6 py-4 uppercase text-xs font-semibold text-rose-500">${maxMetric.replace('_', ' ')}</td>
            <td class="px-6 py-4 font-bold">${item[maxMetric]}</td>
            <td class="px-6 py-4">
                <div class="w-full bg-slate-200 rounded-full h-1.5 w-24">
                    <div class="bg-rose-500 h-1.5 rounded-full" style="width: ${Math.abs(item.anomaly_score * 100).toFixed(0)}%"></div>
                </div>
            </td>
            <td class="px-6 py-4">
                <button class="text-blue-600 hover:text-blue-800 font-medium">Investigate</button>
            </td>
        `;
        tbody.appendChild(row);
    });
}

// Initial load
document.addEventListener('DOMContentLoaded', init);
