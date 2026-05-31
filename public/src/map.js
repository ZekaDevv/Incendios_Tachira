/* 
- Creacion del mapa
- Agregar el tileset
- Cargar GeoJson
- Agregar GeoJson al mapa
  - Agregar los layers y los estilos de los layers, ademas de agregar la info del la zona geografica
  - Evento para detectar el click fuera del mapa y reinciar el layer
- Extraer informacion (incendios) (CSV) de la NASA
- Transformar CSV to JSON
- Agregar Markers (incendios) al mapa
  - Agregarle estilo


- Cambio multiple de los tileset
- Cambio del estilo de los incendios dependiendo de su antiguedad
- Informacion del los Markers
*/


/*
  - APRENDER CORRECTAMENTE COM FUNCIONANA LAS CONSULTAS A LA API DESDE EL FRON Y MANEJAR TODA LA PARTE DE JS CORRECTAMENTE
  - AGREGAR LAS FUNCIONALIDADES RESTANTES DEL MAPA
  - AGREGAR MINIMO TAMAÑO PARA CADA INCENDIO E INFORMACIÓÑ DE ESTE 
  - A NIVEL DE FRONT ESTILOS, AGREGAR EL MENU DE HAMBURGUESA Y TERMINAR DE DETALLAR LA PARTE DE LAS OPCIONES
  - TERMINAR HUB
  - CREACION DE BASE DE DATOS
  - CREACION DE BACK
  - ESTADITICAS

*/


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


// ! Obtener el geoJson de las delimitaciones geograficas
// !! Refactorizar correctamente y manejar la paticion correctamente.

const geoJsonCache = {};
let stateLayer = null;

function getGeoJson(path) {
  if (stateLayer === path) return;
dataJson
  stateLayer = path;

  if (geoJsonCache.hasOwnProperty(path)) {
    loadGeojsonLayer(geoJsonCache[path]);
    return
  } 

  fetch(`./assets/geojson/${path}.json`)
    .then((response) => response.json())
    .then((data) => {
    geoJsonCache[path] = data;
    loadGeojsonLayer(data)
  })
  .catch((error) => {
    console.log(error);
    stateLayer = null;
  });
}





function loadGeojsonLayer(data) {
  let geojsonLayer = undefined;
  let layerSelected = undefined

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



let dataJson = undefined;

function getDataFire() {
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
    let dateInc = foco.acq_date
    dateInc = dateInc.split('-')
    let colorMarker = '#ff1500'
    if(31 - dateInc[2] > 1 && 31 - dateInc[2] <= 2) colorMarker = '#b10101'
    else if (31 - dateInc[2] > 3) colorMarker = '#500000';

    L.circleMarker([foco.latitude, foco.longitude], {
      color: colorMarker,     
      fillColor: colorMarker,  
      fillOpacity: 0.8,     
      radius: 10      
    }).addTo(map);
  });
}



function init() {
  getDataFire()
  // const geoJsonData = getGeoJson('estados_venezuela'); 
  getGeoJson('estados_venezuela');
  //loadGeojsonLayer(geoJsonData);
}

init()
