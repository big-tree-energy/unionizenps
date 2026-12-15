
document.addEventListener("DOMContentLoaded", function () {

    
    // ------------------------------------------------
    // REGIONAL OFFICES LIST
    // ------------------------------------------------

    const regionalOfficesList =
        document.getElementById("regional-offices-list");

    const regionalOfficesLayer =
        layer_NPSRegionOffices_3;

    // Update the sidebar when a regional office marker is clicked
    if (regionalOfficesLayer) {
    
        regionalOfficesLayer.eachLayer(function (layer) {
    
            layer.on("click", function () {
                selectRegionalOffice(layer);
            });
    
        });
    
    }

    if (regionalOfficesList && regionalOfficesLayer) {

        const officeFeatures = [];

        regionalOfficesLayer.eachLayer(function (layer) {
        
            const p = layer.feature.properties;
        
            const officeName = p["Name"];
        
            if (officeName) {

                const officeCities = {
                    "AKRO": "Anchorage",
                    "DSC": "Lakewood",
                    "IMRO": "Lakewood",
                    "MWRO": "Omaha",
                    "National Trails Office (IMR)": "Lakewood",
                    "NCRO": "Washington, DC",
                    "NERO": "Philadelphia",
                    "SERO": "Atlanta",
                    "WASO": "Washington, DC"
                };

                let officeCity = officeCities[officeName] || "";

                if (officeName === "PWRO") {

                    const cityCoordinates = [
                        { name: "Seattle", lat: 47.6062, lng: -122.3321 },
                        { name: "San Francisco", lat: 37.7749, lng: -122.4194 },
                        { name: "Honolulu", lat: 21.3099, lng: -157.8581 }
                    ];

                    const officeLocation = layer.getLatLng();

                    const closestCity = cityCoordinates.slice(1).reduce(
                        function (closest, city) {

                            return officeLocation.distanceTo(
                                L.latLng(city.lat, city.lng)
                            ) < officeLocation.distanceTo(
                                L.latLng(closest.lat, closest.lng)
                            ) ? city : closest;

                        },
                        cityCoordinates[0]
                    );

                    officeCity = closestCity.name;
                }
                
                officeFeatures.push({
                    name: officeName,
                    city: officeCity,
                    unionStatus: p.Union_Acro
                        ? "Unionized"
                        : "Not Unionized",
                    layer: layer
                });

            }

        });

        officeFeatures.sort(function (a, b) {
            return a.name.localeCompare(b.name);
        });

        officeFeatures.forEach(function (office) {

            const officeButton = document.createElement("button");

        officeButton.type = "button";
        officeButton.className = "regional-office-item";
        
        // Office name
        const nameLine = document.createElement("span");
        nameLine.className = "regional-office-name";
        nameLine.textContent = office.name;
        
        // City and union status
        const detailsLine = document.createElement("span");
        detailsLine.className = "regional-office-details";
        
        detailsLine.textContent = [
            office.city,
            office.unionStatus
        ].filter(Boolean).join(" · ");
        
        officeButton.appendChild(nameLine);
        officeButton.appendChild(detailsLine);

           officeButton.addEventListener("click", function () {

                if (!map.hasLayer(regionalOfficesLayer)) {
                    map.addLayer(regionalOfficesLayer);
                }
            
                // Update the Selected Regional Office panel
                selectRegionalOffice(office.layer);
            
                const latlng = office.layer.getLatLng();
            
                map.setView(latlng, 10);
            
                office.layer.openPopup();
            
            });

            regionalOfficesList.appendChild(officeButton);

        });

    }


    // ------------------------------------------------
    // 1. CONNECT TO EXISTING QGIS2WEB MAP
    // ------------------------------------------------

    const npsLayer = layer_NPSBoundaries_2;
    const regionLayer = layer_NPSRegionalBoundaries_1;

    if (!npsLayer || typeof Chart === "undefined") {
        console.error("NPS layer or Chart.js not found.");
        return;
    }

    const search = document.getElementById("nps-search");
    const homeButton = document.getElementById("nps-home-button");
    const regionSelect = document.getElementById("nps-region");
    const unionSelect = document.getElementById("nps-union");
    const unitTypeSelect =
        document.getElementById("nps-unit-type");
    const results = document.getElementById("nps-results");
    const suggestions =
        document.getElementById("nps-suggestions");

    const totalUnits = document.getElementById("total-units");
    const unionizedUnits = document.getElementById("unionized-units");
    const resultCount = document.getElementById("result-count");
    const downloadCsvButton =
        document.getElementById("download-csv");
    const unionizedPercentage =
        document.getElementById("unionized-percentage");
        // Selected NPS Unit Information Panel
    const selectedUnitName =
        document.getElementById("selected-unit-name");
    
    const selectedUnitCode =
        document.getElementById("selected-unit-code");
    
    const selectedUnitRegion =
        document.getElementById("selected-unit-region");
    
    const selectedUnitUnion =
        document.getElementById("selected-unit-union");

    const selectedUnitBusCode =
        document.getElementById("selected-unit-bus-code");

    const selectedUnitLocalNumber =
        document.getElementById("selected-unit-local-number");
    
    const selectedUnitEmail =
        document.getElementById("selected-unit-email");
    
    const selectedUnitStatus =
        document.getElementById("selected-unit-status");
    
    const selectedUnitEmpty =
        document.getElementById("selected-unit-empty");
    
    const selectedUnitDetails =
        document.getElementById("selected-unit-details");
    const selectedPanelTitle =
        document.getElementById("selected-panel-title");
    
    const selectedUnitUnionLabel =
        document.getElementById("selected-unit-union-label");
    
    const selectedUnitLocalLabel =
        document.getElementById("selected-unit-local-label");
    
    const selectedUnitNotes =
        document.getElementById("selected-unit-notes");
    
    const selectedUnitCodeRow =
        document.getElementById("selected-unit-code-row");
    
    const selectedUnitRegionRow =
        document.getElementById("selected-unit-region-row");
    
    const selectedUnitStatusRow =
        document.getElementById("selected-unit-status-row");
    
    const selectedUnitNotesRow =
        document.getElementById("selected-unit-notes-row");
    
    const sortSelect = document.getElementById("nps-sort");


    // ------------------------------------------------
    // 2. COLLECT NPS FEATURES
    // ------------------------------------------------
    const units = [];
    
    // Track the currently selected NPS unit
    let selectedUnitLayer = null;
    
    // Highlight a selected unit
    function selectUnit(layer) {
    
        selectedUnitLayer = layer;

        // Get the selected unit's information
        const unit = units.find(function (u) {
            return u.layer === layer;
        });
    
        if (!unit) return;
    
        // Populate the information panel
        // Restore the panel to NPS Unit mode
        selectedPanelTitle.textContent = "Selected NPS Unit";
        
        selectedUnitCodeRow.hidden = false;
        selectedUnitRegionRow.hidden = false;
        selectedUnitStatusRow.hidden = false;
        selectedUnitNotesRow.hidden = true;
        
        selectedUnitUnionLabel.textContent = "Union Affiliation";
        selectedUnitLocalLabel.textContent = "Union Local Number";
        
        selectedUnitName.textContent = unit.name;
        selectedUnitCode.textContent = unit.code;
        selectedUnitRegion.textContent =
            regionNames[unit.region] || unit.region || "Unavailable";
    
        selectedUnitUnion.textContent = unit.union;

        selectedUnitBusCode.textContent =
            unit.busCode || "Unavailable";
        
        selectedUnitLocalNumber.textContent =
            unit.localNumber || "Unavailable";
        
        selectedUnitEmail.textContent =
            unit.email || "Unavailable";
                
        selectedUnitStatus.textContent =
            unit.union !== "Not Unionized"
                ? "Unionized"
                : "Not Unionized";
    
        // Show the details and hide the empty message
        selectedUnitEmpty.hidden = true;
        selectedUnitDetails.hidden = false;
    
        // Update map highlighting
        updateDashboard();
    }

    function selectRegionalOffice(layer) {

    selectedUnitLayer = null;

    const p = layer.feature.properties;

    // Change the panel heading
    selectedPanelTitle.textContent = "Selected Regional Office";

    // Hide NPS-unit-specific fields
    selectedUnitCodeRow.hidden = true;
    selectedUnitRegionRow.hidden = true;
    selectedUnitStatusRow.hidden = false;

    // Show regional office notes
    selectedUnitNotesRow.hidden = false;

    // Update field labels
    selectedUnitUnionLabel.textContent = "Union Acronym";
    selectedUnitLocalLabel.textContent = "Local Number";

    // Populate regional office information
    selectedUnitName.textContent =
        p.Name || "Unnamed regional office";

    selectedUnitUnion.textContent =
        p.Union_Acro || "Unavailable";

    selectedUnitBusCode.textContent =
        p.Bus_Code || "Unavailable";

    selectedUnitLocalNumber.textContent =
        p.Local_Num || "Unavailable";

    selectedUnitEmail.textContent =
        p.Email || "Unavailable";

    selectedUnitNotes.textContent =
        p.Notes || "Unavailable";

    // Set regional office union status
    selectedUnitStatus.textContent =
        p.Union_Acro ? "Unionized" : "Not Unionized";

    // Show the information panel
    selectedUnitEmpty.hidden = true;
    selectedUnitDetails.hidden = false;

    // Update map highlighting and dashboard
    updateDashboard();
}

    npsLayer.eachLayer(function (layer) {

        if (!layer.feature || !layer.getBounds().isValid()) {
            return;
        }

        const p = layer.feature.properties;
        const unitBounds = layer.getBounds();
        const unitCenter = unitBounds.getCenter();

        const matchedRegion = p.REGION || "";

        // Highlight units clicked directly on the map
        layer.on("click", function () {
            selectUnit(layer);
        });

        units.push({
            layer: layer,
            name: p.UNIT_NAME || "Unnamed unit",
            code: p.UNIT_CODE || "",
            unitType: p.UNIT_TYPE || "",
            union: p.Union_Acro || "Not Unionized",
            region: matchedRegion,
            busCode: p.Bus_Code || "",
            localNumber: p.Local_Num || "",
            email: p.Email || ""
        });

    });

    console.log("NPS units loaded:", units.length);
    console.log("Region counts:", units.reduce((counts, u) => {
        counts[u.region] = (counts[u.region] || 0) + 1;
        return counts;
    }, {}));
    
    const regionNames = {
        "AKR": "Alaska",
        "IMR": "Intermountain",
        "MWR": "Midwest",
        "NER": "Northeast",
        "PWR": "Pacific West",
        "SER": "Southeast",
        "WASO": "National Capital"
    };

    // ------------------------------------------------
    // 3. POPULATE FILTERS
    // ------------------------------------------------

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
        unionSelect,
        units.map(u => u.union)
    );

    populateFilter(
        regionSelect,
        units.map(u => regionNames[u.region] || u.region)
    );

    populateFilter(
        unitTypeSelect,
        units.map(u => u.unitType)
    );
        
    // ------------------------------------------------
    // 4. UNION COLORS
    // ------------------------------------------------
    
    const unionColors = {
        "AFGE": "#efc354",
        "IBEW": "#ee3f23",
        "IBT": "#84d5d1",
        "LIUNA": "#ff8f05",
        "NAGE": "#e960f2",
        "NFFE": "#4c47e3",
        "NTEU": "#4f9e00",
        "SEIU": "#b27ae9",
        "Not Unionized": "#a4a1a0"
    };

    // ------------------------------------------------
    // 5. CREATE CHARTS
    // ------------------------------------------------


    const unionChart = new Chart(
        document.getElementById("union-chart"),
        {
            type: "bar",
    
            data: {
                labels: [],
                datasets: [{
                    label: "Percentage of NPS Units",
                    data: [],
                    unitCounts: [],
                    backgroundColor: [],
                    borderRadius: 4
                }]
            },
    
            options: {
                responsive: true,
                maintainAspectRatio: false,
    
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                const count =
                                    context.dataset.unitCounts[context.dataIndex];
    
                                return " NPS Units: " + count +
                                    " (" + context.parsed.y.toFixed(1) + "%)";
                            }
                        },
                        padding: 10,
                        displayColors: false
                    }
                },
    
                scales: {
                    y: {
                        beginAtZero: true,
                        max: 100,
                        ticks: {
                            callback: function(value) {
                                return value + "%";
                            },
                            color: "#637477",
                            font: {
                                size: 11
                            }
                        },
                        grid: {
                            color: "#e5ece9"
                        },
                        border: {
                            display: false
                        }
                    },
                    x: {
                        ticks: {
                            autoSkip: false,
                            maxRotation: 35,
                            minRotation: 0,
                            color: "#637477",
                            font: {
                                size: 10
                            }
                        },
                        grid: {
                            display: false
                        },
                        border: {
                            display: false
                        }
                    }
                },
    
                onClick: function(event, elements) {
    
                    if (!elements.length) return;
    
                    const index = elements[0].index;
                    const selectedUnion =
                        this.data.labels[index];
    
                    unionSelect.value =
                        unionSelect.value === selectedUnion
                            ? ""
                            : selectedUnion;
    
                    updateDashboard();
                }
            }
        }
    );


   const regionChart = new Chart(
        document.getElementById("region-chart"),
        {
            type: "bar",
    
            data: {
                labels: [],
                datasets: [{
                    label: "Percentage of NPS Units",
                    data: [],
                    unitCounts: [],
                    backgroundColor: "#508c87",
                    borderRadius: 4
                }]
            },
    
            options: {
                responsive: true,
                maintainAspectRatio: false,
    
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                const count =
                                    context.dataset.unitCounts[context.dataIndex];
    
                                return " NPS Units: " + count +
                                    " (" + context.parsed.y.toFixed(1) + "%)";
                            }
                        },
                        padding: 10,
                        displayColors: false
                    }
                },
    
                scales: {
                    y: {
                        beginAtZero: true,
                        max: 100,
                        ticks: {
                            callback: function(value) {
                                return value + "%";
                            },
                            color: "#637477",
                            font: {
                                size: 11
                            }
                        },
                        grid: {
                            color: "#e5ece9"
                        },
                        border: {
                            display: false
                        }
                    },
                    x: {
                        ticks: {
                            color: "#637477",
                            font: {
                                size: 10
                            }
                        },
                        grid: {
                            display: false
                        },
                        border: {
                            display: false
                        }
                    }
                },
    
                onClick: function(event, elements) {
    
                    if (!elements.length) return;
    
                    const index = elements[0].index;
                    const selectedRegion =
                        this.data.labels[index];
    
                    regionSelect.value =
                        regionSelect.value === selectedRegion
                            ? ""
                            : selectedRegion;
    
                    updateDashboard();
                }
            }
        }
    );

    // ------------------------------------------------
    // 6. FILTER DATA
    // ------------------------------------------------

    function getFilteredUnits() {

        const query = search.value.toLowerCase().trim();
        const selectedUnion = unionSelect.value;
        const selectedRegion = regionSelect.value;
        const selectedUnitType = unitTypeSelect.value;

        return units.filter(function (u) {

        const searchMatch =
            (
                u.name + " " +
                u.code + " " +
                u.union + " " +
                (regionNames[u.region] || u.region)
            )
            .toLowerCase()
            .includes(query);

            const unionMatch =
                !selectedUnion ||
                u.union === selectedUnion;

            const regionMatch =
                !selectedRegion ||
                (regionNames[u.region] || u.region) === selectedRegion;

            const unitTypeMatch =
                !selectedUnitType ||
                u.unitType === selectedUnitType;

            const bounds = u.layer.getBounds();
            
            const extentMatch =
                bounds &&
                bounds.isValid() &&
                map.getBounds().isValid() &&
                map.getBounds().intersects(bounds);

            return searchMatch &&
                   unionMatch &&
                   regionMatch &&
                   unitTypeMatch &&
                   extentMatch;

        });
    }

    // ------------------------------------------------
    // 7. UPDATE DASHBOARD
    // ------------------------------------------------

    function updateDashboard() {

        const filtered = getFilteredUnits();
        updateMapStyles();

        // Statistics
        totalUnits.textContent = filtered.length;
        
        const represented = filtered.filter(function (u) {
            return u.union !== "Not Unionized";
        });
        
        unionizedUnits.textContent = represented.length;
        
        // Calculate percentage of units that are unionized
        const percentage = filtered.length > 0
            ? (represented.length / filtered.length) * 100
            : 0;
        
        unionizedPercentage.textContent =
            percentage.toFixed(1) + "%";

        if (unionSelect.value) {

            resultCount.textContent =
                filtered.length + " " + unionSelect.value + " units";
        
        } else if (regionSelect.value) {
        
            resultCount.textContent =
                filtered.length + " " + regionSelect.value + " units";
        
        } else if (search.value.trim()) {
        
            resultCount.textContent =
                filtered.length + " matching units";
        
        } else {
        
            resultCount.textContent =
                filtered.length + " units in current map view";
        
        }

        // Results list
        results.replaceChildren();

        // Sort results based on dropdown selection
        const sortMode = sortSelect.value;
        
        filtered.sort(function (a, b) {
        
            const regionA =
                regionNames[a.region] || a.region || "";
        
            const regionB =
                regionNames[b.region] || b.region || "";
        
            if (sortMode === "name-desc") {
                return b.name.localeCompare(a.name);
            }
        
            if (sortMode === "union-asc") {
                return a.union.localeCompare(b.union);
            }
        
            if (sortMode === "region-asc") {
                return regionA.localeCompare(regionB);
            }
        
            return a.name.localeCompare(b.name);
        
        });

        filtered.forEach(function (u) {

            const item = document.createElement("div");

            item.className = "nps-result";

            if (u.layer === selectedUnitLayer) {
                item.classList.add("selected");
            }
            
            item.tabIndex = 0;
            item.setAttribute("role", "button");
            
            const title = document.createElement("strong");
            title.textContent = u.name;

            const detail = document.createElement("small");

            detail.textContent =
                u.code + " | " +
                u.union + " | " +
                (u.region || "Region unavailable");

            item.append(title, detail);

            function zoomToUnit() {
            
                const bounds = u.layer.getBounds();
            
                if (bounds.isValid()) {
            
                    selectUnit(u.layer);
            
                    console.log("Before navigation:", map.getCenter(), map.getZoom());
            
                    map.setView(bounds.getCenter(), 11, {
                        animate: false
                    });
            
                    console.log("Immediately after navigation:", map.getCenter(), map.getZoom());
            
                    map.once("moveend", function () {
                        console.log("Map center after selection:", map.getCenter());
                        console.log("Map zoom after selection:", map.getZoom());
                    });
            
                }
            
            }

            item.addEventListener("click", zoomToUnit);

            item.addEventListener("keydown", function (event) {
                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    zoomToUnit();
                }
            });

            results.appendChild(item);

        });

        // Count units by union
        const unionCounts = {};
        
        filtered.forEach(function (u) {
        
            unionCounts[u.union] =
                (unionCounts[u.union] || 0) + 1;
        
        });
        
        const unionNames = Object.keys(unionCounts);
        const unionValues = Object.values(unionCounts);
        
        const totalFilteredUnits = filtered.length;
        
        const unionPercentages = unionValues.map(function (count) {
            return totalFilteredUnits > 0
                ? (count / totalFilteredUnits) * 100
                : 0;
        });
        
        unionChart.data.labels = unionNames;
        
        unionChart.data.datasets[0].data = unionPercentages;
        unionChart.data.datasets[0].unitCounts = unionValues;
        
        unionChart.data.datasets[0].backgroundColor =
            unionNames.map(name => {
        
                const baseColor = unionColors[name] || "#999999";
        
                if (!unionSelect.value) {
                    return baseColor;
                }
        
                return name === unionSelect.value
                    ? baseColor
                    : "#dce5e2";
            });
        
        unionChart.update();

        // Count units by region
        const regionCounts = {};
        
        filtered.forEach(function (u) {
        
            const region = u.region || "Region unavailable";
        
            const displayName =
                regionNames[region] || region;
        
            regionCounts[displayName] =
                (regionCounts[displayName] || 0) + 1;
        
        });
        
        const regionNamesList = Object.keys(regionCounts);
        const regionValues = Object.values(regionCounts);
        
        const totalFilteredRegionUnits = filtered.length;
        
        const regionPercentages = regionValues.map(function (count) {
            return totalFilteredRegionUnits > 0
                ? (count / totalFilteredRegionUnits) * 100
                : 0;
        });
        
        regionChart.data.labels = regionNamesList;
        
        regionChart.data.datasets[0].data = regionPercentages;
        regionChart.data.datasets[0].unitCounts = regionValues;
        
        regionChart.data.datasets[0].backgroundColor =
            regionNamesList.map(name => {
        
                if (!regionSelect.value) {
                    return "#508c87";
                }
        
                return name === regionSelect.value
                    ? "#315e59"
                    : "#dce5e2";
            });
        
        regionChart.update();
        
        }

    // ------------------------------------------------
    // 8. DOWNLOAD FILTERED RESULTS AS CSV
    // ------------------------------------------------

    downloadCsvButton.addEventListener("click", function () {

        const filtered = getFilteredUnits();

        const headers = [
            "Unit Name",
            "Unit Code",
            "NPS Region",
            "Union Affiliation",
            "Bus Code",
            "Union Local Number",
            "Union Email",
            "Status"
        ];

        const rows = filtered.map(function (u) {

            return [
                u.name,
                u.code,
                regionNames[u.region] || u.region || "",
                u.union,
                u.busCode,
                u.localNumber,
                u.email,
                u.union !== "Not Unionized"
                    ? "Unionized"
                    : "Not Unionized"
            ];

        });

        // Escape values for CSV
        function escapeCsv(value) {
            return '"' +
                String(value ?? "").replace(/"/g, '""') +
                '"';
        }

        const csvContent = [
            headers,
            ...rows
        ]
        .map(function (row) {
            return row.map(escapeCsv).join(",");
        })
        .join("\r\n");

        const blob = new Blob(
            ["\uFEFF" + csvContent],
            { type: "text/csv;charset=utf-8;" }
        );

        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");
        link.href = url;
        link.download = "nps-unit-results.csv";

        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        URL.revokeObjectURL(url);

    });
    
    // ------------------------------------------------
// SEARCH AUTOCOMPLETE
// ------------------------------------------------

function updateSuggestions() {

    const query = search.value.toLowerCase().trim();

    suggestions.replaceChildren();

    if (query.length < 2) {
        return;
    }

    const matches = units
        .filter(function (u) {
        return (
            u.name + " " +
            u.code + " " +
            u.union + " " +
            (regionNames[u.region] || u.region)
        )
            .toLowerCase()
            .includes(query);
        })
        .sort(function (a, b) {
            return a.name.localeCompare(b.name);
        })
        .slice(0, 8);

    if (matches.length === 0) {
        const empty = document.createElement("div");
        empty.className = "nps-suggestion-empty";
        empty.textContent = "No matching NPS units found.";
        suggestions.appendChild(empty);
        return;
    }

        matches.forEach(function (u) {
    
            const item = document.createElement("div");
    
            item.className = "nps-suggestion";
            item.tabIndex = 0;
            item.setAttribute("role", "button");
    
            const name = document.createElement("strong");
            name.textContent = u.name;
    
            const detail = document.createElement("small");
            detail.textContent =
                u.code + " | " +
                u.union + " | " +
                (regionNames[u.region] || u.region);
    
            item.append(name, detail);
    
            function selectSuggestion() {
            
                search.value = u.name;
            
                suggestions.replaceChildren();
            
                selectUnit(u.layer);
            
                const bounds = u.layer.getBounds();
            
                if (!bounds.isValid()) return;
            
                const targetCenter = bounds.getCenter();
            
                console.log("Selected unit:", u.name);
                console.log("Target center:", targetCenter);
                console.log("Map center before:", map.getCenter());
            
                // Register the listener BEFORE moving the map
                map.once("moveend", function () {
                    console.log("Map center after:", map.getCenter());
                    console.log("Map zoom after:", map.getZoom());
                });
            
                map.setView(targetCenter, 11, {
                    animate: false
                });
            
                console.log("Map center immediately after:", map.getCenter());
            
                updateDashboard();
            
            }
            
            item.addEventListener("click", selectSuggestion);
    
            item.addEventListener("keydown", function (event) {
                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    selectSuggestion();
                }
            });
    
            suggestions.appendChild(item);
    
        });
    }

    
    // ------------------------------------------------
    // DIM UNMATCHED NPS UNITS
    // ------------------------------------------------


    function updateMapStyles() {

        const query = search.value.toLowerCase().trim();
        const selectedUnion = unionSelect.value;
        const selectedRegion = regionSelect.value;
        const selectedUnitType = unitTypeSelect.value;

        const filtersActive =
            query !== "" ||
            selectedUnion !== "" ||
            selectedRegion !== "" ||
            selectedUnitType !== "";

        units.forEach(function (u) {

         const searchMatch =
            (
                u.name + " " +
                u.code + " " +
                u.union + " " +
                (regionNames[u.region] || u.region)
            )
            .toLowerCase()
            .includes(query);
            
            const unionMatch =
                !selectedUnion ||
                u.union === selectedUnion;

            const regionMatch =
                !selectedRegion ||
                (regionNames[u.region] || u.region) === selectedRegion;

            const unitTypeMatch =
                !selectedUnitType ||
                u.unitType === selectedUnitType;

            const matches =
                searchMatch && unionMatch && regionMatch && unitTypeMatch;

            // Restore original styling when no filters are active

            // Keep selected unit highlighted
            if (u.layer === selectedUnitLayer) {
                u.layer.setStyle({
                    color: "#ffffff",
                    weight: 4,
                    opacity: 1,
                    fillOpacity: 0.85
                });
            } else if (!filtersActive || matches) {
                // Restore original styling for matching units
                u.layer.setStyle(
                    style_NPSBoundaries_2_0(u.layer.feature)
                );
            } else {
                // Fade nonmatching units
                u.layer.setStyle({
                    opacity: 0.08,
                    fillOpacity: 0.02,
                    weight: 0.5
                });
            }

        });

    }


    // ------------------------------------------------
    // 8. CONNECT FILTERS AND MAP
    // ------------------------------------------------
    
    search.addEventListener("input", function () {
    
        const query = search.value.trim().toLowerCase();
    
        // Check for an exact union name
        const matchingUnions = [
            ...new Set(units.map(u => u.union))
        ];
    
        const matchingUnion = matchingUnions.find(function (name) {
            return name.toLowerCase() === query;
        });
    
        // Check for an exact region name
        const matchingRegions = [
            ...new Set(units.map(u =>
                regionNames[u.region] || u.region
            ))
        ];
    
        const matchingRegion = matchingRegions.find(function (name) {
            return name.toLowerCase() === query;
        });
    
        // Apply matching dropdown filters
        if (matchingUnion) {
            unionSelect.value = matchingUnion;
            regionSelect.value = "";
        } else if (matchingRegion) {
            regionSelect.value = matchingRegion;
            unionSelect.value = "";
        } else {
            unionSelect.value = "";
            regionSelect.value = "";
        }
    
        updateDashboard();
        updateSuggestions();
    });
    
    search.addEventListener("keydown", function (event) {
        if (event.key === "Escape") {
            suggestions.replaceChildren();
        }
    });
    
    unionSelect.addEventListener("change", updateDashboard);
    
    regionSelect.addEventListener("change", updateDashboard);

    unitTypeSelect.addEventListener("change", updateDashboard);

    sortSelect.addEventListener("change", updateDashboard);
    
    // Reset Map Button
    homeButton.addEventListener("click", function () {
    
        search.value = "";
        unionSelect.value = "";
        regionSelect.value = "";
        unitTypeSelect.value = "";
    
        // Clear selected NPS unit
        selectedUnitLayer = null;
        // Restore the Selected NPS Unit panel
        selectedPanelTitle.textContent = "Selected NPS Unit";
        
        selectedUnitCodeRow.hidden = false;
        selectedUnitRegionRow.hidden = false;
        selectedUnitStatusRow.hidden = false;
        selectedUnitNotesRow.hidden = true;
        
        selectedUnitUnionLabel.textContent = "Union Affiliation";
        selectedUnitLocalLabel.textContent = "Union Local Number";
        // Reset selected unit information panel
        selectedUnitEmpty.hidden = false;
        selectedUnitDetails.hidden = true;
            
        const bounds = npsLayer.getBounds();
    
        if (bounds.isValid()) {
            map.fitBounds(bounds, {
                padding: [30, 30]
            });
        }
    
        updateDashboard();
    
    });
    
    
    map.on("moveend", function () {
        updateDashboard();
    
    });
    
    
    // Allow Leaflet to calculate its new dimensions
    function resizeMap() {
        map.invalidateSize();
        updateDashboard();
    }
    
    setTimeout(resizeMap, 300);
    
    window.addEventListener("resize", resizeMap);

    
    // ------------------------------------------------
    // DISPLAY LAST DATA UPDATE DATE FROM GITHUB
    // ------------------------------------------------
    
    async function updateDataLastUpdated() {
    
        const dateLabel =
            document.getElementById("data-last-updated");
    
        if (!dateLabel) return;
    
        const githubURL =
            "https://api.github.com/repos/big-tree-energy/unionizenps/commits?path=data&per_page=1";
    
        try {
    
            const response = await fetch(githubURL, {
                headers: {
                    "Accept": "application/vnd.github+json"
                }
            });
    
            if (!response.ok) {
                throw new Error("GitHub API request failed.");
            }
    
            const commits = await response.json();
    
            if (!commits.length) {
                throw new Error("No data folder commits found.");
            }
    
            const commitDate =
                commits[0].commit.committer.date ||
                commits[0].commit.author.date;
    
            const formattedDate = new Date(commitDate)
                .toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "long",
                    day: "numeric"
                });
    
            dateLabel.textContent =
                "Data last updated: " + formattedDate;
    
        } catch (error) {
    
            console.error("Unable to retrieve GitHub data date:", error);
    
            dateLabel.textContent =
                "Data last updated: Unavailable";
    
        }
    
    }
    
    updateDataLastUpdated();

    
    });
