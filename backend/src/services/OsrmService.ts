// ============================================================
//  BLACK-BOX: MAP & GPS SERVICE (contestoSmartMobility.md §1.4.1.4)
//  Implementata tramite OSRM – Open Source Routing Machine
//  (open source, self-hostable)
//
//  In sviluppo: usa il server demo router.project-osrm.org
//  In produzione: punta a un'istanza OSRM self-hosted con dati OSM locali
// ============================================================

import axios from 'axios';

const OSRM_URL  = process.env.OSRM_URL  || 'http://router.project-osrm.org';
const OSRM_MOCK = process.env.OSRM_MOCK === 'true';

export interface Coordinata {
  lat: number;
  lon: number;
}

export interface OsrmRoute {
  geometry: { type: 'LineString'; coordinates: [number, number][] }; // [lon, lat]
  duration: number;   // secondi
  distance: number;   // metri
}

// ── Haversine di supporto per il mock ────────────────────────

function haversineMetri(a: Coordinata, b: Coordinata): number {
  const R  = 6371000;
  const dL = (b.lat - a.lat) * Math.PI / 180;
  const dO = (b.lon - a.lon) * Math.PI / 180;
  const x  = Math.sin(dL / 2) ** 2 +
              Math.cos(a.lat * Math.PI / 180) * Math.cos(b.lat * Math.PI / 180) *
              Math.sin(dO / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}

function mockRoute(partenza: Coordinata, destinazione: Coordinata, velocitaMs = 4.0): OsrmRoute {
  const distanza = haversineMetri(partenza, destinazione);
  const durata   = distanza / velocitaMs;
  return {
    geometry: {
      type: 'LineString',
      coordinates: [
        [partenza.lon, partenza.lat],
        [destinazione.lon, destinazione.lat],
      ],
    },
    duration: durata,
    distance: distanza,
  };
}

// ── Chiamata OSRM reale ───────────────────────────────────────

/**
 * Calcola percorsi via OSRM.
 * Restituisce fino a 2 route (alternatives=true):
 *   routes[0] = percorso principale (standard)
 *   routes[1] = percorso alternativo (base per l'ottimizzato)
 *
 * profilo: 'driving' per auto/scooter, 'cycling' per bici
 */
export async function calcolaPercorsiOsrm(
  partenza:     Coordinata,
  destinazione: Coordinata,
  profilo:      'driving' | 'cycling',
): Promise<OsrmRoute[]> {

  // Modalità mock (sviluppo senza OSRM)
  if (OSRM_MOCK) {
    const velocita = profilo === 'cycling' ? 3.5 : 8.0; // m/s
    return [
      mockRoute(partenza, destinazione, velocita),
      mockRoute(                        // alternativo: leggero desvio
        { lat: partenza.lat + 0.002, lon: partenza.lon + 0.001 },
        destinazione,
        velocita,
      ),
    ];
  }

  const coords = `${partenza.lon},${partenza.lat};${destinazione.lon},${destinazione.lat}`;
  const url    = `${OSRM_URL}/route/v1/${profilo}/${coords}`;

  const { data } = await axios.get<{
    code:   string;
    routes: OsrmRoute[];
  }>(url, {
    params: {
      overview:     'full',
      geometries:   'geojson',
      alternatives: '3',     // richiede fino a 3 route alternative (candidati per l'ottimizzato)
      steps:        'false',
    },
    timeout: 10_000,
  });

  if (data.code !== 'Ok' || !data.routes?.length) {
    throw new Error(`OSRM: ${data.code ?? 'risposta non valida'}`);
  }

  return data.routes;
}
