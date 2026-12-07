/* qgis2web custom JavaScript. Loaded after the generated map scripts. */
document.addEventListener("DOMContentLoaded", function () {

    // Use the existing qgis2web NPS layer.
    const npsLayer = layer_NPSBoundaries_2;

    if (!npsLayer || typeof Chart === "undefined") {
        console.error("NPS layer or Chart.js is unavailable.");
        return;
    }

    // Build the dashboard.
    const dashboard = document.createElement("div");
    dashboard.id = "nps-dashboard";

    dashboard.innerHTML = `
        <div class="dash-header">
            <h2>NPS Unit Explorer</h2>
            <small>Explore union representation</small>
        </div>

        <div class="dash-body">

            <input id="nps-search"
                type="search"
                placeholder="Search unit name or code...">

            <select id="nps-union">
                <option value="">All unions</option>
            </select>

            <select id="nps-region">
                <option value="">All regions</option>
            </select>

            <div id="nps-count"></div>

            <h3>Units by Union</h3>
            <canvas id="union-chart"></canvas>

            <h3>Matching NPS Units</h3>
            <div id="nps-results"></div>

        </div>
    `;

    document.getElementById("map").appendChild(dashboard);

    const search = document.getElementById("nps-search");
    const unionFilter = document.getElementById("nps-union");
    const regionFilter = document.getElementById("nps-region");
    const results = document.getElementById("nps-results");
    const count = document.getElementById("nps-count");

    // Collect actual NPS features.
    const units = [];

    npsLayer.eachLayer(function (layer) {
        const p = layer.feature.properties;

        units.push({
            layer: layer,
            name: p.UNIT_NAME || "Unnamed unit",
            code: p.UNIT_CODE || "",
            union: p.Union_Acro || "Not listed",
            region: p.REGION || p.Region || ""
        });
    });

    // Populate filters using actual data.
    function populateFilter(element, values) {
        [...new Set(values.filter(Boolean))]
            .sort()
            .forEach(function (value) {
                const option = document.createElement("option");
                option.value = value;
                option.textContent = value;
                element.appendChild(option);
            });
    }

    populateFilter(
        unionFilter,
        units.map(u => u.union)
    );

    populateFilter(
        regionFilter,
        units.map(u => u.region)
    );

    // Create chart.
    const chart = new Chart(
        document.getElementById("union-chart"),
        {
            type: "bar",
            data: {
                labels: [],
                datasets: [{
                    label: "Number of NPS units",
                    data: []
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: { precision: 0 }
                    }
                }
            }
        }
    );

    function updateDashboard() {

        const query = search.value.toLowerCase();
        const union = unionFilter.value;
        const region = regionFilter.value;

        const matches = units.filter(function (u) {

            const searchMatch =
                (u.name + " " + u.code)
                .toLowerCase()
                .includes(query);

            const unionMatch =
                !union || u.union === union;

            const regionMatch =
                !region || u.region === region;

            const boundsMatch =
                map.getBounds().intersects(
                    u.layer.getBounds()
                );

            return searchMatch &&
                   unionMatch &&
                   regionMatch &&
                   boundsMatch;
        });

        count.textContent =
            matches.length + " matching units in map view";

        // Build the result list safely.
        results.replaceChildren();

        matches.forEach(function (u) {

            const item = document.createElement("div");
            item.className = "nps-result";

            const title = document.createElement("strong");
            title.textContent = u.name;

            const detail = document.createElement("small");
            detail.textContent =
                u.code + " | " + u.union;

            item.append(title, detail);

            item.addEventListener("click", function () {
                const bounds = u.layer.getBounds();

                map.fitBounds(bounds, {
                    maxZoom: 11
                });

                u.layer.openPopup();
            });

            results.appendChild(item);
        });

        // Update chart from matching units.
        const counts = {};

        matches.forEach(function (u) {
            counts[u.union] = (counts[u.union] || 0) + 1;
        });

        chart.data.labels = Object.keys(counts);
        chart.data.datasets[0].data =
            Object.values(counts);

        chart.update();
    }

    search.addEventListener("input", updateDashboard);
    unionFilter.addEventListener("change", updateDashboard);
    regionFilter.addEventListener("change", updateDashboard);

    map.on("moveend", updateDashboard);

    updateDashboard();

});
