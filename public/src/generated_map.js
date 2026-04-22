

const map = L.map('map').setView([7.762, -72.230], 10)


var Stadia_AlidadeSatellite = L.tileLayer('https://tiles.stadiamaps.com/tiles/alidade_satellite/{z}/{x}/{y}{r}.{ext}', {
	minZoom: 0,
	maxZoom: 20,
	attribution: '&copy; CNES, Distribution Airbus DS, © Airbus DS, © PlanetObserver (Contains Copernicus Data) | &copy; <a href="https://www.stadiamaps.com/" target="_blank">Stadia Maps</a> &copy; <a href="https://openmaptiles.org/" target="_blank">OpenMapTiles</a> &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
	ext: 'jpg'
}).addTo(map)



let geojsonLayer;

//fetch('assets/geojson/parroquias_sc.json')
//fetch('assets/geojson/municipios_tachira.json')
fetch('assets/geojson/parroquias_tachira.json')
  .then(response => response.json())
  .then(data => {
    loadGeojsonLayer(data);
  })
  .catch(error => console.log(error))


function loadGeojsonLayer(data) {
  if (geojsonLayer) {
    map.removeLayer(geojsonLayer)
  }

  geojsonLayer = L.geoJSON(data).addTo(map)
}
