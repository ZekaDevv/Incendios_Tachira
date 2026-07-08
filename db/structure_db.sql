USE DATABASE fire_venezuela_db;

CREATE TABLE country (
	id SERIAL PRIMARY KEY,
	pcode VARCHAR(10) UNIQUE NOT NULL,
	name VARCHAR(100) NOT NULL,
	geom geometry(MultiPolygon, 4326)
);

CREATE TABLE region (
	id SERIAL PRIMARY KEY,
	pcode_pais VARCHAR(10) NOT NULL REFERENCES country(pcode),
	name VARCHAR(100) NOT NULL
);

CREATE TABLE state (
	id SERIAL PRIMARY KEY,
	pcode_pais VARCHAR(10) NOT NULL REFERENCES country(pcode),
	pcode VARCHAR(10) UNIQUE NOT NULL,
	name VARCHAR(100) NOT NULL,
	geom geometry(MultiPolygon, 4326)
);

CREATE TABLE municipality (
	id SERIAL PRIMARY KEY,
	pcode_state VARCHAR(10) REFERENCES state(pcode),
	region_id INTEGER NOT NULL REFERENCES region(id),
	pcode VARCHAR(10) UNIQUE NOT NULL,
	name VARCHAR(100) NOT NULL,
	geom geometry(MultiPolygon, 4326)
);

CREATE TABLE parish (
	id SERIAL PRIMARY KEY, 
	pcode_municipality VARCHAR(10) REFERENCES municipality(pcode),
	pcode VARCHAR(10) UNIQUE NOT NULL,
	name VARCHAR(100) NOT NULL,
	geom geometry(MultiPolygon, 4326) NOT NULL
);
