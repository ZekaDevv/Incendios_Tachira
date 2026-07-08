import { FORMAT_REQUEST, MARKERS_FIRE_COLOR } from './constants.js';

// ! Creación del mapa y su tile por defecto

export const map = L.map("map").setView([7.762, -72.23], 10);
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


function changeTileLayer() {
  
}

// ! Función utilitaria para las request
  
  
const request = async (url, format) => {
  const response = await fetch(url);
    
  if (!response.ok) throw new Error(`HTTP Error ${response.status}`)

  const data = await response[format]();
  return data;
}

  
// ! Obtener el geoJson de las delimitaciones geograficas
  
const geoJsonCache = {};
let stateLayer = null;

async function getGeoJson(path) {
  if (stateLayer === path) return;
  if (geoJsonCache.hasOwnProperty(path)) return geoJsonCache[path];

  stateLayer = path;

  const data = await request(`./assets/geojson/${path}.json`, FORMAT_REQUEST.JSON);
  geoJsonCache[path] = data;
    
  return data;
}



// ! Cargar el geoJson al mapa

let geojsonLayer = undefined;
let layerSelected = undefined

function loadGeojsonLayer(data) {

  if (geojsonLayer) map.removeLayer(geojsonLayer);

  const resetStyleLayer = () => {
    if(geojsonLayer) {
      geojsonLayer.resetStyle(layerSelected)
      layerSelected = undefined
    }
  }

  geojsonLayer = L.geoJSON(data, {
    onEachFeature: function(future, layer) {

      const createPopUp = () => {
        let layerCountry = future.properties.adm0_name1
        let layerState = future.properties.adm1_name
        let layerMuncp = future.properties.adm2_name
        let layerParrq = future.properties.adm3_name
  
        if (layerParrq) {layer.bindPopup(`Estado: ${layerState} - Municipio: ${layerMuncp} - Parroquia: ${layerParrq}`)}
        else if (layerMuncp) {layer.bindPopup(`Estado: ${layerState} - Municipio: ${layerMuncp}`)}
        else if (layerState) {layer.bindPopup(`Estado: ${layerState}`)}
        else {layer.bindPopup(`País: ${layerCountry}`)}
      }


      const addStyleLayer = () => {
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

      createPopUp();
      addStyleLayer()

    }
  }).addTo(map);

  map.on('click', function(e) {
    resetStyleLayer();
  })

}

// ! Obtener los datos de los incendios de la NASA

let dataJson = undefined;

async function getDataFire() {
    const textFire = await request("https://firms.modaps.eosdis.nasa.gov/api/area/csv/6089d84d6fde8c91302ceebd9f2fd17c/VIIRS_SNPP_NRT/-73.4,0.6,-59.8,12.5/5", FORMAT_REQUEST.TEXT);
    console.log(csvToJson(textFire));
    
    return csvToJson(textFire);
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

// ! Agregar los datos de los incendios al mapa

function addMarkersFireToMap(data) {
  const dateAct = new Date()

  data.forEach((foco) => {
    const dateFire = new Date(foco.acq_date);
    const diff = dateAct - dateFire;
    const dayDiff = Math.floor(diff / (1000 * 60 * 60 * 24));

    let colorMarker = MARKERS_FIRE_COLOR.NEW;
    if(dayDiff > 1 && dayDiff < 3) colorMarker = MARKERS_FIRE_COLOR.RECENT;
    else if (dayDiff >= 3) colorMarker = MARKERS_FIRE_COLOR.OLD;

    L.circleMarker([foco.latitude, foco.longitude], {
      color: colorMarker,     
      fillColor: colorMarker,  
      fillOpacity: 0.8,     
      radius: 10      
    }).addTo(map);
  });
}

// ! Función orquestadora

async function init() {

  let geoJsonData = undefined;
  try {
    geoJsonData = await getGeoJson('estados_venezuela');
    loadGeojsonLayer(geoJsonData);
  } catch (error) {
    console.log(error);
  }

  let jsonFire = undefined;
  try {
    jsonFire = await getDataFire()
    addMarkersFireToMap(jsonFire);
  } catch (error) {
    console.log(error);
  }
}

init()
1
