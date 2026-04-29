const btn_vzla = document.getElementById("vzla");
const btn_edo_vzla = document.getElementById("edo_vzla");
const btn_mun_vzla = document.getElementById("mun_vzla");
const btn_prq_vzla = document.getElementById("prq_vzla");
const btn_mcp_tch = document.getElementById("mun_tch");
const btn_prq_tch = document.getElementById("prq_tch");
const btn_prq_sc = document.getElementById("prq_sc");
const inc = document.getElementById("inc");

const map = L.map("map").setView([7.762, -72.23], 10);

var Stadia_AlidadeSatellite = L.tileLayer(
  "https://tiles.stadiamaps.com/tiles/alidade_satellite/{z}/{x}/{y}{r}.{ext}",
  {
    minZoom: 0,
    maxZoom: 20,
    attribution:
      '&copy; CNES, Distribution Airbus DS, © Airbus DS, © PlanetObserver (Contains Copernicus Data) | &copy; <a href="https://www.stadiamaps.com/" target="_blank">Stadia Maps</a> &copy; <a href="https://openmaptiles.org/" target="_blank">OpenMapTiles</a> &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    ext: "jpg",
  },
).addTo(map);

const geoJsonCache = {};
let stateLayer = null;

function addGeoJson(path) {
  if (stateLayer === path) return;

  stateLayer = path;

  if (geoJsonCache.hasOwnProperty(path)) {
    loadGeojsonLayer(geoJsonCache[path]);
  } else {
    fetch(`../assets/geojson/${path}.json`)
      .then((response) => response.json())
      .then((data) => {
        geoJsonCache[path] = data;
        loadGeojsonLayer(data);
      })
      .catch((error) => {
        console.log(error);
        stateLayer = null;
      });
  }
}

let geojsonLayer = undefined;
let layerSelected = undefined

function loadGeojsonLayer(data) {
  if (geojsonLayer) {
    map.removeLayer(geojsonLayer);
  }


  geojsonLayer = L.geoJSON(data, {
    onEachFeature: function(future, layer) {
      let layerCountry = future.properties.adm0_name1
      let layerState = future.properties.adm1_name
      let layerMuncp = future.properties.adm2_name
      let layerParrq = future.properties.adm3_name

      if (layerParrq) {layer.bindPopup(`Estado: ${layerState} - Municipio: ${layerMuncp} - Parroquia: ${layerParrq}`)}
      else if (layerMuncp) {layer.bindPopup(`Estado: ${layerState} - Municipio: ${layerMuncp}`)}
      else if (layerState) {layer.bindPopup(`Estado: ${layerState}`)}
      else {layer.bindPopup(`País: ${layerCountry}`)}


      layer.on('click', function(e) {
        if (layerSelected) geojsonLayer.resetStyle(layerSelected)
        layerSelected = e.target

        layerSelected.setStyle({
          color: '#00ff00',
          fillColor: '#ffffff',
          weight: 3
        })

        layerSelected.bringToFront()
      })
    }
  }).addTo(map);

}

map.on('click', function(e) {
  if(geojsonLayer) {
    geojsonLayer.resetStyle(layerSelected)
    layerSelected = undefined
  }
})

btn_vzla.addEventListener("click", () => addGeoJson("venezuela"));
btn_edo_vzla.addEventListener("click", () => addGeoJson("estados_venezuela"));
btn_mun_vzla.addEventListener("click", () => addGeoJson("municipios_venezuela"));
btn_prq_vzla.addEventListener("click", () => addGeoJson("parroquias_venezuela"));
btn_mcp_tch.addEventListener("click", () => addGeoJson("municipios_tachira"));
btn_prq_tch.addEventListener("click", () => addGeoJson("parroquias_tachira"));
btn_prq_sc.addEventListener("click", () => addGeoJson("parroquias_sc"));


let dataJson = undefined;

function getJsonMarkers() {
  fetch(
    "https://firms.modaps.eosdis.nasa.gov/api/area/csv/6089d84d6fde8c91302ceebd9f2fd17c/VIIRS_SNPP_NRT/-73.4,0.6,-59.8,12.5/5",
  )
    .then((response) => response.text())
    .then((data) => {
      dataJson = csvToJson(data);
      addMarkersToMap(dataJson);
    })
    .catch((error) => console.log(error));
}

function csvToJson(csv) {
  const lines = csv.split("\n");
  const header = lines[0].split(",");
  const result = [];

  for (let i = 1; i < lines.length; i++) {
    if (!lines[i]) continue;

    const obj = {};
    const currentLine = lines[i].split(",");

    for (let i = 0; i < currentLine.length; i++) {
      const value = currentLine[i];

      obj[header[i].trim()] = value.trim();
    }
    result.push(obj);
  }
  return result;
}

function addMarkersToMap(data) {
  data.forEach((foco) => {
    L.circleMarker([foco.latitude, foco.longitude], {
    color: '#ff1500',     
    fillColor: '#ff1500',  
    fillOpacity: 0.8,     
    radius: 10        
}).addTo(map);
  });
}


inc.addEventListener("click", getJsonMarkers);
