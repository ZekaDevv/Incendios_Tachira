import fs from 'fs';
import pkg from 'pg';
const { Client } = pkg;

const client = new Client({
  host: 'localhost',
  port: 5433,
  user: 'zeka',
  password: '49137520Aa.',
  database: 'fire_venezuela_db'
});

const officialRegions = [
  'Capital', 'Central', 'Los Andes', 'Zuliana', 'Centro-Occidental',
  'Nororiental', 'Los Llanos', 'Guayana', 'Insular', 'Sin Clasificar'
];

const stateRegionMap = {
  'distrito capital': 'Capital', 'miranda': 'Capital', 'la guaira': 'Capital', 'vargas': 'Capital',
  'aragua': 'Central', 'carabobo': 'Central', 'cojedes': 'Central',
  'merida': 'Los Andes', 'tachira': 'Los Andes', 'trujillo': 'Los Andes', 'barinas': 'Los Andes',
  'zulia': 'Zuliana',
  'falcon': 'Centro-Occidental', 'lara': 'Centro-Occidental', 'portuguesa': 'Centro-Occidental', 'yaracuy': 'Centro-Occidental',
  'anzoategui': 'Nororiental', 'monagas': 'Nororiental', 'sucre': 'Nororiental',
  'apure': 'Los Llanos', 'guarico': 'Los Llanos',
  'bolivar': 'Guayana', 'amazonas': 'Guayana', 'delta amacuro': 'Guayana',
  'nueva esparta': 'Insular', 'dependencias federales': 'Insular'
};

const normalizeText = (text) => {
  if (!text) return '';
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
};

async function runETL() {
  try {
    await client.connect();
    console.log("🟢 Conectado a la base de datos.");

    console.log("Leyendo archivo GeoJSON local...");
    const rawData = fs.readFileSync('/home/zeka/Projects/incendios_venezuela/db/migration/parroquias_venezuela.json', 'utf-8');
    const geojson = JSON.parse(rawData);

    console.log("Procesando estructuras y resolviendo excepciones territoriales...");
    const countries = new Map();
    const states = new Map();
    const municipalities = new Map();
    const parishes = [];
    
    let baseCountryCode = null; 

    for (const feature of geojson.features) {
      const props = feature.properties;
      if (!props.adm3_pcode) continue; 

      if (!baseCountryCode) baseCountryCode = props.adm0_pcode;

      countries.set(props.adm0_pcode, { name: props.adm0_name });
      
      states.set(props.adm1_pcode, { 
        pcode_pais: props.adm0_pcode, 
        name: props.adm1_name 
      });
      
      const cleanStateName = normalizeText(props.adm1_name);
      const cleanMunicipalityName = normalizeText(props.adm2_name);
      let assignedRegionName = stateRegionMap[cleanStateName] || 'Sin Clasificar';

      if (cleanStateName === 'apure' && cleanMunicipalityName === 'paez') {
        assignedRegionName = 'Los Andes';
      }

      municipalities.set(props.adm2_pcode, { 
        pcode_state: props.adm1_pcode, 
        name: props.adm2_name,
        region_name: assignedRegionName 
      });
      
      parishes.push({
        pcode: props.adm3_pcode,
        pcode_municipality: props.adm2_pcode,
        name: props.adm3_name,
        geom: JSON.stringify(feature.geometry)
      });
    }

    console.log("Iniciando transacciones ACID...");
    await client.query('BEGIN');

    console.log(`[1/5] Insertando País(es)...`);
    for (const [pcode, data] of countries.entries()) {
      await client.query(`
        INSERT INTO country (pcode, name) VALUES ($1, $2)
        ON CONFLICT (pcode) DO NOTHING;
      `, [pcode, data.name]);
    }

    console.log(`[2/5] Poblando tabla de Regiones...`);
    const dbRegionIds = {};
    for (const reg of officialRegions) {
      let resReg = await client.query(`
        SELECT id FROM region WHERE name = $1 AND pcode_pais = $2
      `, [reg, baseCountryCode]);
      
      if (resReg.rows.length === 0) {
        resReg = await client.query(`
          INSERT INTO region (name, pcode_pais) VALUES ($1, $2) RETURNING id
        `, [reg, baseCountryCode]);
      }
      dbRegionIds[reg] = resReg.rows[0].id;
    }

    console.log(`[3/5] Insertando ${states.size} Estado(s)...`);
    for (const [pcode, data] of states.entries()) {
      await client.query(`
        INSERT INTO state (pcode, pcode_pais, name) 
        VALUES ($1, $2, $3)
        ON CONFLICT (pcode) DO NOTHING;
      `, [pcode, data.pcode_pais, data.name]);
    }

    console.log(`[4/5] Insertando ${municipalities.size} Municipio(s)...`);
    for (const [pcode, data] of municipalities.entries()) {
      const regionId = dbRegionIds[data.region_name];

      await client.query(`
        INSERT INTO municipality (pcode, pcode_state, region_id, name) 
        VALUES ($1, $2, $3, $4)
        ON CONFLICT (pcode) DO NOTHING;
      `, [pcode, data.pcode_state, regionId, data.name]);
    }

    console.log(`[5/5] Insertando ${parishes.length} Parroquia(s)...`);
    for (const p of parishes) {
      await client.query(`
        INSERT INTO parish (pcode, pcode_municipality, name, geom)
        VALUES ($1, $2, $3, ST_Multi(ST_SetSRID(ST_GeomFromGeoJSON($4), 4326)))
        ON CONFLICT (pcode) DO NOTHING;
      `, [p.pcode, p.pcode_municipality, p.name, p.geom]);
    }

    console.log("Calculando áreas de polígonos (Municipios, Estados, País)...");
    
    await client.query(`UPDATE municipality m SET geom = (SELECT ST_Multi(ST_Union(p.geom)) FROM parish p WHERE p.pcode_municipality = m.pcode) WHERE geom IS NULL;`);
    await client.query(`UPDATE state e SET geom = (SELECT ST_Multi(ST_Union(m.geom)) FROM municipality m WHERE m.pcode_state = e.pcode) WHERE geom IS NULL;`);
    await client.query(`UPDATE country c SET geom = (SELECT ST_Multi(ST_Union(e.geom)) FROM state e WHERE e.pcode_pais = c.pcode) WHERE geom IS NULL;`);

    await client.query('COMMIT');
    console.log("✅ Migración y reconstrucción topológica completada con éxito.");

  } catch (error) {
    await client.query('ROLLBACK');
    console.error("❌ Error crítico en el ETL. Transacción abortada:", error);
  } finally {
    await client.end();
  }
}

runETL();
